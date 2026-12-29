# Kings of Vice — iOS app (unsigned .ipa for AltStore / SideStore)

Fullscreen landscape WKWebView wrapper loading https://kingofvice.cfd.
Game updates come from the live site, so the app rarely needs rebuilding.
Login persists (default WKWebsiteDataStore), screen stays on, status bar hidden.

## Why no .ipa file here yet
iOS binaries can only be compiled with Xcode on macOS. This project was
prepared on Linux, so the .ipa must be built on a Mac or in CI.

## Build free with GitHub Actions (recommended)
The game repo `khxzibxtt/king-of-vice` is public, so macOS runners are free.

1. Copy this folder into the repo as `ios/` (so paths match the workflow),
   and copy `.github/workflows/build-ipa.yml` to the repo root `.github/workflows/`.
   - i.e. repo gets: `ios/KingsOfVice/...`, `ios/project.yml`, `.github/workflows/build-ipa.yml`
2. Push to GitHub.
3. GitHub repo → Actions → "Build unsigned IPA" → Run workflow.
4. When green, download the `KingsOfVice-unsigned-ipa` artifact → `KingsOfVice-unsigned.ipa`.

## Build on a Mac instead
```bash
brew install xcodegen
cd ios && xcodegen generate
open KingsOfVice.xcodeproj   # or xcodebuild as in the workflow
```

## Install on iPhone (free, 7-day signing)
- **AltStore / SideStore:** install AltStore (needs a computer once for AltServer,
  or SideStore with a pairing file), then in the app: + → select
  `KingsOfVice-unsigned.ipa` → sign in with a free Apple ID.
  App expires after 7 days; AltStore/SideStore re-signs it when the phone
  is on the same Wi-Fi as AltServer (SideStore can refresh on-device).
  Free Apple ID limit: max 3 sideloaded apps at a time.
- Internet required — the game runs from kingofvice.cfd.

Bundle ID: `cfd.kingofvice.app` · Version 1.0 · iOS 15+
