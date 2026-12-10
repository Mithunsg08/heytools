# Real-device test checklist

Automated tests check logic only. They cannot prove an alarm rings on every phone. Run this on at least one Xiaomi/POCO, one Samsung, one Motorola and Android 13, 14, 15 and 16 where possible. Mark each line Pass / Fail / Not tested. The easiest way is the interactive page at `device-test/` (open it on the phone, ideally inside the app): it records your answers, then copies a report or opens a prefilled GitHub issue. It is generated from this table by `scripts/build-device-test.mjs`, so edit the table here.

| Area | Test |
|---|---|
| Alarm | Rings with app closed; with phone locked; after restart; after changing time zone; one-time date alarm; snooze; stop |
| Notifications | Reminders arrive after app restart; permission denied is handled |
| Music | Keeps playing after app closed; lock-screen controls work |
| Video | Background audio and lock-screen controls work; resume position |
| Recorder | Recording survives backgrounding; file is saved |
| Screen recorder | File saved correctly after stop |
| Anti-Theft | Each configured trigger fires |
| Lock | Password, fingerprint, no-password mode; app restart |
| Backup | Back up, uninstall, reinstall, restore: notes, expenses, habits, recordings come back; try a backup from an older build |
| Updates | Update notification appears; new APK installs over the old one |
| Battery | Battery optimisation/"autostart" settings on Xiaomi/Samsung do not stop alarms |
| Widget | Buttons open the right tool |
| Geo Camera | Photo appears in the app instantly after the shutter; Share opens the Android share sheet with the picture; Delete asks once and Undo works |
| Storage Analyzer | Choose a folder works; All files access (Android Settings) lets it scan the whole phone; duplicate check finishes on a 14 GB+ library without stalling |
| Clipboard | Allow all access captures copies while the tool is open; the notification button "Save what you just copied" works with the app closed and locked; merge joins items with a blank line |
| Alarm tones | A custom tone you add rings with the app closed and after a restart; removing it falls back to Classic |
| Theme and font | Choosing a theme and a font in Settings changes every tool, including one already open; both survive a restart |
| Install | `sha256sum -c HeyTools.apk.sha256` matches the downloaded APK; the update installs over the old build |
| TalkBack | Home, Settings, a calculator, a player and the clipboard merge flow can be used without looking |
