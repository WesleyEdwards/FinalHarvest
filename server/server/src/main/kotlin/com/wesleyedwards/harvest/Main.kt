package com.wesleyedwards.harvest

import com.lightningkite.kotlinercli.cli
import com.lightningkite.lightningserver.engine.netty.NettyEngine
import com.lightningkite.lightningserver.settings.loadFromFile
import com.lightningkite.services.kfile.KFile
import kotlinx.coroutines.runBlocking
import kotlin.time.Clock

private lateinit var settingsFile: KFile

fun setup(settings: String = "settings.json") {
    settingsFile = KFile(settings)
}

fun serve() {
    NettyEngine(Server.build(), Clock.System).apply {
        settings.loadFromFile(settingsFile, internalSerializersModule)
        runBlocking { settings.ready() }
        start()
    }
}

fun main(vararg args: String) = cli(
    arguments = args,
    setup = ::setup,
    available = listOf(::serve),
    useInteractive = true,
)
