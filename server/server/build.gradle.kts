plugins {
    alias(libs.plugins.kotlinJvm)
    alias(libs.plugins.serialization)
    alias(libs.plugins.ksp)
    application
}


group = "com.wesleyedwards.harvest"
version = "1.0-SNAPSHOT"


application {
    mainClass.set("com.wesleyedwards.harvest.MainKt")
}


tasks.jar {
    manifest {
        attributes("Main-Class" to "com.wesleyedwards.harvest.MainKt")
    }
}


dependencies {
    // AWS SDK's Apache HTTP client uses this at runtime, but its transitive
    // dependency is not present in the resolved classpath.
    implementation("commons-logging:commons-logging:1.3.5")
    implementation(libs.aws.signin)
    // For some reason, libraries are pulling in different versions of netty
    implementation(enforcedPlatform("io.netty:netty-bom:4.1.100.Final"))

    api(libs.kotliner.cli)
    api(sa.database)
    api(sa.database.jsonfile)
    api(sa.database.mongodb)
    api(ls.core)
    api(ls.typed)
    api(ls.sessions)
    api(ls.sessions.email)
    implementation(sa.email.javasmtp)
    implementation(ls.engine.netty)
    implementation(ls.engine.aws.serverless)
    implementation(ls.secret.source.aws)

    ksp(sa.database.processor)

    testImplementation(kotlin("test"))
}

kotlin {
    sourceSets.main {
        kotlin.srcDir("build/generated/ksp/main/kotlin")
    }
    compilerOptions {
        optIn.add("kotlin.time.ExperimentalTime")
        optIn.add("kotlin.uuid.ExperimentalUuidApi")
    }
}

tasks.named<JavaExec>("run") {
    standardInput = System.`in`
}
java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(17)
    }
}

tasks.getByName<Zip>("distZip"){
    archiveFileName.set("server.zip")
}
/** `-Psettings=settings.sandbox.json` picks another settings file than settings.json. */
fun settingsArgs(): List<String> = (findProperty("settings") as String?)?.let { listOf("--settings", it) } ?: emptyList()

tasks.register<JavaExec>("generateSdk") {
    group = "deploy"
    classpath(sourceSets.main.get().runtimeClasspath)
    mainClass.set("com.wesleyedwards.harvest.MainKt")
    args(settingsArgs() + "sdk")
    workingDir(project.rootDir)
}
tasks.register<JavaExec>("serve") {
    group = "application"
    classpath(sourceSets.main.get().runtimeClasspath)
    mainClass.set("com.wesleyedwards.harvest.MainKt")
    args(settingsArgs() + "serve")
    workingDir(project.rootDir)
}

tasks.register<Sync>("lambda") {
    group = "deploy"
    into(layout.buildDirectory.dir("dist/lambda"))
    val jarTask = tasks.getByName("jar")
    dependsOn(jarTask)
    val output = jarTask.outputs.files.find { it.extension == "jar" }!!
    from(zipTree(output))
    into("lib") {
        from(configurations.runtimeClasspath)
    }
}
