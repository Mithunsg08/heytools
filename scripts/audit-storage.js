#!/usr/bin/env node
/* Storage audit: every browser/native storage key or store the source uses must be classified in storage-policy.json.
   Plain node, no dependencies. This is a source scan, not a certification (see STORAGE_CLASSIFICATION.md).
   Fails (exit 1) when:
     1. a key/store found in source is not covered by any policy pattern, or
     2. a highly-sensitive or personal entry is not fully encrypted and has no documented "exception".
   Patterns use "*" only as a suffix/infix wildcard inside a name; a bare "*" pattern is rejected. */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const CLASSES = ['highly-sensitive', 'personal', 'preferences', 'temporary', 'public'];
const STRICT = ['highly-sensitive', 'personal'];
const SKIP_DIRS = new Set(['node_modules', '.git', 'vendor', 'fonts', 'licenses', 'scripts', 'build', 'android', 'tests', 'screenshots', 'og']);

const problems = [];
function fail(msg) { problems.push(msg); }

/* ---- load and validate policy ---- */
let policy;
try { policy = JSON.parse(fs.readFileSync(path.join(ROOT, 'storage-policy.json'), 'utf8')); }
catch (e) { console.error('Cannot read storage-policy.json: ' + e.message); process.exit(1); }
if (!policy || !Array.isArray(policy.keys)) { console.error('storage-policy.json must contain a "keys" array.'); process.exit(1); }

function globToRe(p) { return new RegExp('^' + p.split('*').map(s => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$'); }
policy.keys.forEach((e, i) => {
  const id = 'policy entry #' + (i + 1) + ' (' + e.pattern + ')';
  if (typeof e.pattern !== 'string' || !e.pattern.replace(/\*/g, '').trim()) { fail(id + ': pattern must contain literal text; a bare wildcard is not allowed'); return; }
  if (e.pattern.indexOf('*') >= 0 && e.pattern.replace(/\*/g, '').length < 3) fail(id + ': wildcard pattern is too broad');
  if (CLASSES.indexOf(e.class) < 0) fail(id + ': unknown class "' + e.class + '"');
  if (!(e.encrypted === true || e.encrypted === false || e.encrypted === 'app-only')) fail(id + ': "encrypted" must be true, false or "app-only"');
  if (!e.tool) fail(id + ': missing "tool"');
  if (STRICT.indexOf(e.class) >= 0 && e.encrypted !== true && !(typeof e.exception === 'string' && e.exception.trim().length >= 20))
    fail(id + ': class ' + e.class + ' is not fully encrypted and has no documented "exception"');
  e._re = globToRe(e.pattern);
});

policy.keys = policy.keys.filter(e => e._re);

/* ---- collect source files ---- */
function walk(dir, out) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.isDirectory()) { if (!SKIP_DIRS.has(ent.name)) walk(path.join(dir, ent.name), out); }
    else if (/\.(html|js|mjs|java)$/.test(ent.name)) out.push(path.join(dir, ent.name));
  }
  return out;
}
const files = walk(ROOT, []).filter(f => !/\.min\.js$/.test(f));

/* ---- extract keys ---- */
const found = new Map(); // key -> {prefix:boolean, where:Set}
function add(key, prefix, file, line) {
  if (!key || key.length > 120 || /\s/.test(key)) return;
  const id = (prefix ? key + '…' : key);
  if (!found.has(id)) found.set(id, { key, prefix, where: new Set() });
  found.get(id).where.add(path.relative(ROOT, file) + ':' + line);
}
const Q = `(?:'([^'\\n]+)'|"([^"\\n]+)")`;
const RULES = [
  // direct web storage and wrappers, first string literal argument
  { re: new RegExp(`\\b(?:localStorage|sessionStorage)\\.(?:getItem|setItem|removeItem)\\(\\s*${Q}(\\s*\\+)?`, 'g') },
  { re: new RegExp(`\\b(?:ls|st|store|secureSession)\\.(?:get|set|del)\\(\\s*${Q}(\\s*\\+)?`, 'g'), only: /(music-player|video-player|world-clock|internet-speed)/ },
  { re: new RegExp(`\\b(?:lsGet|lsSet)\\(\\s*${Q}`, 'g'), only: /internet-speed/, prefixWith: 'is_' },
  { re: new RegExp(`\\bHeySecure\\.(?:getJSON|setJSON|remove|sealJSON|openJSON|sealBlob|openBlob)\\(\\s*${Q}(\\s*\\+)?`, 'g') },
  { re: new RegExp(`(?<![.\\w])(?:get|put)\\(\\s*${Q}`, 'g'), only: /app[\\/]app\.js$/ },
  // key constants
  { re: new RegExp(`\\b(?:KEY|K|HK|RK|ERK|SK|PKEY|LASTKEY|PREF_KEY)\\s*=\\s*${Q}(\\s*[,;)]|\\s*$)`, 'gm') },
  { re: new RegExp(`\\bk\\s*=\\s*'(heytools\\.[a-z0-9_.]+)'`, 'g') },
  // any literal in the heytools.* key namespace
  { re: /['"](heytools\.[a-z][a-z0-9_]*(?:\.[a-z0-9_]+)+)['"]/g, filter: k => !/\.(js|html|json|png|css|svg|com|io|org)$/.test(k) },
  // sealed record names
  { re: /seal(?:JSON|Blob)\(\s*'((?:gc|hb):)'/g, prefix: true },
  // IndexedDB and Cache Storage names
  { re: new RegExp(`indexedDB\\.open\\(\\s*${Q}`, 'g'), tag: 'idb:' },
  { re: new RegExp(`\\b(?:VERSION|CACHE)\\s*=\\s*${Q}`, 'g'), only: /sw\.js$/, tag: 'cache:' },
  // Android SharedPreferences names
  { re: /getSharedPreferences\(\s*"([^"]+)"/g, only: /\.java$/, tag: 'sharedprefs:' },
  { re: /\bPREFS\s*=\s*"([^"]+)"/g, only: /\.java$/, tag: 'sharedprefs:' },
];

for (const f of files) {
  const rel = path.relative(ROOT, f);
  let src;
  try { src = fs.readFileSync(f, 'utf8'); } catch (e) { continue; }
  for (const r of RULES) {
    if (r.only && !r.only.test(rel)) continue;
    r.re.lastIndex = 0;
    let m;
    while ((m = r.re.exec(src))) {
      const lit = m[1] || m[2];
      if (!lit) continue;
      let key = lit, pre = !!r.prefix;
      if (m[3] && /\+/.test(m[3])) pre = true;
      if (r.prefixWith) { key = r.prefixWith + lit; }
      if (r.filter && !r.filter(key)) continue;
      if (r.tag) key = r.tag + key;
      if (/^(true|false|null|undefined)$/.test(lit)) continue;
      const line = src.slice(0, m.index).split('\n').length;
      add(key, pre, f, line);
    }
  }
}

/* ---- match against policy ---- */
function covered(entry) {
  if (!entry.prefix) return policy.keys.some(p => p._re.test(entry.key));
  /* a dynamic key built from a literal prefix is covered when a policy pattern matches the prefix plus any suffix, or when every
     entry for that prefix is spelled out individually (a pattern that starts with the prefix exists) */
  return policy.keys.some(p => p._re.test(entry.key + 'x') || p.pattern.indexOf(entry.key) === 0 || p.pattern.indexOf(entry.key.replace(/^(idb|cache|sharedprefs):/, '$1:')) === 0);
}
let n = 0;
for (const entry of found.values()) {
  n++;
  if (!covered(entry)) fail('Unclassified storage key "' + entry.key + (entry.prefix ? '*' : '') + '" used in ' + Array.from(entry.where).slice(0, 3).join(', ') + ' (add it to storage-policy.json)');
}
/* A policy entry that matches nothing in source is reported as a warning only: some stores are written by libraries or older versions. */
const warnings = [];
for (const p of policy.keys) {
  if (p.manual) continue;
  const hit = Array.from(found.values()).some(e => p._re.test(e.prefix ? e.key + 'x' : e.key));
  if (!hit) warnings.push('policy pattern "' + p.pattern + '" matches no key found in source (stale, or set "manual": true)');
}

console.log('Storage audit: ' + n + ' keys/stores found in ' + files.length + ' source files, ' + policy.keys.length + ' policy patterns.');
warnings.forEach(w => console.log('warning: ' + w));
if (problems.length) {
  problems.forEach(p => console.error('FAIL: ' + p));
  console.error('Storage audit failed with ' + problems.length + ' problem(s).');
  process.exit(1);
}
console.log('Storage audit passed. (Source scan only; not a security certification.)');
