# Working on HeyTools

All rights are reserved (see LICENSE), so please ask before sending code. Reports are always welcome.

## The one command
```
npm run check            # fast checks, a few seconds, no browser needed
npm run check:browser    # adds the Playwright tests (needs: npm i --no-save playwright axe-core && npx playwright install chromium)
```
The same list runs in CI (`.github/workflows/quality.yml`). A change is ready when it is green.

## What the checks protect
- **Registry and bundle** (`validate-repo.js`): every tool is registered, precached, and shipped in the APK.
- **Syntax** (`check-js-syntax.mjs`): every `.js` file and inline `<script>` parses.
- **Storage** (`audit-storage.js`, `storage-policy.json`): every storage key is classified; add new keys there.
- **Security** (`security-check.js`): CSP, cleartext, backup and consent rules.
- **Browser tests**: every tool opens without errors at phone and desktop width, accessibility, offline, and the feature tests (clipboard, Geo Camera, alarm tones, theme and font).

## Rules of thumb
1. Run `node scripts/build-site.js` after changing `app/tools.js`, `features-data.json`, `features-detail.json` or the FAQ. Do not run `seo-normalize.js` or `add-hey-a11y.mjs` blindly: they rewrite about 40 tool pages.
2. Bump `VERSION` in `heytools-sw.js` when a precached file changes.
3. Never create, export or commit a signing key. See `SIGNING.md`.
4. Native features cannot be proven by these tests: add the case to `DEVICE_TESTING.md` and say plainly in the pull request what was not tested on a phone.
