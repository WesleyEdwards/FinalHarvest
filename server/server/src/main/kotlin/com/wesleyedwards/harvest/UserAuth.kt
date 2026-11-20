package com.wesleyedwards.harvest

import com.lightningkite.lightningserver.NotFoundException
import com.lightningkite.lightningserver.auth.*
import com.lightningkite.lightningserver.definition.builder.ServerBuilder
import com.lightningkite.lightningserver.runtime.ServerRuntime
import com.lightningkite.lightningserver.sessions.AuthEndpoints
import com.lightningkite.lightningserver.sessions.proofs.EmailProofEndpoints
import com.lightningkite.lightningserver.sessions.proofs.PinHandler
import com.lightningkite.lightningserver.typed.AuthAccess
import com.lightningkite.lightningserver.typed.auth
import com.lightningkite.lightningserver.typed.sdk.module
import com.lightningkite.services.data.toEmailAddress
import com.lightningkite.services.database.*
import com.lightningkite.services.email.Email
import com.lightningkite.services.email.EmailAddressWithName
import com.wesleyedwards.harvest.data.UserEndpoints.info
import kotlinx.serialization.KSerializer
import kotlin.time.Duration
import kotlin.time.Duration.Companion.minutes
import kotlin.time.Instant

object UserAuth : PrincipalType<User, User.ID>, ServerBuilder() {
    override val subjectSerializer: KSerializer<User> = User.serializer()
    override val idSerializer: KSerializer<User.ID> = User.ID.serializer()

    context(server: ServerRuntime)
    override suspend fun fetch(id: User.ID): User {
        val user = User.info.table().get(id) ?: throw NotFoundException()
        val isAdmin = Server.admins().any { it.equals(user.email.raw, ignoreCase = true) }
        return if (isAdmin) user.copy(role = UserRole.Root) else user
    }

    // Claude: logging in with a new email makes its account; that's how people sign up.
    context(server: ServerRuntime)
    override suspend fun fetchByProperty(property: String, value: String): User? = when (property) {
        "email" -> User.info.table().run {
            val email = value.toEmailAddress()
            findOne(Condition { it.email eq email })
                ?: insertOne(User(email = email, name = email.raw.substringBefore('@')))
        }

        else -> super.fetchByProperty(property, value)
    }

    override val precache: List<AuthCacheKey<User, *>> = listOf(RoleCache)

    object RoleCache : AuthCacheKey<User, UserRole> {
        override val id: String = "role"
        override val serializer: KSerializer<UserRole> = kotlinx.serialization.serializer()
        override val expireAfter: Duration = 5.minutes

        context(server: ServerRuntime)
        override suspend fun calculate(input: Authentication<User>): UserRole = input.fetch().role

        context(_: ServerRuntime)
        suspend fun Authentication<User>.userRole() = get(RoleCache)

        context(_: ServerRuntime)
        suspend fun AuthAccess<User>.userRole() = auth.userRole()
    }

    private val proofs = path.path("proof")

    // Digits, since mail apps (Gmail's "Copy code", iOS autofill) look for numeric codes.
    val pins = PinHandler(Server.cache, "pins", availableCharacters = ('0'..'9').toList())

    val email = proofs.path("email") include EmailProofEndpoints(
        pin = pins,
        email = Server.email,
        emailTemplate = { to, pin ->
            val minutes = pins.expiration.inWholeMinutes
            Email(
                subject = "Your Final Harvest code is $pin",
                to = listOf(EmailAddressWithName(to)),
                plainText = "Your Final Harvest code is $pin\n\nIt expires in $minutes minutes. Didn't request it? You can ignore this email.",
            )
        },
    )

    val session = path.path("session") include SessionEndpoints()

    class SessionEndpoints : AuthEndpoints<User, User.ID>(
        principal = UserAuth,
        database = Server.database,
        cache = Server.cache,
    ) {
        // Claude: email is the only proof method, so one proof is enough.
        context(server: ServerRuntime)
        override suspend fun requiredProofStrengthFor(subject: User): Int = 10

        // Claude: stay signed in on the phone you score games on.
        context(server: ServerRuntime)
        override suspend fun sessionExpiration(subject: User): Instant? = null

        context(server: ServerRuntime)
        override suspend fun sessionStaleAfter(subject: User): Duration? = null
    }
}
