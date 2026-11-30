# Storage classification

> **This is a source review, not a certification.** It describes what the HeyTools source code does with stored data, as read by a person and checked by an automated scan (`node scripts/audit-storage.js`). It is not a penetration test, an independent audit, or a guarantee. A compromised or rooted device, or malicious code running inside the app while it is unlocked, can still expose data. Android's app sandbox and device encryption protect app-private files at rest in addition to anything described here.

Everything stays on the device. No key below is sent to a server. The machine-readable version of this table is [`storage-policy.json`](storage-policy.json); CI fails if the source uses a storage key that is not listed there, or if a highly sensitive or personal entry is unencrypted without a written exception.

## The five classes

| Class | What it is | Protection |
|---|---|---|
| **Highly sensitive** | Free-text and private content: notes, clipboard, expenses, habits, drafts, scan and download history, recordings, photos, encryption key material, access tokens. | Encrypted with HeySecure (`hs1`, AES-256-GCM, data key wrapped by the person's password via PBKDF2 600,000 rounds, or by the Android Keystore in no-password mode) **inside the Android app**. On the public website the same tools deliberately fall back to plain, local-only browser storage. Fails closed in the app: there is no plaintext fallback. |
| **Personal** | Personal but lower-risk or functional data: logs of water, focus, breathing, counters, timers, wheel, split bills, alarms, listening and watch history, library files, diagnostic logs. | Tool records that are free-form or financial/health-like use HeySecure in the app. Alarm times, music and video library files and history, and diagnostic logs are **intentionally not encrypted** (alarms must ring at boot before unlock; media files must stream and be large). Each has a written exception. |
| **Application preferences** | Themes, layouts, settings, flags, reminders on/off and times, game saves. | **Not encrypted.** No personal content; some keys must be readable at startup. |
| **Temporary** | One-shot hand-offs (notification tap, screen-recording request), probes, session-only values. | **Not encrypted; short lived.** Removed after use or cleared when the session ends (sessionStorage). |
| **Public** | Cached open-source app shell and tool pages. | **Not encrypted;** contains no user data. |

"Delete all data" in the app locks HeySecure and clears localStorage, sessionStorage and the HeySecure key store.

## Every key and store

`App only` means: encrypted with hs1 inside the Android app; on the public website the value is stored as plain, local-only browser storage (see Findings).

| Key / store | Class | Encrypted? | Tool | Why / exception |
|---|---|---|---|---|
| `notes-and-todo:v1` | Highly sensitive | App only (hs1 in app, plain on website) | notes-to-do-list | Notes and to-dos: free-text private content. Exception: On the public website (not the installed app) HeySecure intentionally keeps this record as plain local-only browser storage; encryption with a data password applies inside the Android app only. |
| `heytools.clipboard.v1` | Highly sensitive | App only (hs1 in app, plain on website) | clipboard-manager | Clipboard history can hold passwords, OTPs and card numbers (masked in the UI). Exception: On the public website (not the installed app) HeySecure intentionally keeps this record as plain local-only browser storage; encryption with a data password applies inside the Android app only. |
| `heytools.expenses.v1` | Highly sensitive | App only (hs1 in app, plain on website) | expense-tracker | Personal spending records. Exception: On the public website (not the installed app) HeySecure intentionally keeps this record as plain local-only browser storage; encryption with a data password applies inside the Android app only. |
| `heytools.habits.v1` | Highly sensitive | App only (hs1 in app, plain on website) | habit-tracker | Habit and routine history. Exception: On the public website (not the installed app) HeySecure intentionally keeps this record as plain local-only browser storage; encryption with a data password applies inside the Android app only. |
| `wc-text` | Highly sensitive | App only (hs1 in app, plain on website) | word-counter | Draft text the person typed. Exception: On the public website (not the installed app) HeySecure intentionally keeps this record as plain local-only browser storage; encryption with a data password applies inside the Android app only. |
| `heytools.markdown.v1` | Highly sensitive | App only (hs1 in app, plain on website) | markdown-editor | Documents the person wrote. Exception: On the public website (not the installed app) HeySecure intentionally keeps this record as plain local-only browser storage; encryption with a data password applies inside the Android app only. |
| `md-history` | Highly sensitive | App only (hs1 in app, plain on website) | media-downloads | Links the person downloaded from; in the website it is deleted rather than stored. Exception: On the public website (not the installed app) HeySecure intentionally keeps this record as plain local-only browser storage; encryption with a data password applies inside the Android app only. |
| `heytools.qr.history.v1` | Highly sensitive | App only (hs1 in app, plain on website) | qr-scanner | Scanned QR contents (can include URLs, Wi-Fi passwords, tokens). Exception: On the public website (not the installed app) HeySecure intentionally keeps this record as plain local-only browser storage; encryption with a data password applies inside the Android app only. |
| `hb:*` | Highly sensitive | App only (hs1 in app, plain on website) | recorder | Recording metadata and audio/video blobs sealed with heysecure before IndexedDB. Exception: On the public website (not the installed app) HeySecure intentionally keeps this record as plain local-only browser storage; encryption with a data password applies inside the Android app only. |
| `gc:*` | Highly sensitive | App only (hs1 in app, plain on website) | geo-camera | Geo Camera photo metadata and blobs sealed with heysecure before IndexedDB. Exception: On the public website (not the installed app) HeySecure intentionally keeps this record as plain local-only browser storage; encryption with a data password applies inside the Android app only. |
| `idb:hushbloom` | Highly sensitive | App only (hs1 in app, plain on website) | recorder | IndexedDB of recordings; records are sealed (hb:*) in the app, plain Blobs on the website. Exception: On the public website (not the installed app) HeySecure intentionally keeps this record as plain local-only browser storage; encryption with a data password applies inside the Android app only. |
| `idb:geocam` | Highly sensitive | App only (hs1 in app, plain on website) | geo-camera | IndexedDB of geotagged photos; records are sealed (gc:*) in the app, plain on the website. Exception: On the public website (not the installed app) HeySecure intentionally keeps this record as plain local-only browser storage; encryption with a data password applies inside the Android app only. |
| `hs1:*` | Highly sensitive | Yes (hs1) | heysecure | The HeySecure ciphertext envelopes themselves (AES-256-GCM). |
| `hs2meta` | Highly sensitive | Yes (hs1) | heysecure | Password-wrapped data key metadata (salt, wrapped key); useless without the password. |
| `hs2quick` | Highly sensitive | Yes (hs1) | heysecure | Quick-unlock wrapped key material; protected by Keystore/biometric or WebCrypto non-extractable key. |
| `hs2dev` | Highly sensitive | Yes (hs1) | heysecure | Device-mode wrapped key; protected by Keystore or WebCrypto non-extractable key. |
| `idb:heysecure` | Highly sensitive | Yes (hs1) | heysecure | Non-extractable WebCrypto CryptoKey store (browser fallback backend). |
| `mp_sp` | Highly sensitive | No | music-player | Spotify OAuth access/refresh token. Exception: Held in sessionStorage only, so it is cleared when the tab or app session ends; never in localStorage, never backed up. It is a revocable, scope-limited token, not encrypted with hs1. |
| `heytools.water.v1` | Personal | App only (hs1 in app, plain on website) | water-tracker | Water intake log (health/finance/life data). Exception: On the public website (not the installed app) HeySecure intentionally keeps this record as plain local-only browser storage; encryption with a data password applies inside the Android app only. |
| `heytools.focus.v1` | Personal | App only (hs1 in app, plain on website) | focus-timer | Focus session log (health/finance/life data). Exception: On the public website (not the installed app) HeySecure intentionally keeps this record as plain local-only browser storage; encryption with a data password applies inside the Android app only. |
| `heytools.breath.v1` | Personal | App only (hs1 in app, plain on website) | breathing | Breathing session log (health/finance/life data). Exception: On the public website (not the installed app) HeySecure intentionally keeps this record as plain local-only browser storage; encryption with a data password applies inside the Android app only. |
| `heytools.tally.v1` | Personal | App only (hs1 in app, plain on website) | tally-counter | Counter names and counts (health/finance/life data). Exception: On the public website (not the installed app) HeySecure intentionally keeps this record as plain local-only browser storage; encryption with a data password applies inside the Android app only. |
| `heytools.timers.v1` | Personal | App only (hs1 in app, plain on website) | countdown-timers | Named countdown timers (health/finance/life data). Exception: On the public website (not the installed app) HeySecure intentionally keeps this record as plain local-only browser storage; encryption with a data password applies inside the Android app only. |
| `heytools.wheel.v1` | Personal | App only (hs1 in app, plain on website) | spin-wheel | Wheel options and history (health/finance/life data). Exception: On the public website (not the installed app) HeySecure intentionally keeps this record as plain local-only browser storage; encryption with a data password applies inside the Android app only. |
| `heytools.split.v1` | Personal | App only (hs1 in app, plain on website) | split-bills | Names and amounts owed (health/finance/life data). Exception: On the public website (not the installed app) HeySecure intentionally keeps this record as plain local-only browser storage; encryption with a data password applies inside the Android app only. |
| `heytools.typing.v1` | Personal | No | typing-test | Typing speed history; low sensitivity. Exception: Typing speed scores only, no text is stored; intentionally plain so the test works without unlocking. |
| `heytools.alarms.v1` | Personal | No | alarm-clock | Alarm times and labels (web/WebView copy). Exception: Intentionally unencrypted: alarms must be readable immediately and by the native scheduler; they contain times and labels only. |
| `sharedprefs:heytools_native_alarms` | Personal | No | native | Native alarm schedule in device-protected storage. Exception: Intentionally unencrypted: it must be readable before first unlock after reboot (direct boot) so alarms still ring; times and labels only. |
| `alarms` | Personal | No | native | JSON array key inside heytools_native_alarms. Exception: Same as heytools_native_alarms: direct-boot alarm schedule, intentionally unencrypted. |
| `sharedprefs:heytools_alarm_log` | Personal | No | native | Alarm event diagnostic log. Exception: Diagnostic log of alarm fire times; no content, intentionally unencrypted so it works at boot. |
| `sharedprefs:heytools_play_log` | Personal | No | native | Playback diagnostic log (track titles may appear). Exception: Diagnostic log; intentionally unencrypted, can be cleared from the app. |
| `heytools.playlog` | Personal | No | app | Mirror of the native playback diagnostic log. Exception: Diagnostic log; intentionally unencrypted, cleared by the user or Delete all data. |
| `sharedprefs:heytools_guard` | Personal | No | charge-guard | Charge Guard settings and event log. Exception: Settings and an alarm event log; intentionally unencrypted so the foreground service can read it. |
| `mp_hist` | Personal | No | music-player | Listening history. Exception: Intentionally unencrypted: music library data; user can clear history in the tool. |
| `mp_q` | Personal | No | music-player | Saved play queue (titles, sources). Exception: Intentionally unencrypted: music library data needed to restore the queue. |
| `mp_i` | Personal | No | music-player | Index in the saved queue. Exception: Intentionally unencrypted: position pointer only. |
| `mp_position` | Personal | No | music-player | Playback position. Exception: Intentionally unencrypted: resume position only. |
| `idb:music-player` | Personal | No | music-player | Imported audio files. Exception: Intentionally unencrypted: media library files; encrypting them would break streaming playback and large-file performance. |
| `vp4h` | Personal | No | video-player | Watch history. Exception: Intentionally unencrypted: video library data; user can clear history in the tool. |
| `vp4p` | Personal | No | video-player | Played-file markers. Exception: Intentionally unencrypted: video library data. |
| `vp4t*` | Personal | No | video-player | Per-video resume positions. Exception: Intentionally unencrypted: video library data, a number per file hash. |
| `vp5c*` | Personal | No | video-player | Cached channel/stream lists. Exception: Intentionally unencrypted: video library data (channels the person added). |
| `vp5tv` | Personal | No | video-player | Live TV favourites and recent channels. Exception: Intentionally unencrypted: video library data. |
| `idb:vp3` | Personal | No | video-player | Video library, saved copies, channels, captions. Exception: Intentionally unencrypted: media library files; encrypting would break playback and large-file performance. |
| `heytools.recent.v1` | Personal | No | app | Recently opened tools list. Exception: Which tools were opened recently; low sensitivity, intentionally plain for fast startup. |
| `heytools.last.v1` | Personal | No | app | Last opened tool. Exception: Low sensitivity, intentionally plain for fast startup. |
| `heytools.iid` | Personal | No | heytrack | Random install id for optional anonymous download counting. Exception: Random id with no personal data; only used when the person opts in to counting. |
| `is_hist` | Personal | No | internet-speed | Past speed-test results. Exception: Speed numbers only; intentionally plain. |
| `heytools.prefs.v2` | Application preferences | No | app | App theme/layout preferences (read before startup by theme-init.js); no personal content, intentionally unencrypted. |
| `heytools.layout.v1` | Application preferences | No | app | Home screen tool order, hidden and pinned tools; no personal content, intentionally unencrypted. |
| `heytools.onboarded.v1` | Application preferences | No | app | Onboarding finished flag; no personal content, intentionally unencrypted. |
| `heytools.notif.asked` | Application preferences | No | app | Notification prompt shown flag; no personal content, intentionally unencrypted. |
| `heytools.notif.prefs.v1` | Application preferences | No | heynotify | Reminder notification preferences; no personal content, intentionally unencrypted. |
| `heytools.update.seen` | Application preferences | No | app | Last update version the person saw; no personal content, intentionally unencrypted. |
| `heytools.update.checked` | Application preferences | No | app | Last update check time; no personal content, intentionally unencrypted. |
| `heytools.perm.*` | Application preferences | No | app | Per-tool permission explainer shown flags; no personal content, intentionally unencrypted. |
| `heytools.applock` | Application preferences | No | app | App lock on/off flag (the lock itself is Android biometric); no personal content, intentionally unencrypted. |
| `heytools.track.consent` | Application preferences | No | privacy-dashboard | Download counting consent flag; no personal content, intentionally unencrypted. |
| `heytools.install.dismissed` | Application preferences | No | install-prompt | Install banner dismissed flag; no personal content, intentionally unencrypted. |
| `heytools.expense.remind` | Application preferences | No | expense-tracker | Expense reminder on/off and time; no personal content, intentionally unencrypted. |
| `heytools.habits.remind` | Application preferences | No | habit-tracker | Habit reminder on/off and time; no personal content, intentionally unencrypted. |
| `calc-theme` | Application preferences | No | calculator | Theme; no personal content, intentionally unencrypted. |
| `calc-cur` | Application preferences | No | calculator | Selected currency; no personal content, intentionally unencrypted. |
| `emu-theme` | Application preferences | No | emulsion | Theme; no personal content, intentionally unencrypted. |
| `md-theme` | Application preferences | No | media-downloads | Theme; no personal content, intentionally unencrypted. |
| `wc-theme` | Application preferences | No | word-counter | Theme; no personal content, intentionally unencrypted. |
| `rc-theme` | Application preferences | No | recorder | Theme; no personal content, intentionally unencrypted. |
| `rc-set` | Application preferences | No | recorder | Recorder quality and audio settings; no personal content, intentionally unencrypted. |
| `geocam` | Application preferences | No | geo-camera | Camera overlay and format settings; no personal content, intentionally unencrypted. |
| `CYBER_RUSH_DATA_V*` | Application preferences | No | cyber-rush | Game save: score, upgrades, settings; no personal content, intentionally unencrypted. |
| `is_theme` | Application preferences | No | internet-speed | Theme; no personal content, intentionally unencrypted. |
| `is_unit` | Application preferences | No | internet-speed | Unit setting; no personal content, intentionally unencrypted. |
| `is_dur` | Application preferences | No | internet-speed | Test duration setting; no personal content, intentionally unencrypted. |
| `is_streams` | Application preferences | No | internet-speed | Parallel stream setting; no personal content, intentionally unencrypted. |
| `mp_vol` | Application preferences | No | music-player | Volume; no personal content, intentionally unencrypted. |
| `mp_lo` | Application preferences | No | music-player | EQ low; no personal content, intentionally unencrypted. |
| `mp_hi` | Application preferences | No | music-player | EQ high; no personal content, intentionally unencrypted. |
| `mp_auto` | Application preferences | No | music-player | Autoplay setting; no personal content, intentionally unencrypted. |
| `mp_sort` | Application preferences | No | music-player | Sort order; no personal content, intentionally unencrypted. |
| `mp_viz` | Application preferences | No | music-player | Visualizer choice; no personal content, intentionally unencrypted. |
| `mp_reg` | Application preferences | No | music-player | Region setting; no personal content, intentionally unencrypted. |
| `mp_src` | Application preferences | No | music-player | Last source tab; no personal content, intentionally unencrypted. |
| `mp_genre` | Application preferences | No | music-player | Genre filter; no personal content, intentionally unencrypted. |
| `mp_theme` | Application preferences | No | music-player | Theme; no personal content, intentionally unencrypted. |
| `mp_buddy` | Application preferences | No | music-player | Mascot setting; no personal content, intentionally unencrypted. |
| `mp_lite` | Application preferences | No | music-player | Lite mode setting; no personal content, intentionally unencrypted. |
| `mp_stars` | Application preferences | No | music-player | Effect toggle; no personal content, intentionally unencrypted. |
| `mp_notes` | Application preferences | No | music-player | Effect toggle (animated notes, not user notes); no personal content, intentionally unencrypted. |
| `mp_rings` | Application preferences | No | music-player | Effect toggle; no personal content, intentionally unencrypted. |
| `mp_sp_cid` | Application preferences | No | music-player | Spotify public client id the person entered (not a secret); no personal content, intentionally unencrypted. |
| `vp4` | Application preferences | No | video-player | Player settings; no personal content, intentionally unencrypted. |
| `vp5` | Application preferences | No | video-player | Player settings v5; no personal content, intentionally unencrypted. |
| `theme` | Application preferences | No | world-clock | Theme (world-clock); no personal content, intentionally unencrypted. |
| `h12` | Application preferences | No | world-clock | 12/24 hour; no personal content, intentionally unencrypted. |
| `secs` | Application preferences | No | world-clock | Show seconds; no personal content, intentionally unencrypted. |
| `main` | Application preferences | No | world-clock | Main city; no personal content, intentionally unencrypted. |
| `mine` | Application preferences | No | world-clock | Chosen city list; no personal content, intentionally unencrypted. |
| `sw` | Application preferences | No | world-clock | Stopwatch state; no personal content, intentionally unencrypted. |
| `sharedprefs:heytools_prefs` | Application preferences | No | native | Auto-update switch; no personal content, intentionally unencrypted. |
| `sharedprefs:heytools_update` | Application preferences | No | native | Update notified version; no personal content, intentionally unencrypted. |
| `heytools.pending.notification` | Temporary | No | app | One-shot hand-off of a tapped notification to a tool; removed when read. |
| `heytools.screen.pending` | Temporary | No | recorder | One-shot hand-off of a screen-recording request; removed when read. |
| `heytools.media.active` | Temporary | No | app | Marks that media is currently playing/recording; short lived. |
| `__probe` | Temporary | No | notes-to-do-list | Storage availability probe; removed immediately. |
| `hey.open` | Temporary | No | app | sessionStorage: once-per-session open event guard; cleared when the session ends. |
| `mp_ver` | Temporary | No | music-player | sessionStorage: Spotify PKCE code verifier; cleared when the session ends and after login. |
| `cache:heytools-app-v*` | Public | No | service-worker | Cache Storage of the public app shell and tool pages (open-source files only, no user data). |
| `cache:vp-v*` | Public | No | video-player | Cache Storage of the public Video Player shell (open-source files only). |

## Findings

- **Website vs app.** For every `App only` entry, the public website stores data in plain `localStorage`/IndexedDB on that browser. This includes notes, expenses, habits, clipboard, QR scan history, drafts, recordings and Geo Camera photos. This is by design in the source (`HeySecure.inApp()` checks), but it means website users get no at-rest encryption from HeyTools.
- **Intentionally unencrypted:** music and video library files and history, alarm times (web copy and native device-protected storage), diagnostic logs, and all general preferences.
- **Session token:** the Spotify token (`mp_sp`) is not hs1-encrypted; it lives only in sessionStorage and is cleared when the session ends.
- Unlock-state and key wrappers (`hs2meta`, `hs2quick`, `hs2dev`) are encrypted/wrapped by design and are not readable without the password or the device key.

## How the audit works

`node scripts/audit-storage.js` (plain Node, no dependencies, run in the Security workflow) scans tool HTML/JS, `app/`, `heysecure.js`, the service workers and the native Java for `localStorage`/`sessionStorage` key literals, HeySecure keys, key constants, IndexedDB names, Cache names and SharedPreferences names. It fails when a key is not covered by a pattern in `storage-policy.json` (a bare `*` pattern is rejected), or when a `highly-sensitive` or `personal` entry is not `encrypted: true` and lacks an `exception`. Keys built entirely at runtime cannot be found by a text scan, so a new tool that builds key names dynamically needs a reviewer.
