#!/usr/bin/env node
// Offline test for every tool with net:'offline' in app/tools.js.
//  1. STATIC: every local file an offline tool's page references (script/link/img/source/url()) must be covered by the
//     service worker precache lists in heytools-sw.js (TOOLS pages, LIBS, ASSETS, SHELL). The tool must be in TOOLS.
//  2. BROWSER: register the service worker, let it precache, switch the browser context OFFLINE, then open each offline
//     web tool. It must render (real tool page, not the app-shell fallback), with no page errors, no console errors,
//     no failed same-origin requests and no requests to external hosts.
// Usage: NODE_PATH=$(npm root -g):/opt/npm-tools/node_modules node scripts/test-offline.mjs [toolId ...]
// Env: HEYTOOLS_BASE_URL to test an already running server. Exit code 1 on any failure.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { chromium, root, loadRegistry, startServer, externalHost } from './_test-lib.mjs';

const only = process.argv.slice(2);
const offlineTools = loadRegistry().filter(t => t.net === 'offline' && (!only.length || only.includes(t.id)));
const webOffline = offlineTools.filter(t => !t.external && !t.appOnly);

// Console noise that is not an offline bug (headless has no camera/mic/geolocation; autoplay policy).
const IGNORE_CONSOLE = [/favicon/i, /NotAllowedError|Permission denied|NotFoundError|Permission dismissed|Requested device not found/i, /geolocation/i, /AudioContext was not allowed/i];
// Documented exceptions: tool id -> [regex on page errors].
const IGNORE_PAGE_ERROR = {};

const failures = {}; const fail = (id, msg) => (failures[id] = failures[id] || []).push(msg);

// ---------- 1. static precache coverage ----------
const swSrc = fs.readFileSync(path.join(root, 'heytools-sw.js'), 'utf8');
function swList(name) {
  const m = swSrc.match(new RegExp('const ' + name + ' = \\[([\\s\\S]*?)\\];'));
  if (!m) throw new Error('could not find ' + name + ' in heytools-sw.js');
  return vm.runInNewContext('[' + m[1] + ']');
}
const SW_TOOLS = swList('TOOLS'), SHELL = swList('SHELL'), LIBS = swList('LIBS'), ASSETS = swList('ASSETS');
const norm = u => path.posix.normalize(u.replace(/^\.\//, '').replace(/[?#].*$/, ''));
const precached = new Set([...SHELL, ...LIBS, ...ASSETS].map(norm));
const pagePrecached = new Set(SW_TOOLS.map(t => t + '/'));
// fonts.css pulls in font files: those referenced from it must be precached too.
const fontsCss = fs.readFileSync(path.join(root, 'fonts/fonts.css'), 'utf8');

function localRefs(html, pageDir) {
  html = html.replace(/<script\b(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/gi, ''); // inline JS builds URLs at runtime; only static markup/CSS is checked
  const refs = new Set();
  const add = (raw) => {
    if (!raw || /[${}()+]|%23|^\s*$/.test(raw) || /^(data:|blob:|#|mailto:|tel:|javascript:|about:)/i.test(raw)) return;
    if (/^(https?:)?\/\//i.test(raw)) return;                 // external: handled by the browser test
    const clean = raw.replace(/[?#].*$/, '');
    if (!clean) return;
    const abs = clean.startsWith('/') ? clean.slice(1) : path.posix.join(pageDir, clean);
    refs.add(path.posix.normalize(abs));
  };
  for (const m of html.matchAll(/<(?:script|img|source|video|audio|iframe)\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']/gi)) add(m[1]);
  for (const m of html.matchAll(/<link\b[^>]*?\bhref\s*=\s*["']([^"']+)["'][^>]*>/gi)) {
    if (/rel\s*=\s*["'](?:canonical|alternate|manifest|icon|apple-touch-icon|shortcut icon|mask-icon|me|author)/i.test(m[0])) continue; // not needed to render
    add(m[1]);
  }
  for (const m of html.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) add(m[1]);
  return refs;
}
for (const t of offlineTools) {
  if (!SW_TOOLS.includes(t.id)) { fail(t.id, 'STATIC: not in TOOLS list of heytools-sw.js (page is never precached)'); continue; }
  const dir = path.join(root, t.id);
  if (!fs.existsSync(path.join(dir, 'index.html'))) { if (!t.external) fail(t.id, 'STATIC: no index.html'); continue; }
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  for (const ref of localRefs(html, t.id)) {
    if (ref === t.id || ref === t.id + '/index.html' || ref === t.id + '/') continue;
    if (precached.has(ref) || pagePrecached.has(ref + '/')) continue;
    if (!fs.existsSync(path.join(root, ref))) { fail(t.id, 'STATIC: references missing file ' + ref); continue; }
    if (ref.startsWith('fonts/') && ref.endsWith('.woff2') && fontsCss.includes(path.posix.basename(ref))) { fail(t.id, 'STATIC: font not in precache list: ' + ref); continue; }
    fail(t.id, 'STATIC: not in service-worker precache: ' + ref + ' (only cached after a first online visit)');
  }
}

// ---------- 2. browser, offline ----------
const server = await startServer();
const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, permissions: [] });
const warm = await ctx.newPage();
const results = [];
try {
  await warm.goto(server.base + 'app/', { waitUntil: 'load', timeout: 30000 });
  await warm.evaluate(async () => {
    const reg = await navigator.serviceWorker.register('/heytools-sw.js', { scope: '/' }).catch(() => navigator.serviceWorker.getRegistration());
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise(r => { navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }); setTimeout(r, 3000); });
    (reg.active || (await navigator.serviceWorker.ready).active).postMessage('precache-tools');
  });
  // Wait until every offline tool page is in the cache (precache runs 3 jobs at a time in the background).
  const want = [...SW_TOOLS.map(t => t + '/'), ...LIBS.map(norm), ...ASSETS.map(norm)]; // the precache job list, so fonts/libs are in place too
  let missing = want;
  for (let i = 0; i < 120 && missing.length; i++) {
    missing = await warm.evaluate(async want => {
      const keys = await caches.keys(); const have = new Set();
      for (const k of keys) for (const r of await (await caches.open(k)).keys()) have.add(new URL(r.url).pathname);
      return want.filter(w => !have.has('/' + w));
    }, want);
    if (missing.length) await warm.waitForTimeout(500);
  }
  for (const w of missing) fail('(precache)', 'not in the cache after 60s of service worker precache: ' + w);

  await ctx.setOffline(true);
  for (const t of webOffline) {
    const issues = [];
    const page = await ctx.newPage();
    page.on('pageerror', e => { if (!(IGNORE_PAGE_ERROR[t.id] || []).some(r => r.test(e.message))) issues.push('pageerror: ' + e.message.split('\n')[0]); });
    page.on('console', m => {
      if (m.type() !== 'error') return;
      const text = m.text(); if (IGNORE_CONSOLE.some(r => r.test(text))) return;
      issues.push('console.error: ' + text.slice(0, 160) + ((m.location() || {}).url ? ' @' + m.location().url : ''));
    });
    page.on('request', r => { const h = externalHost(r.url()); if (h) issues.push('requested external host ' + h); });
    page.on('requestfailed', r => { if (!externalHost(r.url()) && !/favicon/.test(r.url())) issues.push('failed same-origin request: ' + r.url().replace(server.base, '/') + ' (' + (r.failure() || {}).errorText + ')'); });
    try {
      const res = await page.goto(server.base + t.id + '/', { waitUntil: 'load', timeout: 20000 });
      if (!res || !res.ok()) issues.push('HTTP ' + (res && res.status()));
      await page.waitForTimeout(1200);
      const info = await page.evaluate(() => ({ title: document.title.trim(), h1: document.querySelectorAll('h1').length, text: (document.body.innerText || '').trim().length }));
      // Fallback detection: when the tool page is not cached the service worker answers with ./app/ (the app shell).
      const shellHtml = fs.readFileSync(path.join(root, 'app/index.html'), 'utf8');
      const shellTitle = ((shellHtml.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '').trim();
      if (shellTitle && info.title === shellTitle) issues.push('rendered the app shell instead of the tool (not precached)');
      if (!info.text) issues.push('page rendered no text');
      if (!info.h1) issues.push('no <h1> rendered');
    } catch (e) { issues.push('navigation failed offline: ' + e.message.split('\n')[0]); }
    for (const i of [...new Set(issues)]) fail(t.id, 'OFFLINE: ' + i);
    results.push(t.id + ' ' + (issues.length ? 'FAIL' : 'ok'));
    await page.close();
  }
} catch (e) { fail('(harness)', e.stack || e.message); }
await browser.close(); server.close();

console.log('Offline tools: ' + offlineTools.length + ' (' + webOffline.length + ' browser-tested, ' + (offlineTools.length - webOffline.length) + ' static only)');
console.log(results.join('\n'));
const ids = Object.keys(failures);
if (ids.length) {
  console.error('\nFAILURES');
  for (const id of ids) { console.error('- ' + id); failures[id].forEach(m => console.error('    ' + m)); }
  console.error('\n' + ids.length + ' tool(s) failed');
  process.exit(1);
}
console.log('\nPASS: all offline tools are precached and render offline');
