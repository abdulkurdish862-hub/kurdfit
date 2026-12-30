import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("com.google.gms.google-services")
}

// Load signing credentials EXCLUSIVELY from an untracked file OUTSIDE Git
val keystorePropsFile = rootProject.file(System.getenv("KURDFIT_KEYSTORE_PROPS") ?: "../keystore.properties")
val keystoreProps = Properties().apply {
    if (keystorePropsFile.exists()) {
        keystorePropsFile.inputStream().use { load(it) }
    }
}

android {
    namespace = "com.kurdfit.app"
    compileSdk = 35
    ndkVersion = "27.1.12297006"

    defaultConfig {
        applicationId = "com.kurdfit.app"
        minSdk = 24
        targetSdk = 35
        versionCode = 1
        versionName = "3.0.0"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        // Zero GEMINI_API_KEY or secret fields in BuildConfig!
    }

    flavorDimensions += "env"
    productFlavors {
        create("staging") {
            dimension = "env"
            applicationIdSuffix = ".staging"
            versionNameSuffix = "-staging"
            val stagingBase = (project.findProperty("STAGING_API_BASE_URL") as String?)
                ?: System.getenv("STAGING_API_BASE_URL")
                ?: ""
            buildConfigField("String", "API_BASE_URL", "\"$stagingBase\"")
            buildConfigField("String", "FUNCTIONS_REGION", "\"europe-west3\"")
            resValue("string", "app_name", "Kurd Fit Staging")
        }
        create("prod") {
            dimension = "env"
            val prodBase = (project.findProperty("PROD_API_BASE_URL") as String?)
                ?: System.getenv("PROD_API_BASE_URL")
                ?: ""
            buildConfigField("String", "API_BASE_URL", "\"$prodBase\"")
            buildConfigField("String", "FUNCTIONS_REGION", "\"europe-west3\"")
            resValue("string", "app_name", "Kurd Fit")
        }
    }

    signingConfigs {
        create("release") {
            val storePath = System.getenv("KURDFIT_KEYSTORE_PATH") ?: keystoreProps.getProperty("storeFile")
            if (!storePath.isNullOrBlank()) {
                storeFile = file(storePath)
                storePassword = System.getenv("KURDFIT_KEYSTORE_PASSWORD") ?: keystoreProps.getProperty("storePassword")
                keyAlias = System.getenv("KURDFIT_KEY_ALIAS") ?: keystoreProps.getProperty("keyAlias")
                keyPassword = System.getenv("KURDFIT_KEY_PASSWORD") ?: keystoreProps.getProperty("keyPassword")
                enableV1Signing = false
                enableV2Signing = true
                enableV3Signing = true
            }
        }
    }

    buildTypes {
        debug {
            isMinifyEnabled = false
            isDebuggable = true
        }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            isDebuggable = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            val releaseSigning = signingConfigs.getByName("release")
            if (releaseSigning.storeFile != null) {
                signingConfig = releaseSigning
            }
        }
    }

    buildFeatures {
        buildConfig = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }

    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
}

dependencies {
    // Capacitor WebView bridge (added automatically by `npx cap add android`)
    implementation(project(":capacitor-android"))

    // Firebase Auth, Functions v2 & Play Integrity App Check — ZERO Gemini SDK in client!
    implementation(platform("com.google.firebase:firebase-bom:33.10.0"))
    implementation("com.google.firebase:firebase-auth")
    implementation("com.google.firebase:firebase-functions")
    implementation("com.google.firebase:firebase-appcheck-playintegrity")
    debugImplementation("com.google.firebase:firebase-appcheck-debug")

    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-play-services:1.9.0")
}
