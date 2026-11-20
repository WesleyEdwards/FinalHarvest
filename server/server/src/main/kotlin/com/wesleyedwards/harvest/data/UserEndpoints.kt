package com.wesleyedwards.harvest.data

import com.lightningkite.lightningserver.BadRequestException
import com.lightningkite.lightningserver.auth.id
import com.lightningkite.lightningserver.auth.require
import com.lightningkite.lightningserver.definition.builder.ServerBuilder
import com.lightningkite.lightningserver.http.post
import com.lightningkite.lightningserver.typed.ApiHttpHandler
import com.lightningkite.lightningserver.typed.ModelInfo
import com.lightningkite.lightningserver.typed.ModelRestEndpoints
import com.lightningkite.lightningserver.typed.auth
import com.lightningkite.lightningserver.typed.modelInfo
import com.lightningkite.services.database.*
import com.wesleyedwards.harvest.*

object UserEndpoints : ServerBuilder() {
    private val info: ModelInfo<User, User, User.ID> = Server.database.modelInfo(
        // Claude: the old default; renaming it would orphan the deployed users.
        tableName = "User",
        auth = UserAuth.require(),
        permissions = {
            val self = Condition<User> { it._id eq auth.id }
            ModelPermissions(
                create = Condition.Never,
                read = self,
                // Claude: profiles change through updateProfile, which checks them.
                update = Condition.Never,
                delete = self,
            )
        },
        signals = {
            it.postDelete { user -> GameEndpoints.deleteGamesOf(user._id) }
        }
    )

    val rest = path include ModelRestEndpoints(info)

    val updateProfile = path.path("update-profile").post bind ApiHttpHandler(
        summary = "Update Profile",
        description = "Sets the user's name and picture, which fill in their own score sheets.",
        auth = UserAuth.require(),
        implementation = { input: UpdateProfile ->
            checkName(input.name)
            checkAvatar(input.avatar)
            info.table().updateOneById(auth.id, Modification {
                it.name assign input.name.trim()
                it.avatar assign input.avatar
            })
            info.table().get(auth.id)!!
        }
    )

    val User.Companion.info get() = this@UserEndpoints.info
}

fun checkName(name: String) {
    if (name.isBlank()) throw BadRequestException("Enter a name.")
    if (name.trim().length > 40) throw BadRequestException("That name is too long.")
}

private val presetAvatar = Regex("preset:[a-z0-9-]{1,30}")
private val imageAvatar = Regex("data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*")

/** Accepts no picture, a preset, or a small image (the web app shrinks photos to about 10 KB). */
fun checkAvatar(avatar: String) {
    val ok = avatar.isEmpty() || presetAvatar.matches(avatar) || (avatar.length <= 60_000 && imageAvatar.matches(avatar))
    if (!ok) throw BadRequestException("That picture can't be used. Try a smaller one.")
}
