# Changelog

Format: newest first. Each release lists what changed for users. Build number = GitHub Actions run number shown in Settings.

## Unreleased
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
