package com.wesleyedwards.harvest

import com.lightningkite.lightningserver.BadRequestException
import com.lightningkite.lightningserver.ForbiddenException
import com.lightningkite.lightningserver.NotFoundException
import com.lightningkite.lightningserver.auth.Authentication
import com.lightningkite.lightningserver.auth.testAuth
import com.lightningkite.lightningserver.runtime.test.TestRunner
import com.lightningkite.lightningserver.runtime.test.execute
import com.lightningkite.lightningserver.runtime.test.testBlocking
import com.lightningkite.lightningserver.settings.set
import com.lightningkite.lightningserver.typed.test
import com.lightningkite.services.cache.Cache
import com.lightningkite.services.data.toEmailAddress
import com.lightningkite.services.database.*
import com.wesleyedwards.harvest.data.GameEndpoints
import com.wesleyedwards.harvest.data.UserEndpoints
import com.wesleyedwards.harvest.data.UserEndpoints.info
import com.lightningkite.lightningserver.auth.id
import kotlin.test.*

class GameEndpointsTest {
    private fun testServer(action: suspend context(TestRunner<Server>) Server.() -> Unit) = Server.testBlocking(
        settings = {
            database set Database.Settings("ram")
            cache set Cache.Settings("ram")
        },
        action = action,
    )

    context(_: TestRunner<*>)
    private suspend fun signUp(email: String = "host@test.com"): Authentication<User> =
        UserAuth.testAuth(execute { User.info.table().insertOne(User(email = email.toEmailAddress(), name = "Host")) })

    private val sheet = ScoreSheet(fields = 3, sheep = 4, rooms = 3, house = HouseType.Clay, familyMembers = 4)

    @Test
    fun `other players see sheets only once every score is in`() = testServer {
        val host = signUp()
        val game = GameEndpoints.create.test(host, CreateGame(playerCount = 2))

        val alice = GameEndpoints.addScore.test(null, AddScore(game._id, " Alice ", sheet))
        val asAlice = GameEndpoints.view.test(null, ViewGame(game._id.toString(), listOf(alice.editKey)))
        assertFalse(asAlice.complete)
        assertEquals("Alice", asAlice.players.single().name)
        assertEquals(sheet, asAlice.players.single().sheet)
        assertTrue(asAlice.players.single().canEdit)

        val stranger = GameEndpoints.view.test(null, ViewGame(game._id.toString()))
        assertNull(stranger.players.single().sheet)
        assertFalse(stranger.players.single().canEdit)

        val asHost = GameEndpoints.view.test(host, ViewGame(game._id.toString()))
        assertTrue(asHost.isOwner)
        assertEquals(sheet, asHost.players.single().sheet)

        GameEndpoints.addScore.test(null, AddScore(game._id, "Bob", ScoreSheet()))
        val done = GameEndpoints.view.test(null, ViewGame(game._id.toString()))
        assertTrue(done.complete)
        assertEquals(listOf("Alice", "Bob"), done.players.map { it.name })
        assertTrue(done.players.all { it.sheet != null })
    }

    @Test
    fun `a full game takes no more scores until the owner makes room`() = testServer {
        val host = signUp()
        val game = GameEndpoints.create.test(host, CreateGame(playerCount = 1))
        val first = GameEndpoints.addScore.test(host, AddScore(game._id, "Host", sheet))
        assertFailsWith<BadRequestException> { GameEndpoints.addScore.test(null, AddScore(game._id, "Late", sheet)) }

        GameEndpoints.setPlayerCount.test(host, SetPlayerCount(game._id, 2))
        GameEndpoints.addScore.test(null, AddScore(game._id, "Late", sheet))
        assertFailsWith<BadRequestException> { GameEndpoints.setPlayerCount.test(host, SetPlayerCount(game._id, 1)) }

        GameEndpoints.removeScore.test(host, first.score)
        assertEquals(listOf("Late"), GameEndpoints.view.test(host, ViewGame(game._id.toString())).players.map { it.name })
    }

    @Test
    fun `only the owner or the edit key changes a score`() = testServer {
        val host = signUp()
        val other = signUp("other@test.com")
        val game = GameEndpoints.create.test(host, CreateGame(playerCount = 3))
        val added = GameEndpoints.addScore.test(null, AddScore(game._id, "Alice", sheet))

        assertFailsWith<ForbiddenException> {
            GameEndpoints.editScore.test(null, EditScore(added.score, "wrong", "Alice", ScoreSheet()))
        }
        assertFailsWith<ForbiddenException> {
            GameEndpoints.editScore.test(other, EditScore(added.score, null, "Alice", ScoreSheet()))
        }
        GameEndpoints.editScore.test(null, EditScore(added.score, added.editKey, "Alicia", sheet.copy(cattle = 2)))
        GameEndpoints.editScore.test(host, EditScore(added.score, null, "Alicia", sheet.copy(cattle = 3)))

        val player = GameEndpoints.view.test(host, ViewGame(game._id.toString())).players.single()
        assertEquals("Alicia", player.name)
        assertEquals(3, player.sheet!!.cattle)

        assertFailsWith<ForbiddenException> { GameEndpoints.removeScore.test(other, added.score) }
        assertFailsWith<ForbiddenException> { GameEndpoints.delete.test(other, game._id) }
    }

    @Test
    fun `scores need a name and sensible counts`() = testServer {
        val host = signUp()
        val game = GameEndpoints.create.test(host, CreateGame(playerCount = 2))
        assertFailsWith<BadRequestException> { GameEndpoints.addScore.test(null, AddScore(game._id, "  ", sheet)) }
        assertFailsWith<BadRequestException> { GameEndpoints.addScore.test(null, AddScore(game._id, "A", sheet.copy(sheep = -1))) }
        assertFailsWith<BadRequestException> { GameEndpoints.create.test(host, CreateGame(playerCount = 0)) }
        GameEndpoints.addScore.test(null, AddScore(game._id, "A", sheet.copy(cardPoints = -2)))
    }

    @Test
    fun `a bad link is a 404`() = testServer {
        assertFailsWith<NotFoundException> { GameEndpoints.view.test(null, ViewGame("not-a-game")) }
        assertFailsWith<NotFoundException> { GameEndpoints.view.test(null, ViewGame(Game.ID().toString())) }
    }

    @Test
    fun `history lists the owner's games newest first and deleting removes them`() = testServer {
        val host = signUp()
        val other = signUp("other@test.com")
        val older = GameEndpoints.create.test(host, CreateGame(playerCount = 2))
        GameEndpoints.addScore.test(null, AddScore(older._id, "Alice", sheet))
        val newer = GameEndpoints.create.test(host, CreateGame(playerCount = 2))
        GameEndpoints.create.test(other, CreateGame(playerCount = 2))

        val history = GameEndpoints.history.test(host, Unit)
        assertEquals(listOf(newer._id, older._id), history.map { it.game._id })
        assertEquals(sheet, history[1].players.single().sheet)

        GameEndpoints.delete.test(host, older._id)
        assertEquals(listOf(newer._id), GameEndpoints.history.test(host, Unit).map { it.game._id })
        assertFailsWith<NotFoundException> { GameEndpoints.view.test(null, ViewGame(older._id.toString())) }
    }

    @Test
    fun `deleting an account deletes its games`() = testServer {
        val host = signUp()
        val game = GameEndpoints.create.test(host, CreateGame(playerCount = 2))
        UserEndpoints.rest.deleteItem.test(host.id, host, Unit)
        assertFailsWith<NotFoundException> { GameEndpoints.view.test(null, ViewGame(game._id.toString())) }
    }

    @Test
    fun `players' pictures show to everyone and only sensible ones are accepted`() = testServer {
        val host = signUp()
        val game = GameEndpoints.create.test(host, CreateGame(playerCount = 2))
        val photo = "data:image/jpeg;base64,/9j/4AAQSkZJRg=="
        val added = GameEndpoints.addScore.test(null, AddScore(game._id, "Alice", sheet, avatar = "preset:sheep"))
        assertEquals("preset:sheep", GameEndpoints.view.test(null, ViewGame(game._id.toString())).players.single().avatar)

        GameEndpoints.editScore.test(null, EditScore(added.score, added.editKey, "Alice", sheet, avatar = photo))
        assertEquals(photo, GameEndpoints.history.test(host, Unit).single().players.single().avatar)

        for (bad in listOf("https://example.com/me.png", "preset:../x", "data:image/svg+xml;base64,PHN2Zz4=", "data:image/png;base64," + "A".repeat(60_000))) {
            assertFailsWith<BadRequestException>(bad.take(40)) { GameEndpoints.addScore.test(null, AddScore(game._id, "Bob", sheet, avatar = bad)) }
        }
    }

    @Test
    fun `a user sets their own name and picture`() = testServer {
        val host = signUp()
        val updated = UserEndpoints.updateProfile.test(host, UpdateProfile(" Wes ", "preset:farmer-red"))
        assertEquals("Wes", updated.name)
        assertEquals("preset:farmer-red", updated.avatar)
        assertFailsWith<BadRequestException> { UserEndpoints.updateProfile.test(host, UpdateProfile("Wes", "javascript:alert(1)")) }
        assertFailsWith<BadRequestException> { UserEndpoints.updateProfile.test(host, UpdateProfile(" ", "")) }
    }
}
