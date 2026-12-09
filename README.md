# HeyTools: free, private tools for your phone and browser

[![Repository quality checks](https://github.com/Mithunsg08/heytools/actions/workflows/quality.yml/badge.svg)](https://github.com/Mithunsg08/heytools/actions/workflows/quality.yml)
[![Android build](https://github.com/Mithunsg08/heytools/actions/workflows/android.yml/badge.svg)](https://github.com/Mithunsg08/heytools/actions/workflows/android.yml)

49 free, private tools in one app. **No accounts, no ads. Your notes, photos and files stay on your device.**

HeyTools is a free Android app, installable web app and website that replaces a pile of single-purpose apps: video and music player, voice, video and screen recorder, alarm clock, notes and to-do list, geo camera, image compressor and PDF maker, calculators, unit converter, clipboard manager, storage analyzer, QR scanner, password generator, trackers and games. Most tools work offline, and none needs a sign-up.

- **Website and installable web app:** https://mithunsg08.github.io/heytools/
- **Android app:** download the latest APK from the [Releases](https://github.com/Mithunsg08/heytools/releases) page (the website has an install guide)
- **iPhone, iPad and computers:** open the web app and use *Add to Home Screen* or your browser's install button
- **Privacy in plain words:** https://mithunsg08.github.io/heytools/privacy/

## What makes it different

- **Private by design.** Data lives in on-device storage. There is no HeyTools server that receives it, no account and no ads. In the Android app, private tool data is encrypted on the device (AES-256-GCM, with a key in the Android Keystore or one derived from your password). The [privacy page](https://mithunsg08.github.io/heytools/privacy/) lists every outside service a tool can contact and every permission the app may ask for.
- **Offline where it says so.** Fonts and libraries ship with the app (`fonts/`, `vendor/`). Tools labelled *Works offline* make no outside requests, and a test (`scripts/validate-repo.js`, `scripts/test-offline.mjs`) enforces it.
- **Media that keeps playing.** Music and video keep playing when you leave the tool or lock the screen, with media controls in the Android notification.
- **Alarms and reminders** with a master switch, quiet hours, a test notification and an *alarm reliability* check (notification permission, exact alarms, battery limits).
- **Recording.** Voice, video and screen recording, saved on your device.
- **Clipboard Manager.** Choose *Allow all access* to keep your last 1000 copies automatically while the tool is open, add copies from a notification button even when the app is closed, merge several copies into one, or choose *Only paste manually*.
- **Storage Analyzer.** Finds big, old and duplicate files. In the Android app you can turn on optional full access in Android settings to scan the whole phone.
- **Long jobs keep going.** Compressing, converting and background removal continue if you switch apps.
- **Search, pinned tools, categories and recent tools** on the home screen.
- **Back up and restore** your data to a file (versioned, validated, no login tokens), and **Delete all my data** in one place.

## Tools

| Tool | Category | Network | What it does |
| --- | --- | --- | --- |
| 🛡️ Anti-Theft Guard (Android app only) | Utilities | Works offline | Locks the screen and sounds a loud alarm if your phone is snatched or unplugged. Android app only. |
| ▶️ [Video Player](https://mithunsg08.github.io/heytools/video-player/) | Media | Partly offline | Plays every video on your phone, live TV and streaming links. |
| 🎵 [Music Player](https://mithunsg08.github.io/heytools/music-player/) | Media | Partly offline | 3D player for all the music on your phone, plus streaming. |
| 🎙️ [Recorder](https://mithunsg08.github.io/heytools/recorder/) | Media | Works offline | Record voice, video or your screen. Saved on your device. |
| 📍 [Geo Camera](https://mithunsg08.github.io/heytools/geo-camera/) | Media | Partly offline | Photos stamped with place, time, weather and a map. |
| 🎞️ [Emulsion](https://mithunsg08.github.io/heytools/emulsion/) | Media | Works offline | Image and video editor with layers and a timeline. |
| 🔁 [Video Loop](https://mithunsg08.github.io/heytools/video-loop/) | Media | Works offline | Turn short clips into seamless long loops. |
| ⬇️ [Media Downloads](https://mithunsg08.github.io/heytools/media-downloads/) | Media | Needs internet | Download public media from a link. |
| 🗜️ [Image Compressor](https://mithunsg08.github.io/heytools/image-compress/) | Image & PDF | Works offline | Shrink images to a size you choose. |
| 📄 [Image to PDF](https://mithunsg08.github.io/heytools/image-to-pdf-converter/) | Image & PDF | Partly offline | Combine images into one PDF. |
| ✂️ [Background Removal](https://mithunsg08.github.io/heytools/background-removal/) | Image & PDF | Works offline | Remove photo backgrounds without uploading. |
| 🏷️ [Barcode & QR Maker](https://mithunsg08.github.io/heytools/barcode-generate/) | Image & PDF | Works offline | Make barcodes and QR codes as PNG or SVG. |
| 💸 [Expense Tracker](https://mithunsg08.github.io/heytools/expense-tracker/) | Daily life | Works offline | Log spending, see it by category, track a monthly budget. |
| ✅ [Habit Tracker](https://mithunsg08.github.io/heytools/habit-tracker/) | Daily life | Works offline | One-tap daily check-ins with streaks. |
| ⏱️ [Focus Timer](https://mithunsg08.github.io/heytools/focus-timer/) | Daily life | Works offline | Pomodoro work and break sessions with a chime. |
| ⏰ [Alarm Clock](https://mithunsg08.github.io/heytools/alarm-clock/) | Daily life | Works offline | 14 alarm tones or your own sound, repeat days and snooze. Rings even when the app is closed. |
| 📝 [Notes & To Do](https://mithunsg08.github.io/heytools/notes-to-do-list/) | Daily life | Works offline | Pinned notes and daily tasks with reminders. |
| 🌐 [World Clock & Stopwatch](https://mithunsg08.github.io/heytools/world-clock/) | Daily life | Works offline | Times in 400+ zones and a lap stopwatch. |
| 🧮 [Calculator Suite](https://mithunsg08.github.io/heytools/calculator/) | Utilities | Works offline | EMI, GST, tip, fuel, BMI, age and more. |
| 📐 [Scientific Calculator](https://mithunsg08.github.io/heytools/scientific-calculator/) | Utilities | Works offline | Trigonometry, logs and complex numbers. |
| ⚖️ [Unit Converter](https://mithunsg08.github.io/heytools/unit-converter/) | Utilities | Works offline | Length, weight, temperature, volume, data and more. |
| 🔠 [Word Counter](https://mithunsg08.github.io/heytools/word-counter/) | Utilities | Works offline | Words, characters, reading time as you type. |
| 🔐 [Password Generator](https://mithunsg08.github.io/heytools/password-generator/) | Utilities | Works offline | Strong passwords, passphrases and PINs. |
| 📷 [QR & Barcode Scanner](https://mithunsg08.github.io/heytools/qr-scanner/) | Utilities | Works offline | Scan codes with your camera. Nothing is uploaded. |
| 📄 [Document Scanner](https://mithunsg08.github.io/heytools/document-scanner/) | Image & PDF | Works offline | Scan pages with your camera, straighten them and save a PDF. |
| 📋 [Clipboard Manager](https://mithunsg08.github.io/heytools/clipboard-manager/) | Utilities | Works offline | A private clipboard history. Keep your last 1000 copies, merge several into one, or paste only what you choose. |
| 🗂️ [Storage Analyzer](https://mithunsg08.github.io/heytools/storage-analyzer/) | Utilities | Works offline | Find big, old and duplicate files in a folder you pick, or scan the whole phone with optional full access. |
| 🔍 [Privacy Dashboard](https://mithunsg08.github.io/heytools/privacy-dashboard/) | Utilities | Works offline | See permissions, where each tool sends data, and what is stored. |
| 🧭 [Compass](https://mithunsg08.github.io/heytools/compass/) | Utilities | Works offline | Heading, cardinal points and bearing to a place. |
| 📏 [Spirit Level](https://mithunsg08.github.io/heytools/spirit-level/) | Utilities | Works offline | Bubble level and angle meter. |
| ⚡ [Internet Speed](https://mithunsg08.github.io/heytools/internet-speed/) | Utilities | Needs internet | Download, upload, ping and jitter. |
| 🌍 [Earth's Zipcode](https://mithunsg08.github.io/heytools/earth-zipcode/) | Utilities | Needs internet | 3D postal and PIN code finder. |
| 🧾 [JSON Formatter](https://mithunsg08.github.io/heytools/json-formatter/) | Developer & Design | Works offline | Format, validate and minify JSON. |
| 🎨 [Color Picker](https://mithunsg08.github.io/heytools/color-picker/) | Developer & Design | Works offline | HEX, RGB, HSL, palettes and contrast. |
| 🔦 [Flashlight](https://mithunsg08.github.io/heytools/flashlight/) | Utilities | Works offline | Camera torch, screen light, SOS and strobe. |
| ⏲️ [Timers](https://mithunsg08.github.io/heytools/countdown-timers/) | Daily life | Works offline | Several countdown timers with alerts. |
| 💧 [Water Tracker](https://mithunsg08.github.io/heytools/water-tracker/) | Daily life | Works offline | Log water, reach your goal, get reminders. |
| 😴 [Sleep Calculator](https://mithunsg08.github.io/heytools/sleep-calculator/) | Daily life | Works offline | Best bedtime and wake-up time by sleep cycles. |
| 🌬️ [Breathe](https://mithunsg08.github.io/heytools/breathing/) | Daily life | Works offline | Guided box, 4-7-8 and calm breathing. |
| 🔢 [Tally Counter](https://mithunsg08.github.io/heytools/tally-counter/) | Daily life | Works offline | Big tap counter with targets like 33, 99, 108. |
| 🧾 [Split Bills](https://mithunsg08.github.io/heytools/split-bills/) | Daily life | Works offline | Share group expenses and see who pays whom. |
| 📅 [Date Calculator](https://mithunsg08.github.io/heytools/date-calculator/) | Utilities | Works offline | Days between dates, add time, exact age. |
| 🔐 [Encode & Hash](https://mithunsg08.github.io/heytools/encoder-hash/) | Developer & Design | Works offline | Base64, URL encoding, SHA hashes, UUIDs. |
| 📝 [Markdown Editor](https://mithunsg08.github.io/heytools/markdown-editor/) | Developer & Design | Works offline | Write Markdown with live preview. |
| 🖼️ [Image Resizer](https://mithunsg08.github.io/heytools/image-resizer/) | Image & PDF | Works offline | Resize, rotate, flip and convert images. |
| 🎡 [Spin Wheel](https://mithunsg08.github.io/heytools/spin-wheel/) | Games | Works offline | A fair wheel to pick a winner. |
| ⌨️ [Typing Test](https://mithunsg08.github.io/heytools/typing-test/) | Games | Works offline | Check your typing speed and accuracy. |
| 🎮 [Cyber Rush](https://mithunsg08.github.io/heytools/cyber-rush/) | Games | Works offline | 3D cyberpunk endless runner. |
| 🎲 [Dice Roller](https://mithunsg08.github.io/heytools/dice-roller/) | Games | Works offline | Realistic 3D dice with five game modes. |
| 🔍 [OpsReveal](https://opsreveal.preventloss.org/) | Business | Needs internet | Retail loss prevention audits. Opens its own site. |

## Honest limits

This list says what is and is not proven, so you do not have to guess.

- **Clipboard Manager cannot run in the background.** Android 10+ and browsers only let a tool read the clipboard while it is open on screen. With *Allow all access* it saves your copies whenever the tool is open or you return to it. If you copy several things elsewhere first, only the latest is picked up.
- **Storage Analyzer full access is optional.** It uses Android's *All files access*, which is off until you switch it on in Android settings. Without it you can still pick files, or pick a folder in a browser that supports it.
- **Real-device testing is limited.** Automated tests cover the web side, and the Android project builds in CI. Alarms after a restart, background playback, screen recording, Anti-Theft Guard, share sheets and the new full-access scan still need confirmation on a range of real phones. If something misbehaves on yours, please [open an issue](https://github.com/Mithunsg08/heytools/issues).
- **Not every stored value is encrypted.** Media libraries, alarm times and some preferences are not. [SECURITY.md](SECURITY.md) lists the exceptions.
- **Accessibility:** the web tools are checked automatically against WCAG 2.2 AA rules on every change (axe-core, keyboard, focus, contrast, large text). That is not a conformance claim and has not been tested with TalkBack or VoiceOver yet. Details and gaps are in [ACCESSIBILITY.md](ACCESSIBILITY.md).
- **Not security-certified.** The safeguards are checked automatically but are not an independent audit.

## Project layout

| Path | What is in it |
| --- | --- |
| `app/` | The app shell: home screen, settings, onboarding, tool registry (`tools.js`), native bridge |
| `<tool>/index.html` | One self-contained page per tool |
| `heytools-sw.js` | Service worker: small shell first, then every tool, font and library in the background |
| `heynotify.js` | Notifications and alarms (Android native plugin, browser fallback) |
| `fonts/`, `vendor/` | Self-hosted fonts and libraries (versions and licences in `vendor/README.md`) |
| `privacy/` | The privacy page |
| `licenses/` | Open-source licenses page (generated by `scripts/build-notices.js`) |
| `native/` | Capacitor Android project scripts and Java plugins |
| `og/` | Share images (made by `scripts/make-og.py`) |
| `THIRD_PARTY_NOTICES.md`, `fonts/LICENSES.md` | License texts for bundled libraries and fonts |
| `scripts/` | Validation, SEO normalizer, notification tests, browser smoke test |

## Working on it

```bash
node scripts/validate-repo.js     # privacy, security, offline and SEO guards + syntax checks
node scripts/test-notifications.js
node scripts/seo-normalize.js     # canonical URLs, share tags, structured data, related links, sitemap
python3 scripts/make-og.py        # share images (needs Pillow)
node scripts/build-notices.js <dir with node_modules>   # license files (see vendor/README.md for the packages)
python3 -m http.server 8000       # then open http://localhost:8000/app/
```

**Add a tool:** create `<id>/index.html`, add a line to `app/tools.js`, add the id to `TOOLS` in `heytools-sw.js`, then run `seo-normalize.js`, `make-og.py` and `validate-repo.js`. Use `../fonts/fonts.css` for fonts and put any library in `vendor/` with an exact version. Never link Google Fonts or a CDN from a tool that is marked *Works offline*.

**Release:** bump `VERSION` in `heytools-sw.js` whenever the app shell or a tool changes. Android builds run from GitHub Actions. Keep the signing key safe (see [SECURITY.md](SECURITY.md)).

## Android app notes

The Android app is a [Capacitor](https://capacitorjs.com) shell built by GitHub Actions (`.github/workflows/android.yml`) and signed with a key kept in repository secrets (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`). Native code lives in `native/plugin/` and is copied in by `native/scripts/patch-android.js`.

| Native piece | What it does |
| --- | --- |
| `PlaybackService` | Foreground media service: notification controls, lock-screen session, wake lock, background audio |
| `HeyAlarmPlugin`, `AlarmScheduler`, `AlarmReceiver`, `AlarmRingingService` | Exact alarms that ring when the app is closed, over the lock screen, with snooze and stop |
| `ScreenRecordPlugin`, `ScreenRecordService` | Screen recording with MediaProjection (microphone optional), saved to Movies/HeyTools |
| `KeepAliveService` | Quiet foreground service while a long job runs |
| `MediaLibraryPlugin` | Paged scan of the phone's videos and music |
| `UpdateWorker` | Optional update check against the latest GitHub release |

Hardening: `allowBackup=false`, no cleartext traffic, private boot receiver, WebView debugging off. Permissions are listed on the privacy page. `USE_EXACT_ALARM` is deliberately not requested (Google Play policy); alarms use the user-granted *Alarms & reminders* permission, which onboarding asks for.

Test on a real phone before releasing: a locked-screen alarm, screen recording, music with the screen off, and a reminder after swiping the app away.

## License

Copyright (c) 2026 Mithunsg08 (HeyTools). **All rights reserved.** You may use the official website and app for personal use and read the source. Copying, forking, hosting, modifying, redistributing, selling or rebranding HeyTools is not allowed without written permission. See [LICENSE](LICENSE).

Open-source libraries and fonts included in or used by HeyTools keep their own licenses: see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), [fonts/LICENSES.md](fonts/LICENSES.md) and the [licenses page](https://mithunsg08.github.io/heytools/licenses/).

> **Background Removal** uses the Apache-2.0 U-2-Net model and the MIT ONNX Runtime Web, both shipped inside the tool, so it needs no commercial licence and works offline.

## Security and privacy

See [SECURITY.md](SECURITY.md) to report a problem and for how the app is hardened.
