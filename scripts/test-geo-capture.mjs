#!/usr/bin/env node
// Geo Camera capture speed: with a fake camera, a photo must appear in the app within a second, repeat shots must work,
// and it must be saved and open in the viewer.   Usage: NODE_PATH=$(npm root -g):/opt/npm-tools/node_modules node scripts/test-geo-capture.mjs
import { chromium, startServer } from './_test-lib.mjs';
const srv = await startServer();
const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
let failed = 0; const ok = (c, m) => { console.log((c ? '  PASS ' : '  FAIL ') + m); if (!c) failed++; };
const ctx = await b.newContext({ viewport: { width: 390, height: 800 }, serviceWorkers: 'block', permissions: ['camera', 'geolocation'], geolocation: { latitude: 12.97, longitude: 77.59 } });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.route('**/*', r => /^https?:\/\/(127\.0\.0\.1|localhost)/.test(r.request().url()) || !/^https?:/.test(r.request().url()) ? r.continue() : r.abort());
await p.addInitScript(() => { try { localStorage.setItem('geocam', JSON.stringify({ res: 'max' })); } catch (e) {} });
await p.goto(srv.base + 'geo-camera/'); await p.waitForFunction(() => { const v = document.querySelector('video'); return v && v.videoWidth > 0; }, null, { timeout: 15000 });
ok(await p.evaluate(() => JSON.parse(localStorage.getItem('geocam')).res) === 'fast', 'old "Full camera size" default is moved to the instant mode');
const t0 = Date.now(); await p.click('#shutter'); await p.waitForSelector('#qr:not([hidden])', { timeout: 8000 }); const ms = Date.now() - t0;
ok(ms < 1500, 'photo shown in the app ' + ms + ' ms after the tap');
ok(await p.evaluate(() => document.querySelector('#qr img').naturalWidth > 0), 'the captured photo is displayed');
ok(await p.evaluate(() => !!document.querySelector('#prevTile img')), 'preview tile shows the new photo');
ok(await p.evaluate(() => !document.getElementById('qrNext').hidden), 'a "Edit, compress, convert" button appears right after taking a photo');
await p.click('#qrNext'); await p.waitForSelector('.hf-bar', { timeout: 4000 });
ok((await p.$$eval('.hf-bar button', bs => bs.map(x => x.textContent))).includes('Compress'), 'it asks what to do next (Compress, Resize or change format, ...)');
await p.click('.hf-x'); 
await p.waitForTimeout(500); const t1 = Date.now(); await p.click('#shutter'); await p.waitForTimeout(150);
ok(await p.evaluate(() => !document.getElementById('shutter').disabled), 'shutter is ready again straight away for the next shot');
await p.waitForTimeout(1200);
await p.click('#qr').catch(() => {}); await p.waitForTimeout(1200);
const n = await p.evaluate(() => new Promise(res => { const r = indexedDB.open('geocam', 2); r.onsuccess = () => { const q = r.result.transaction('p').objectStore('p').count(); q.onsuccess = () => res(q.result); }; }));
ok(n === 2, 'both photos were saved (' + n + ')');
// delete: one tap removes it, Undo brings it back
await p.waitForSelector('#shView.open, #shView[aria-hidden="false"]', { timeout: 3000 }).catch(() => {});
await p.click('#vDel'); await p.waitForTimeout(600);
const n2 = await p.evaluate(() => new Promise(res => { const r = indexedDB.open('geocam', 2); r.onsuccess = () => { const q = r.result.transaction('p').objectStore('p').count(); q.onsuccess = () => res(q.result); }; }));
ok(n2 === 1, 'one tap on Delete removes the photo, no second confirmation (' + n2 + ' left)');
ok(await p.isVisible('#undo'), 'an Undo bar is shown');
await p.click('#undoBtn'); await p.waitForTimeout(800);
const n3 = await p.evaluate(() => new Promise(res => { const r = indexedDB.open('geocam', 2); r.onsuccess = () => { const q = r.result.transaction('p').objectStore('p').count(); q.onsuccess = () => res(q.result); }; }));
ok(n3 === 2, 'Undo restores the photo (' + n3 + ')');
ok(await p.evaluate(() => { const b = document.querySelectorAll('.gc-va .gc-bt'); const r = [...b].map(x => x.getBoundingClientRect()); return r.length === 3 && Math.abs(r[0].width - r[1].width) < 2 && Math.abs(r[1].width - r[2].width) < 2 && Math.abs(r[0].top - r[2].top) < 1; }), 'Save, Share and Delete are equal width and level');
ok(errs.length === 0, 'no page errors ' + errs.join('|'));
await b.close(); srv.close();
console.log(failed ? failed + ' FAILED' : 'geo capture checks passed'); process.exit(failed ? 1 : 0);
