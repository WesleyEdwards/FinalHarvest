package com.wesleyedwards.harvest

import com.lightningkite.services.data.EmailAddress
import com.lightningkite.services.data.GenerateDataClassPaths
import com.lightningkite.services.data.Index
import com.lightningkite.services.database.HasId
import com.lightningkite.services.database.TypedId
import kotlinx.serialization.Serializable
import kotlin.time.Clock.System.now
import kotlin.time.Instant
import kotlin.uuid.Uuid

@Serializable
enum class UserRole { User, Admin, Root }

@Serializable
@GenerateDataClassPaths
data class User(
    override val _id: ID = ID(),
    val email: EmailAddress,
    /** Prefills the user's own score sheet. */
    val name: String = "",
    /** Their picture: see [Score.avatar]. */
    val avatar: String = "",
    val role: UserRole = UserRole.User,
) : HasId<User.ID> {

    @JvmInline
    @Serializable
    value class ID(override val raw: Uuid = Uuid.random()) : TypedId<Uuid, ID> {
        override fun toString(): String = raw.toString()
    }
}

/**
 * One finished game of Agricola. Its [owner] made it and shares its link; anyone with the link can add a score until
 * [playerCount] scores are in, and then everyone sees the results.
 */
@Serializable
@GenerateDataClassPaths
data class Game(
    override val _id: ID = ID(),
    @Index val owner: User.ID,
    val playerCount: Int,
    val createdAt: Instant = now(),
) : HasId<Game.ID> {

    @JvmInline
    @Serializable
    value class ID(override val raw: Uuid = Uuid.random()) : TypedId<Uuid, ID> {
        override fun toString(): String = raw.toString()
    }
}

@Serializable
enum class HouseType { Wood, Clay, Stone }

/** What a player counts on their farm at the end of the game. The web app turns it into points. */
@Serializable
data class ScoreSheet(
    val fields: Int = 0,
    val pastures: Int = 0,
    val grain: Int = 0,
    val vegetables: Int = 0,
    val sheep: Int = 0,
    val boar: Int = 0,
    val cattle: Int = 0,
    val unusedSpaces: Int = 0,
    val fencedStables: Int = 0,
    val rooms: Int = 2,
    val house: HouseType = HouseType.Wood,
    val familyMembers: Int = 2,
    val beggingCards: Int = 0,
    val cardPoints: Int = 0,
    val bonusPoints: Int = 0,
)

/**
 * One player's score in a [game]. [editKey] lets whoever entered it change it later; only they and the game's owner
 * ever see it.
 */
@Serializable
@GenerateDataClassPaths
data class Score(
    override val _id: ID = ID(),
    @Index val game: Game.ID,
    val name: String,
    /** The player's picture: empty for none, `preset:<id>` for one of the web app's drawings, or a small image's data URL. */
    val avatar: String = "",
    val sheet: ScoreSheet,
    val editKey: String,
    val createdAt: Instant = now(),
) : HasId<Score.ID> {

    @JvmInline
    @Serializable
    value class ID(override val raw: Uuid = Uuid.random()) : TypedId<Uuid, ID> {
        override fun toString(): String = raw.toString()
    }
}

/** A game as anyone with its link sees it. */
@Serializable
data class GameView(
    val game: Game,
    val players: List<PlayerView>,
    /** Every score is in, so every [PlayerView.sheet] is filled in. */
    val complete: Boolean,
    /** The viewer is signed in as the game's owner. */
    val isOwner: Boolean,
)

/** [sheet] is hidden (null) from other players until the game is complete. */
@Serializable
data class PlayerView(
    val score: Score.ID,
    val name: String,
    val avatar: String,
    val sheet: ScoreSheet?,
    val canEdit: Boolean,
)

/** Asks for [game]. [editKeys] are the keys this device got for the scores it entered. */
@Serializable
data class ViewGame(val game: String, val editKeys: List<String> = emptyList())

@Serializable
data class AddScore(val game: Game.ID, val name: String, val sheet: ScoreSheet, val avatar: String = "")

/** The new score's id, and the key that lets this device edit it. */
@Serializable
data class AddedScore(val score: Score.ID, val editKey: String)

/** Changes a score. [editKey] is needed unless the caller owns the game. */
@Serializable
data class EditScore(val score: Score.ID, val editKey: String?, val name: String, val sheet: ScoreSheet, val avatar: String = "")

@Serializable
data class CreateGame(val playerCount: Int)

@Serializable
data class UpdateProfile(val name: String, val avatar: String)

@Serializable
data class SetPlayerCount(val game: Game.ID, val playerCount: Int)

/** One of the owner's games, for their history. [players] have every sheet that's in. */
@Serializable
data class GameSummary(
    val game: Game,
    val players: List<PlayerView>,
)
