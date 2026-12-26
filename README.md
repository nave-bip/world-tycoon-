# Timber Tycoon 3D — Android Capacitor Project

Low-Poly 3D Tycoon game built with Three.js, locked to Landscape fullscreen immersive mode for Android via Capacitor.

## One-Click APK Build (GitHub Actions)
1. Unzip this folder and push its contents to a new GitHub repository (`main` branch).
2. Open the **Actions** tab in your GitHub repository.
3. Select **Build Android APK** and click **Run workflow** (or push any commit).
4. Once the build finishes (~2–3 minutes), download the `timber-tycoon-3d-apk` artifact containing `app-debug.apk` and install it on your Android device.

## Local Development & Build
```bash
npm install
npx cap add android
npx cap sync android
npx cap open android
```

## Controls
- **Mobile:** Left-side floating virtual joystick to move; Auto-Interact chops trees, fights bears, mines gold, and sells to customers automatically. Use the right-side Action button for manual swings or opening nearby shops.
- **Desktop:** `WASD` or Arrow keys to move, `Space` for action, `E` to open nearby shop.
- **Secret Admin Panel:** Open **Settings** -> **System** (or long-press the Cash counter for 1.5s) and enter PIN `0909`.
