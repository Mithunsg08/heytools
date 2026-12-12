# Changelog

Format: newest first. Each release lists what changed for users. Build number = GitHub Actions run number shown in Settings.

## Unreleased
- Workflows (HeyFlow): a "Next step ›" button sits next to Download on the result screen of Document Scanner, Image Compress, Image Resizer, Universal Converter, Background Removal, Video Loop, Barcode Generate and Geo Camera (right after a photo and in its viewer), so you can choose the next tool before saving anything. It offers the tools that fit it (Compress, Resize or change format, Convert or make a PDF, Scan as a document, Remove background, Read a QR or barcode, Loop the video). The next tool opens with the file already loaded, so nothing is chosen or uploaded again, and the chain can continue. Works in the app and on the website; hand-offs stay on the device and are deleted once used.
- Document Scanner: keeps the photo exactly as taken by default (Original, whole frame), with brightness and contrast sliders, Reset edits, "Merge all into one image", and PDF pages sized to the photo instead of an A4 page with white bars.
- Downloads: saving a file now shows a notification (Saving, then Saved with a tap-to-open, or Could not save with a Try again button that works even after leaving the tool).
- Back button: Back first closes whatever is open inside a tool (a sheet, preview, dialog or earlier step) and only then leaves the tool.
- Storage Analyzer: every file has a Preview button (also inside the delete confirmation) for images, video and audio, and the Overview explains why the scan total is smaller than Android's own storage screen.
- Storage Analyzer: reopening the tool brings back your last results (including duplicates and your tab), so it no longer asks for a new analysis. Skipped items are listed with the reason.
- Storage Analyzer: each folder now has a 20-second limit and cache folders such as .thumbnails are skipped, so one stuck folder can no longer freeze a whole-phone scan.
- Storage Analyzer: shows elapsed time and the current folder every second, the button now says "Stop and show what was found", leaving the tool stops the scan and clears its notification, and the last finished scan can be reopened.
- Clipboard: the always-visible save button is replaced by one alert with a tone for each new copy while the app is closed. Tapping it saves the text and the alert disappears until the next copy.
- Settings: the section chips (Look, Tools, Lock, Alarms, Backup) stay frozen at the top while the sheet scrolls.
- Spin Wheel redesigned: studded rim, glossy slices, bold display-font labels and a gold hub and pointer.
- Dice Roller: the five colour swatches show their colours again.
- Storage Analyzer: scanning now runs natively in one pass and streams results, so huge folders such as WhatsApp media no longer stall at a file count.
- Clipboard Manager: reads the clipboard through a dedicated Android reader, and auto-capture no longer waits for a tap inside the tool.
- Geo Camera: the shutter uses the live frame instead of a separate still-photo cycle, so capture is near-instant on every phone (was 6-9 s on some Pixels).
- The tip on the home screen has a close button and stays closed once dismissed.
- Roomier app: a new Spacious tile size is the default, and Settings has a Display size (Default, Large, Larger) that enlarges the app and open tools. Compact is still available and no longer overflows on narrow phones.
- App home is more premium: time-of-day greeting, ambient glow, glass header and search, deeper cards and glossy category-coloured tool icons. All 14 themes keep their own colours.
- Reminders: one shared control in Habit Tracker, Water Tracker, Breathing and Notes and To Do. Pick Once, every 5, 10, 20 or 30 min, every hour, every 2 hours, every day, or a custom hours and minutes interval (for example 1 h 03 min). Start from now or at a set time, and set an optional stop time.
- "Ring like an alarm" is a switch in each of those tools and on each task in To Do. It is off by default; when on, the reminder rings like the Alarm Clock with Snooze and Stop. Alarms from different tools no longer replace each other.
- Alarm Clock: "Ring again every" with the same presets and a custom h:mm, starting from now or from the alarm time, with a stop time and repeat days.
- Geo Camera: the shape tag no longer wraps, the mode row scrolls and centres properly on narrow screens, and the coordinates line fits the stamp.
- Settings has a Font picker (10 fonts); font and theme now reach every open tool at once.
- Alignment fixes in shared tool styles (tables, form rows, notice buttons, empty states).
- Website: storage calculator, "why HeyTools", three comparison sheets with sources, and a detailed features page (how to use, good to know, limits, where your data lives). Screenshots retaken inside the app.
- Smarter search (app and website): finds tools by what you mean, not only the exact name — "bg remove", "compres photo", "mp3", "wake up", typos, synonyms and initials. Tested with 130+ queries (`scripts/test-search.js`).
- Fixed: the APK did not bundle hey-skin.css and hey-ui.css (stylesheets at the repo root were skipped), so tools inside the app were unstyled compared with the website. Now bundled, and a validation check guards it.
- Geo Camera rebuilt: viewfinder with icon row, map + address stamp card, zoom chips, Photo/Video/Reports/Share modes, Preview, Locations, Default fields, Templates, baked-in stamps, CSV reports.
- App: one uniform in-app layer (true black/white, Geist, same buttons, tabs, inputs and 16px gutters) applied over every tool including their saved themes; duplicate headers and guide blocks hidden. Video/Music Player: sticky bars solid, rows aligned, library no longer cut off.
- Premium design: Geist font everywhere; website has two themes (black or white, toggle); one uniform tool bar in the app; Video/Music Player alignment and input visibility fixes (keyboard-aware, adjustResize).
- Uniform design: one shared skin (`hey-skin.css`, Inter font, Apple-style palette) across the website, app and all tools; tools open full screen with a floating back/menu; page text hidden unless you choose "About this tool".
- Design pass across tools (hey-ui states, 44px targets, reduced motion). Music Player: playlists, queue, equaliser, sleep timer. Recorder: library, live waveform, trim. Notes: folders, search, recurring tasks. Password Generator: strength meter, clipboard auto-clear. Spin Wheel saved wheels, Calculator history, Geo Camera controls, Background Removal batch and edge refinement.
- Design polish and new features: Notes folders/labels/search/recurring tasks; Alarm Clock, Expense, Habit, Focus polish; Password Generator, Spin Wheel, Calculator, Geo Camera, Background Removal updates (in progress); shared shell styles.
- Fixed "Could not encrypt this record": the Keystore plugin now lets Android choose the nonce (fingerprint unlock and device-key encryption work).
- Restore: device-key and fingerprint entries (hs2*) are never written to or restored from a backup; failure message now includes the cause.
- Reinstall: "Restore from a backup" on the first screen restores data and reuses the backup password.
- Settings: "Turn on encryption" when none is on. Onboarding asks two questions and arranges tools; Anti-Theft Guard no longer pinned; NEW labels and music log removed; default theme follows the system.
- Privacy Dashboard: Allow / Open phone settings buttons. Download page explains the browser "may be harmful" warning.
- "Use no password": warns first, and if the phone Keystore refuses the key it falls back to the app's WebCrypto key instead of stopping with an error.
- Accessibility pass (axe-core): contrast, labels, focus outlines, landmarks; see ACCESSIBILITY.md.
- Design system `hey-ui.css` (shared dialog, empty, error and loading states), used first in Focus Timer and Password Generator.
- First-run welcome moved to `app/onboarding.js`.
- Offline test and benchmark scripts (`test-offline.mjs`, `benchmark.mjs`, BENCHMARKS.md).
- Backups: integrity check, version/manifest, restore preview, merge or replace, rollback if a restore fails, selective backup groups, progress, forgotten-password guidance.
- Video Player: lock-screen controls now hand local files to the native player; Video/Music Player no longer scroll sideways on phones.
- Storage classification and an automated storage audit (`STORAGE_CLASSIFICATION.md`, `storage-policy.json`).
- Tests: every tool is opened at phone and desktop width in CI; backup tests; documentation counts are checked against the tool registry.

## Release checklist
1. `node scripts/validate-repo.js`, `security-check.js`, `audit-storage.js`, `test-heysecure.js`, `test-backup.js`, `test-notifications.js`, `sync-counts.js --check`, `test-all-tools.mjs` all pass.
2. CI build is signed with the stored key (fingerprint check passes).
3. Install the APK over the previous build on a real phone; check data is kept.
4. Run the real-device list in `DEVICE_TESTING.md`.
5. Move "Unreleased" entries under a dated heading and publish.
