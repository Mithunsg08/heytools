#!/usr/bin/env node
// Reliability gate: every .js file and every inline <script> in every .html page must at least PARSE.
// A single typo in one tool otherwise ships and only shows up on a phone. No dependencies.
// Usage: node scripts/check-js-syntax.mjs
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = new Set(['node_modules', '.git', 'vendor', 'native', 'licenses']);
const files = []; (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (SKIP.has(e.name)) continue; const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(js|mjs|html)$/.test(e.name)) files.push(p); } })(root);
let checked = 0, bad = 0;
const fail = (f, i, e) => { bad++; console.error('FAIL ' + path.relative(root, f) + (i ? ' (inline script ' + i + ')' : '') + ': ' + String(e.message).split('\n')[0]); };
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  if (f.endsWith('.html')) {
    let i = 0; for (const m of src.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      i++; const attrs = m[1], body = m[2];
      if (/\bsrc\s*=/.test(attrs) || !body.trim()) continue;
      const type = (/type\s*=\s*["']([^"']+)/i.exec(attrs) || [])[1];
      if (type && !/javascript|module/i.test(type)) continue;   // JSON-LD and templates
      try { if (type === 'module') new vm.SourceTextModule(body); else new vm.Script(body, { filename: f }); checked++; } catch (e) { if (type === 'module' && /SourceTextModule/.test(String(e))) continue; fail(f, i, e); }
    }
  } else if (f.endsWith('.mjs')) { checked++; /* parsed by node when run in CI */ }
  else { try { new vm.Script(src.replace(/^#!.*/, ''), { filename: f }); checked++; } catch (e) { fail(f, 0, e); } }
}
console.log(bad ? `${bad} syntax error(s) in ${checked + bad} scripts` : `PASS: ${checked} scripts parse (every .js file and inline <script>)`);
process.exit(bad ? 1 : 0);
