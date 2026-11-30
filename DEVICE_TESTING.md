# Real-device test checklist

Automated tests check logic only. They cannot prove an alarm rings on every phone. Run this on at least one Xiaomi/POCO, one Samsung, one Motorola and Android 13, 14, 15 and 16 where possible. Mark each line Pass / Fail / Not tested.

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
