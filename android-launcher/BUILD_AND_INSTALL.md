# TCL 55T6D Google TV Launcher APK

This folder contains a ready-to-build **Android TV Leanback Launcher** wrapper that bundles your liquid-clear-glass dashboard offline inside a fullscreen Android TV `WebView` with a native bridge (`TclTvBridge`) for:
- Launching real installed TV apps (`LEANBACK_LAUNCHER` / `LAUNCHER`)
- Opening real Android TV Settings screens (`Wi-Fi`, `Bluetooth`, `Display`, `Sound`, `Storage`, `Apps`, `Accounts`, `Privacy`, `Accessibility`, `Language`, `Date & Time`, `Keyboard`, `About`)
- Reading live device **Wi-Fi**, **Bluetooth**, and **storage** stats (`StatFs`)
- Handling the TV remote **Back** key cleanly inside the dashboard

> Note: This AI Studio workspace does not include Java/Gradle/Android SDK, so it cannot compile the `.apk` file here directly. Use **Option A (GitHub Actions)** or **Option B (Android Studio)** below.

---

## Option A — Build the APK on GitHub (No Android Studio Needed)
1. Push/sync this project to a GitHub repository.
2. Open the **Actions** tab on GitHub and run **Build TCL 55T6D Launcher APK**.
3. Download **`TCL-55T6D-Launcher-APK`** (`app-debug.apk`) when the workflow finishes.

## Option B — Build Locally in Android Studio
1. From the project root, run:
   ```bash
   npm install
   npm run build
   rm -rf android-launcher/app/src/main/assets
   mkdir -p android-launcher/app/src/main/assets
   cp -r dist/* android-launcher/app/src/main/assets/
   ```
2. Open the `android-launcher/` folder in **Android Studio**.
3. Choose **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
4. Find the APK at `android-launcher/app/build/outputs/apk/debug/app-debug.apk`.

---

## Install & Run on Your TCL 55T6D via ADB
1. On your TV: **Settings → System → About → Android TV OS build** (tap 7 times if Developer options aren't enabled yet).
2. In **Settings → System → Developer options**, enable **USB / Network debugging**.
3. From a computer on the same Wi-Fi (`Kasongo Must go-5G`):
   ```bash
   adb connect <YOUR_TV_IP>:5555
   adb install -r app-debug.apk
   ```
4. Press **Home** on the TCL remote and choose **TCL 55T6D Home** (or launch it from your Apps row first to test it safely).

### To switch back to the official Google TV Home anytime
- On your TV, go to **Settings → Apps → Default apps → Home app** and pick **Google TV Home**, or run:
  ```bash
  adb uninstall com.tcl55t6d.launcher
  ```

## Important Note About Google Sign-In
Google blocks `signInWithPopup` inside embedded Android WebViews. When running inside the APK, use **Settings → Accounts & Profiles → Open TV System Accounts** (native Android account screen) for adding your Google account on the TV itself.
