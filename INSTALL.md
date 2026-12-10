# Installing HeyTools on Android

1. Download `HeyTools.apk` from the website or the GitHub release.
2. If the browser says the file "may be harmful": this is Chrome's standard warning for APKs from outside the Play Store that few people have downloaded yet. Tap **Download anyway** (or the three dots, then Keep).
3. Allow installs from your browser when Android asks, then install. If Google Play Protect offers to scan, tap **Scan** or **Install anyway**.

## Why the warning appears (and what is done about it)
- Chrome and Play Protect flag rare, sideloaded APKs by reputation, not because they found something. Reputation builds as more people download the same signed file.
- Every build is signed with the same key, so updates install over the old version and the app's identity stays stable.
- Maintainer steps that reduce flags: scan the release APK on virustotal.com and keep the result linked from the release notes; report a false positive at https://safebrowsing.google.com/safebrowsing/report_error/ and https://support.google.com/googleplay/android-developer/contact/protectappeals; keep the download URL stable; avoid sensitive permissions that are not needed (the only broad one is the optional "all files access" for the Storage Analyzer, which stays off until the person turns it on in Android settings).
- Anti-Theft Guard uses Android's device-admin screen lock. Some security scanners treat that capability cautiously.

## Check that the download is intact
Each release publishes the APK's SHA-256 in the release notes and as a file, `HeyTools.apk.sha256`. On a computer, put both files in one folder and run `sha256sum -c HeyTools.apk.sha256` (on Mac: `shasum -a 256 -c HeyTools.apk.sha256`). It should print `HeyTools.apk: OK`. This detects a damaged or altered download; it does not replace Android's own signature check, which also refuses an update signed with a different key.

This is not a security certification.
