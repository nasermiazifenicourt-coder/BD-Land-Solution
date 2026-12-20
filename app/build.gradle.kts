plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.miazi.bdlandsolution"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.miazi.bdlandsolution"
        minSdk = 24
        targetSdk = 34
        versionCode = 1
        versionName = "1.0.0"
    }

    buildTypes {
        release { isMinifyEnabled = false }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }

    // অ্যাপের পেজগুলো রিপোর ../web ফোল্ডার থেকেই আসে
    sourceSets { getByName("main") { assets.srcDirs("../web") } }
}

dependencies {
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.webkit:webkit:1.11.0")
}
