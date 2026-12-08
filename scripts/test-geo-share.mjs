#!/usr/bin/env node
// Geo Camera Share: native share sheet, Web Share API, and the honest fallback (with real error text).
// Usage: NODE_PATH=$(npm root -g):/opt/npm-tools/node_modules node scripts/test-geo-share.mjs
import { chromium, startServer } from './_test-lib.mjs';
const srv = await startServer(); const b = await chromium.launch(); let failed = 0;
const ok = (c, m) => { console.log((c ? '  PASS ' : '  FAIL ') + m); if (!c) failed++; };
async function run(init) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 800 }, serviceWorkers: 'block' });
  const p = await ctx.newPage();
  await p.addInitScript(init);
  await p.goto(srv.base + 'geo-camera/'); await p.waitForTimeout(600);
  await p.evaluate(() => new Promise(res => { const r = indexedDB.open('geocam', 2); r.onsuccess = () => { const t = r.result.transaction('p', 'readwrite'); t.objectStore('p').put({ id: 1, name: 'a.jpg', kind: 'photo', ts: Date.now(), blob: new Blob([new Uint8Array(50)], { type: 'image/jpeg' }) }); t.oncomplete = res; }; }));
  await p.reload(); await p.waitForTimeout(600);
  await p.click('#bPrev'); await p.waitForTimeout(500);
  await p.click('#vShare'); await p.waitForTimeout(700);
  const toast = await p.evaluate(() => (document.querySelector('.toast,#toast,[role=status]') || {}).textContent || '');
  const calls = await p.evaluate(() => window.__calls || []);
  await ctx.close(); return { toast, calls };
}
console.log('native share sheet');
let r = await run(() => { window.__calls = []; window.HeyNative = { hasShare: true, shareBlob: (bl, n, t) => { window.__calls.push(['native', n, bl.size]); return Promise.resolve(); } }; navigator.share = () => { window.__calls.push(['web']); return Promise.resolve(); }; });
ok(r.calls.length === 1 && r.calls[0][0] === 'native' && r.calls[0][2] === 50, 'uses the native share sheet with the file (' + JSON.stringify(r.calls) + ')');
console.log('native share fails');
r = await run(() => { window.__calls = []; window.HeyNative = { hasShare: true, shareBlob: () => Promise.reject(new Error('boom')) }; });
ok(/boom/.test(r.toast) && /saved instead/.test(r.toast), 'shows the real error and then saves the file instead (' + r.toast + ')');
console.log('browser Web Share');
r = await run(() => { window.__calls = []; navigator.canShare = () => true; navigator.share = d => { window.__calls.push(['web', d.files.length]); return Promise.resolve(); }; });
ok(r.calls.length === 1 && r.calls[0][0] === 'web', 'uses navigator.share with the file');
console.log('nothing can share');
r = await run(() => { navigator.share = undefined; navigator.canShare = undefined; });
ok(/saved instead/.test(r.toast), 'tells the person and saves the file (' + r.toast + ')');
await b.close(); srv.close();
console.log(failed ? failed + ' FAILED' : 'geo share checks passed'); process.exit(failed ? 1 : 0);
