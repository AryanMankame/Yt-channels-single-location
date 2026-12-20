# 5. Build

Requirements: JDK 17+, Android SDK platform 34 + build-tools 34.0.0 (`sdk.dir` in `local.properties`), internet for Gradle.
```
./gradlew assembleDebug          # → app/build/outputs/apk/debug/app-debug.apk
./gradlew testDebugUnitTest
adb install -r app/build/outputs/apk/debug/app-debug.apk
python3 tools/make_catalog.py    # regenerate catalogue; bump catalogVersion to re-seed new ids
```
A prebuilt debug APK is in `dist/`. Release: add a signing config and `./gradlew assembleRelease`.
