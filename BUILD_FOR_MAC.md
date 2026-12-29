# Building & Installing Adrian for iOS / iPadOS (\$0 — No Apple Developer Account Needed)

## Option A: Compile on Your Friend's Mac (5 Minutes)

Prerequisites on Mac: **Node.js 20+** and **Xcode** (free from the Mac App Store).

```bash
cd adrian-ios
npm install
npx cap add ios
npx cap sync ios

xcodebuild \
  -workspace ios/App/App.xcworkspace \
  -scheme App \
  -configuration Release \
  -sdk iphoneos \
  -archivePath build/Adrian.xcarchive \
  CODE_SIGNING_ALLOWED=NO \
  CODE_SIGNING_REQUIRED=NO \
  CODE_SIGN_IDENTITY="" \
  archive

mkdir -p build/Payload
cp -r build/Adrian.xcarchive/Products/Applications/App.app build/Payload/
cd build && zip -r ../Adrian.ipa Payload
```

Send **`Adrian.ipa`** back to your iPhone / iPad!

## Option B: Free Automatic Build on GitHub Actions (No Mac Needed)

1. Push the `adrian-ios` folder to a GitHub repository.
2. Open the **Actions** tab → run **Build Unsigned Adrian.ipa (Free macOS Runner)**.
3. Download **`Adrian-iOS-IPA`** (`Adrian.ipa`) from the workflow artifacts.

---

## Installing `Adrian.ipa` on Your iPhone / iPad (Free via SideStore)

1. Install **SideStore** once via USB-C from your Windows PC.
2. Transfer `Adrian.ipa` to your iPhone/iPad and open it in **SideStore** (signs with your free Apple ID and auto-refreshes over Wi-Fi every 7 days without needing USB-C again).

---

## Connecting to Your PC Obsidian Vault (Tailscale — Free)

1. Install **Tailscale** on your Windows PC and on your iPhone/iPad (same account).
2. On your Windows PC, start the bridge:
   ```powershell
   cd C:\Users\feras\.gemini\antigravity\scratch\adrian-desktop
   node adrian-mobile-server.cjs
   ```
3. Copy the printed **Tailscale URL** (`http://100.x.x.x:47821`) and **Token** into **Adrian iOS → Settings (gear icon) → Test Connection → Save**.
