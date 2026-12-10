#!/usr/bin/env node
/* One version number for everything: version.json is the source.
   Generates app/version.js (shown in the app) and checks that nothing else hard-codes the number.
   Usage: node scripts/sync-version.js          write app/version.js
          node scripts/sync-version.js --check  fail if anything is out of sync (runs in CI) */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const { version } = JSON.parse(read('version.json'));
const check = process.argv.includes('--check');
let bad = 0; const fail = (m) => { bad++; console.error('FAIL: ' + m); };
if (!/^\d+\.\d+(\.\d+)?$/.test(version)) fail('version.json: "' + version + '" is not like 1.0 or 1.2.3');
const want = "/* generated from version.json by scripts/sync-version.js, do not edit */\nwindow.HEY_VERSION = '" + version + "';\n";
if (check) { let have = ''; try { have = read('app/version.js'); } catch (e) { /* missing */ } if (have !== want) fail('app/version.js is out of date. Run: node scripts/sync-version.js'); }
else fs.writeFileSync(path.join(root, 'app/version.js'), want);
/* nothing else may carry its own copy of the number */
if (/versionName "1\.0"|test "\$ACTUAL_NAME" = "1\.0"|HeyTools 1\.0 ·/.test(read('native/scripts/patch-android.js') + read('.github/workflows/android.yml'))) fail('a build file still hard-codes the version; read it from version.json');
if (!/^## Unreleased/m.test(read('CHANGELOG.md'))) fail('CHANGELOG.md needs a "## Unreleased" section (the release notes are cut from it)');
if (!/app\/version\.js|\.\/app\/version\.js/.test(read('heytools-sw.js'))) fail('app/version.js is not in the service worker precache');
console.log(bad ? bad + ' version problem(s)' : 'PASS: version ' + version + ' is consistent (version.json, app/version.js, build, changelog)');
process.exit(bad ? 1 : 0);
