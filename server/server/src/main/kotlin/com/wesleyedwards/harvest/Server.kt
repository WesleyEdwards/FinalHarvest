package com.wesleyedwards.harvest

import com.lightningkite.lightningserver.auth.AuthRequirement
import com.lightningkite.lightningserver.auth.require
import com.lightningkite.lightningserver.cors.CorsInterceptor
import com.lightningkite.lightningserver.cors.CorsSettings
import com.lightningkite.lightningserver.definition.Runtime
import com.lightningkite.lightningserver.definition.builder.ServerBuilder
import com.lightningkite.lightningserver.definition.set
import com.lightningkite.lightningserver.http.HttpHandler
import com.lightningkite.lightningserver.http.HttpResponse
import com.lightningkite.lightningserver.http.get
import com.lightningkite.lightningserver.plainText
import com.lightningkite.lightningserver.serialization.StandardWithInternalModule
import com.lightningkite.lightningserver.serialization.registerBasicMediaTypeCoders
import com.lightningkite.lightningserver.typed.MetaEndpoints
import com.lightningkite.lightningserver.typed.sdk.module
import com.lightningkite.services.cache.Cache
import com.lightningkite.services.cache.dynamodb.DynamoDbCache
import com.lightningkite.services.database.Database
import com.lightningkite.services.database.jsonfile.JsonFileDatabase
import com.lightningkite.services.database.mongodb.MongoDatabase
import com.lightningkite.services.database.validation.AnnotationValidators
import com.lightningkite.services.email.EmailService
import com.lightningkite.services.email.javasmtp.JavaSmtpEmailService
import com.wesleyedwards.harvest.UserAuth.RoleCache.userRole
import com.wesleyedwards.harvest.data.*

object Server : ServerBuilder() {
    override val annotationValidators: Runtime<AnnotationValidators> = Runtime {
        AnnotationValidators.StandardWithInternalModule()
    }

    val cache = setting("cache", Cache.Settings())
    val database = setting("database", Database.Settings())
    val email = setting("email", EmailService.Settings())
    val cors = setting("cors", CorsSettings())

    /** Who gets the Root role (so may use /meta's admin endpoints), matched ignoring case. */
    val admins = setting("admins", emptyList<String>())

    init {
        install(CorsInterceptor(cors))
        registerBasicMediaTypeCoders()

        MongoDatabase
        JsonFileDatabase
        JavaSmtpEmailService
        DynamoDbCache

        AuthRequirement.IsSuperUser set UserAuth.require { it.userRole() >= UserRole.Root }
        AuthRequirement.IsAdmin set UserAuth.require { it.userRole() >= UserRole.Admin }
    }

    val root = path.get bind HttpHandler {
        HttpResponse.plainText("Final Harvest server is running.")
    }

    // @Formatter:off
    val users =         path.path("users")  module UserEndpoints
    val authEndpoints = path.path("auth")   module UserAuth
    val games =         path.path("game")   module GameEndpoints
    val meta =          path.path("meta")   module MetaEndpoints("com.wesleyedwards.harvest", database, cache)
    // @Formatter:on
}
