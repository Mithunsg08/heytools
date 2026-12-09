# Android signing key

The Android app must always be signed with the **same** key, otherwise phones that already have HeyTools
refuse to update it. The expected certificate fingerprint (SHA-256) is pinned in
`.github/workflows/android.yml`:

```
321beac46b1dbb353c1bd6cae9f6960301dd636d1141eed9a049cbfd6ff6f9e7
```

## Where the key lives

| Place | Status |
|---|---|
| **GitHub Secrets** (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`) | The only home. Encrypted, never shown in logs or to visitors. |
| GitHub Actions cache (`heytools-signing-v1`) | **Removed on 9 December 2026.** The repository's Caches page showed 0 caches after the purge run. The build no longer reads any cache. |

The build verifies the key against the pinned fingerprint and refuses to build if it differs or if the secrets are
missing or invalid. It never falls back to another copy.

One exception, for pull requests only: GitHub gives pull requests (Dependabot, forks) no secrets, so their build makes a **throwaway key** just to prove the app compiles. That APK is never uploaded, never published and is not installable as an update; pushes to `main` can never take this path.

## History (for the record)
The key was first created inside the build and kept in the GitHub Actions cache. In a public repository a cache can be read by
anyone who can open the repo's workflows, so it was moved to Secrets (29 November 2026) and the cache copy was purged
(9 December 2026). A one-time "Signing key migration" workflow did this and has been removed. Workflow artifacts of earlier runs
never contained the key; only the cache did. The key cannot be rotated for already-installed apps without a reinstall, so the
period in which the cache copy was readable cannot be undone; there is no evidence the key was misused.

## What the owner still needs to do
1. **Keep an offline backup** of `heytools.p12` and its password (password manager or encrypted drive, stored separately)
   if you ever find them. GitHub Secrets cannot be read back, so if the secrets are lost and there is no backup, installed
   apps can no longer be updated. *Status (9 Dec 2026): no backup file exists; the owner chose not to export the key, so the
   only copy is in GitHub Secrets.* Protect it instead: two-factor sign-in with saved recovery codes on the owner account,
   do not delete or rename the repo or edit the two secrets, and add a trusted second admin if possible.
2. Check *Settings → Secrets and variables → Actions* now and then: only the two `ANDROID_KEYSTORE_*` secrets should be there.
3. If the key is ever replaced on purpose, tell users to uninstall and reinstall, and update the fingerprint above and in
   `android.yml` in the same change.

## If the key is ever lost
Only needed if the secrets were deleted or the account was lost and there is no backup.
1. Tell users first: use **Encrypted backup** inside HeyTools (Settings) and keep the `.htbackup` file and passphrase.
2. Generate a new key **outside** the repository, store the `.p12` and password in two separate safe places, and put them in
   the `ANDROID_KEYSTORE_BASE64` / `ANDROID_KEYSTORE_PASSWORD` secrets. Never commit, cache or upload it.
3. Update the pinned SHA-256 fingerprint in this file and in `.github/workflows/android.yml` in the same change.
4. Publish the new APK and tell users to **uninstall and reinstall** (Android refuses an update signed with a different key),
   then restore their data from the encrypted backup.
