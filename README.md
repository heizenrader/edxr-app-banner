# edxr-app-banner

Platform-aware "get the app" steering for EducationXR web properties — the
Duolingo split: Apple's native Smart App Banner at the top (iOS Safari), a
self-contained custom bottom bar everywhere else (Android, iOS-in-Chrome,
macOS, Windows).

Consumed as a git-pinned dependency by `edxr-marketing` and `edxr-react-admin`:

```json
"edxr-app-banner": "github:heizenrader/edxr-app-banner#<commit-sha>"
```

Update here once; consumers bump their pin deliberately.

## No installed-app check

The banner never asks the browser whether the app is installed. HTC's VIVE
Browser 2.6 has `navigator.getInstalledRelatedApps()` but nothing behind it,
and it closes the tab when a page calls it (2026-12-11); no feature check or
try/catch can catch that. On Android the button is "Open": one link that opens
the app when it is installed and goes to the store listing when it isn't,
decided by Android at tap time (`androidOpenUrl`). Headset browsers get no
banner (`isHeadsetBrowser`): their stores aren't the phone listing.

Design spec: `edxr-workspace/rapid-api/docs/superpowers/specs/2026-08-05-app-banner-wave1-design.md`
