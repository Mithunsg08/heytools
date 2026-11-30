#!/usr/bin/env node
'use strict';
/* Keeps tool counts in the root docs in step with app/tools.js.
   Definitions:
     web     = registry entries that are neither external nor appOnly (each has its own <id>/index.html page)
     appOnly = entries flagged appOnly (Android app only)
     app     = web + appOnly   (what the app lists as its own tools)
     entries = every registry row, including external links such as OpsReveal
   Usage: node scripts/sync-counts.js          rewrite stale counts
          node scripts/sync-counts.js --check  exit 1 when any doc is stale (used in CI)
   To cover a new sentence, add a rule below: the regex must capture prefix, number, suffix. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const check = process.argv.includes('--check');

const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'app/tools.js'), 'utf8'), sandbox);
const tools = sandbox.window.HEY_TOOLS;
if (!Array.isArray(tools) || !tools.length) { console.error('FAIL: registry not readable'); process.exit(1); }
const counts = {
  entries: tools.length,
  web: tools.filter(t => !t.external && !t.appOnly).length,
  appOnly: tools.filter(t => t.appOnly).length,
};
counts.app = counts.web + counts.appOnly;

const rules = [
  { file: 'README.md', key: 'app', re: /^(\s*)(\d+)( free, private tools in one app)/m },
  { file: 'ROADMAP.md', key: 'web', re: /(make the )(\d+)( web tools \(plus)/ },
  { file: 'ROADMAP.md', key: 'entries', re: /(Anti-Theft Guard, )(\d+)( entries in the registry)/ },
  { file: 'ROADMAP.md', key: 'web', re: /(open all )(\d+)( tools and fail)/ },
];

const files = {};
let stale = 0;
for (const r of rules) {
  files[r.file] = files[r.file] ?? fs.readFileSync(path.join(root, r.file), 'utf8');
  const m = files[r.file].match(r.re);
  if (!m) { console.error('FAIL: pattern not found in ' + r.file + ': ' + r.re); stale++; continue; }
  const want = String(counts[r.key]);
  if (m[2] !== want) {
    stale++;
    console.log((check ? 'STALE ' : 'FIXED ') + r.file + ': "' + m[2] + '" -> "' + want + '" (' + r.key + ')');
    files[r.file] = files[r.file].replace(r.re, (_, a, _n, c) => a + want + c);
  }
}

/* Warn about other count-like sentences in root docs that no rule covers. */
const covered = new Set(rules.map(r => r.file));
for (const f of fs.readdirSync(root).filter(n => n.endsWith('.md'))) {
  const txt = files[f] ?? fs.readFileSync(path.join(root, f), 'utf8');
  txt.split('\n').forEach((line, i) => {
    const m = line.match(/\b(\d{2})\s+(?:free,?\s+|private\s+|web\s+)*tools\b/i);
    if (m && !Object.values(counts).includes(+m[1])) console.warn('WARN ' + f + ':' + (i + 1) + ' mentions "' + m[0] + '" (no sync rule; matches no known count)');
  });
}

if (!check) for (const f of Object.keys(files)) fs.writeFileSync(path.join(root, f), files[f]);
console.log('Counts: web=' + counts.web + ' appOnly=' + counts.appOnly + ' app=' + counts.app + ' entries=' + counts.entries);
if (check && stale) { console.error('FAIL: ' + stale + ' stale/missing count(s). Run: node scripts/sync-counts.js'); process.exit(1); }
console.log(check ? 'PASS: doc counts match the registry' : 'Docs in sync.');
