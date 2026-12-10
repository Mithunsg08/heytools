#!/usr/bin/env node
// Architecture contract: the web layer (app/native.js and the few tools that call plugins directly) and the Android layer
// (native/plugin/*.java) must agree. Fails when
//   - JavaScript calls a method that no @PluginMethod provides (a typo ships and only fails on a phone), or
//   - a plugin is not registered in MainActivity or not copied by patch-android.js.
// Official Capacitor plugins (App, Share, Filesystem, Clipboard, LocalNotifications, Browser) are not in this repo and are skipped.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let bad = 0; const fail = (m) => { bad++; console.error('FAIL: ' + m); };

/* ---- Android side: plugin name -> methods ---- */
const plugins = {}, javaByName = {};
for (const f of fs.readdirSync(path.join(root, 'native/plugin')).filter((x) => x.endsWith('.java'))) {
  const src = read('native/plugin/' + f);
  const m = /@CapacitorPlugin\(\s*name\s*=\s*"([^"]+)"/.exec(src); if (!m) continue;
  const methods = new Set([...src.matchAll(/@PluginMethod(?:\([^)]*\))?\s+public\s+void\s+(\w+)\s*\(/g)].map((x) => x[1]));
  plugins[m[1]] = methods; javaByName[m[1]] = f.replace('.java', '');
}

/* ---- registration and copy checks ---- */
const main = read('native/plugin/MainActivity.java'), patch = read('native/scripts/patch-android.js');
for (const [name, cls] of Object.entries(javaByName)) {
  if (!new RegExp('registerPlugin\\(\\s*' + cls + '\\.class\\s*\\)').test(main)) fail(`${name}: ${cls} is not registered in MainActivity.java`);
  if (!patch.includes("'" + cls + ".java'")) fail(`${name}: ${cls}.java is not copied by native/scripts/patch-android.js`);
}

/* ---- JavaScript side: which variable is which plugin, and what is called on it ---- */
const jsFiles = ['app/native.js', 'app/app.js', 'heynotify.js', 'heysecure.js', 'charge-guard/index.html', 'privacy-dashboard/index.html'];
let calls = 0;
for (const f of jsFiles) {
  const src = read(f), vars = {};
  for (const m of src.matchAll(/(\w+)\s*=\s*C\.registerPlugin\s*\?\s*C\.registerPlugin\('(\w+)'\)/g)) vars[m[1]] = m[2];      // native.js style
  for (const m of src.matchAll(/(?:var|let|const)\s+(\w+)\s*=[^;]*?Plugins\.(\w+)/g)) vars[m[1]] = m[2];                     // var p = c.Plugins.X
  for (const m of src.matchAll(/Plugins\.(\w+)\.(\w+)\s*\(/g)) { if (plugins[m[1]]) { calls++; if (!plugins[m[1]].has(m[2]) && !/^(addListener|removeAllListeners|checkPermissions|requestPermissions|then|catch|finally)$/.test(m[2])) fail(`${f}: Plugins.${m[1]}.${m[2]}() has no @PluginMethod in ${javaByName[m[1]]}.java`); } }
  for (const [v, name] of Object.entries(vars)) {
    if (!plugins[name]) continue;
    for (const m of src.matchAll(new RegExp('\\b' + v + '\\.(\\w+)\\s*\\(', 'g'))) {
      calls++; const meth = m[1];
      if (/^(addListener|removeAllListeners|checkPermissions|requestPermissions|then|catch|finally)$/.test(meth)) continue;
      if (!plugins[name].has(meth)) fail(`${f}: ${v}.${meth}() (${name}) has no @PluginMethod in ${javaByName[name]}.java`);
    }
  }
}
console.log(bad ? bad + ' bridge problem(s)' : `PASS: ${Object.keys(plugins).length} native plugins registered and copied; ${calls} JavaScript calls all have a matching Java method`);
process.exit(bad ? 1 : 0);
