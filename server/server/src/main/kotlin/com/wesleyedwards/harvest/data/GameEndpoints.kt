package com.wesleyedwards.harvest.data

import com.lightningkite.lightningserver.BadRequestException
import com.lightningkite.lightningserver.ForbiddenException
import com.lightningkite.lightningserver.NotFoundException
import com.lightningkite.lightningserver.auth.id
import com.lightningkite.lightningserver.auth.noAuth
import com.lightningkite.lightningserver.auth.or
import com.lightningkite.lightningserver.auth.require
import com.lightningkite.lightningserver.definition.builder.ServerBuilder
import com.lightningkite.lightningserver.http.post
import com.lightningkite.lightningserver.runtime.ServerRuntime
import com.lightningkite.lightningserver.typed.ApiHttpHandler
import com.lightningkite.lightningserver.typed.auth
import com.lightningkite.lightningserver.typed.registerTable
import com.lightningkite.services.database.*
import com.lightningkite.services.database.optics.Lens
import com.wesleyedwards.harvest.*
import kotlinx.coroutines.flow.toList
import kotlin.uuid.Uuid

/**
 * Games and their scores. Anyone with a game's link can see it and add a score; only the owner (or whoever entered a
 * score, by its edit key) can change one.
 */
object GameEndpoints : ServerBuilder() {
    private val playerCounts = 1..6

    private val games = Server.database.registerTable<Game>("Game")
    private val scores = Server.database.registerTable<Score>("Score")

    context(_: ServerRuntime)
    private suspend fun ownedGame(id: Game.ID, user: User.ID): Game {
        val game = games().get(id) ?: throw NotFoundException("No such game.")
        if (game.owner != user) throw ForbiddenException("Only the game's owner can do that.")
        return game
    }

    private fun checkScore(name: String, avatar: String, sheet: ScoreSheet) {
        checkName(name)
        checkAvatar(avatar)
        val counts = listOf(
            sheet.fields, sheet.pastures, sheet.grain, sheet.vegetables, sheet.sheep, sheet.boar, sheet.cattle,
            sheet.unusedSpaces, sheet.fencedStables, sheet.rooms, sheet.familyMembers, sheet.beggingCards,
        )
        if (counts.any { it !in 0..99 }) throw BadRequestException("Counts must be between 0 and 99.")
        if (sheet.cardPoints !in -99..999 || sheet.bonusPoints !in -99..999) throw BadRequestException("Points must be between -99 and 999.")
    }

    val create = path.path("create").post bind ApiHttpHandler(
        summary = "Create Game",
        description = "Starts a game that waits for playerCount scores.",
        auth = UserAuth.require(),
        implementation = { input: CreateGame ->
            if (input.playerCount !in playerCounts) throw BadRequestException("A game has 1 to 6 players.")
            games().insertOne(Game(owner = auth.id, playerCount = input.playerCount))
        }
    )

    val view = path.path("view").post bind ApiHttpHandler(
        summary = "View Game",
        description = "The game and who has entered a score. Each score's sheet is only shown once every score is in, except to the game's owner and to whoever holds its edit key. Doesn't need a login.",
        auth = UserAuth.require() or noAuth,
        // Claude: a String, not a Game.ID, so a mangled link is a 404 rather than a failed parse (a 500).
        implementation = { input: ViewGame ->
            val missing = NotFoundException("There's no game at this link.")
            val id = Uuid.parseOrNull(input.game)?.let { Game.ID(it) } ?: throw missing
            val game = games().get(id) ?: throw missing
            val isOwner = authOrNull?.id == game.owner
            val all = scores().find(Condition { it.game eq id }, orderBy = listOf(SortPart(Lens<Score>().createdAt))).toList()
            val complete = all.size >= game.playerCount
            GameView(
                game = game,
                players = all.map { score ->
                    val canEdit = isOwner || score.editKey in input.editKeys
                    PlayerView(score._id, score.name, score.avatar, score.sheet.takeIf { complete || canEdit }, canEdit)
                },
                complete = complete,
                isOwner = isOwner,
            )
        }
    )

    val addScore = path.path("add-score").post bind ApiHttpHandler(
        summary = "Add Score",
        description = "Adds a player's score to a game that's still waiting for scores. Returns the key that lets this device edit it later. Doesn't need a login.",
        auth = UserAuth.require() or noAuth,
        implementation = { input: AddScore ->
            checkScore(input.name, input.avatar, input.sheet)
            val game = games().get(input.game) ?: throw NotFoundException("There's no game at this link.")
            val full = BadRequestException("All ${game.playerCount} scores are already in.")
            if (scores().count(Condition { it.game eq game._id }) >= game.playerCount) throw full
            val score = scores().insertOne(
                Score(game = game._id, name = input.name.trim(), avatar = input.avatar, sheet = input.sheet, editKey = Uuid.random().toString())
            )
            // Claude: two players can submit the last slot at once; the later one backs out.
            val earlier = scores().count(Condition { (it.game eq game._id) and (it.createdAt lte score.createdAt) })
            if (earlier > game.playerCount) {
                scores().deleteOneById(score._id)
                throw full
            }
            AddedScore(score._id, score.editKey)
        }
    )

    val editScore = path.path("edit-score").post bind ApiHttpHandler(
        summary = "Edit Score",
        description = "Changes a score's name and sheet. Needs the score's edit key, or a login as the game's owner.",
        auth = UserAuth.require() or noAuth,
        implementation = { input: EditScore ->
            checkScore(input.name, input.avatar, input.sheet)
            val score = scores().get(input.score) ?: throw NotFoundException("That score was removed.")
            val game = games().get(score.game) ?: throw NotFoundException("That game was deleted.")
            if (authOrNull?.id != game.owner && input.editKey != score.editKey) throw ForbiddenException("You can only edit scores you entered.")
            scores().updateOneById(score._id, Modification {
                it.name assign input.name.trim()
                it.avatar assign input.avatar
                it.sheet assign input.sheet
            })
            Unit
        }
    )

    val removeScore = path.path("remove-score").post bind ApiHttpHandler(
        summary = "Remove Score",
        description = "Removes a score from one of the user's games, making room for another.",
        auth = UserAuth.require(),
        implementation = { id: Score.ID ->
            val score = scores().get(id) ?: throw NotFoundException("That score was already removed.")
            ownedGame(score.game, auth.id)
            scores().deleteOneById(id)
            Unit
        }
    )

    val setPlayerCount = path.path("set-player-count").post bind ApiHttpHandler(
        summary = "Set Player Count",
        description = "Changes how many scores one of the user's games waits for. It can't be fewer than the scores already in.",
        auth = UserAuth.require(),
        implementation = { input: SetPlayerCount ->
            val game = ownedGame(input.game, auth.id)
            if (input.playerCount !in playerCounts) throw BadRequestException("A game has 1 to 6 players.")
            val entered = scores().count(Condition { it.game eq game._id })
            if (input.playerCount < entered) throw BadRequestException("$entered scores are already in. Remove one first.")
            games().updateOneById(game._id, Modification { it.playerCount assign input.playerCount })
            Unit
        }
    )

    val delete = path.path("delete").post bind ApiHttpHandler(
        summary = "Delete Game",
        description = "Deletes one of the user's games and its scores.",
        auth = UserAuth.require(),
        implementation = { id: Game.ID ->
            ownedGame(id, auth.id)
            scores().deleteManyIgnoringOld(Condition { it.game eq id })
            games().deleteOneById(id)
            Unit
        }
    )

    val history = path.path("history").post bind ApiHttpHandler(
        summary = "Game History",
        description = "The user's games, newest first, with every score that's in.",
        auth = UserAuth.require(),
        implementation = { _: Unit ->
            val mine = games().find(
                Condition { it.owner eq auth.id },
                orderBy = listOf(SortPart(Lens<Game>().createdAt, ascending = false)),
            ).toList()
            val ids = mine.map { it._id }.toSet()
            val byGame = scores().find(Condition { it.game inside ids }, orderBy = listOf(SortPart(Lens<Score>().createdAt)))
                .toList().groupBy { it.game }
            mine.map { game ->
                GameSummary(game, byGame[game._id].orEmpty().map { PlayerView(it._id, it.name, it.avatar, it.sheet, canEdit = true) })
            }
        }
    )

    context(_: ServerRuntime)
    suspend fun deleteGamesOf(user: User.ID) {
        val ids = games().find(Condition { it.owner eq user }).toList().map { it._id }.toSet()
        scores().deleteManyIgnoringOld(Condition { it.game inside ids })
        games().deleteManyIgnoringOld(Condition { it.owner eq user })
    }
}
