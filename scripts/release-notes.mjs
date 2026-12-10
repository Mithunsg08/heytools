#!/usr/bin/env node
// Prints the release notes for the version in version.json: the "## Unreleased" section of CHANGELOG.md (or the
// "## <version> ..." section if the version was already cut), plus the APK checks a user can make.
// Usage: node scripts/release-notes.mjs > notes.md
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { version } = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8'));
const log = fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8');
const sections = log.split(/^## /m).slice(1).map((s) => ({ head: s.split('\n')[0], body: s.split('\n').slice(1).join('\n').trim() }));
const sec = sections.find((s) => s.head.startsWith(version + ' ')) || sections.find((s) => /^Unreleased/.test(s.head));
if (!sec || !sec.body) { console.error('No notes found for ' + version); process.exit(1); }
console.log(`# HeyTools ${version}\n\n${sec.body}\n\n## Check your download\nThe SHA-256 and signing certificate are in the build notes. For a file check, download HeyTools.apk.sha256 next to the APK and run \`sha256sum -c HeyTools.apk.sha256\`. Android refuses an update signed with a different key.\n`);
