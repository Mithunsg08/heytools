#!/usr/bin/env node
// Back inside a tool closes what is open (sheet, dialog, earlier step) before leaving the tool.
// Usage: NODE_PATH=$(npm root -g):/opt/npm-tools/node_modules node scripts/test-back-button.mjs
import { chromium, startServer } from './_test-lib.mjs';
const srv = await startServer(); const b = await chromium.launch(); let failed = 0;
const ok = (c, m) => { console.log((c ? '  PASS ' : '  FAIL ') + m); if (!c) failed++; };
const ctx = await b.newContext({ viewport: { width: 393, height: 800 }, serviceWorkers: 'block', permissions: ['camera', 'geolocation'] });
await ctx.addInitScript(() => { localStorage.setItem('heytools.onboarded.v1', 'true'); });
const p = await ctx.newPage();
const back = () => p.evaluate(() => { const f = document.getElementById('flBack'), t = document.getElementById('backBtn'); const b = f && f.offsetParent !== null ? f : t; b.classList.remove('faded'); b.click(); }); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(srv.base + 'app/'); 
await p.waitForSelector('#hs-pw', { timeout: 4000 }).then(async () => { await p.fill('#hs-pw', 'correct-horse-9'); await p.fill('#hs-pw2', 'correct-horse-9'); await p.click('#hs-go'); await p.waitForTimeout(1500); }).catch(() => {});
await p.screenshot({ path: '/tmp/bb.png' });
await p.goto(srv.base + 'app/#/geo-camera'); await p.waitForTimeout(3000); await p.click('#gate button:has-text("Not now")').catch(() => {}); await p.waitForTimeout(2500);
let f = p.frames().find(x => x !== p.mainFrame() && /geo-camera/.test(x.url()));
await f.evaluate(() => document.getElementById('bSet').click()); await p.waitForTimeout(400);
ok(await f.evaluate(() => document.getElementById('shSet').classList.contains('on')), 'settings sheet opened inside Geo Camera');
await back(); await p.waitForTimeout(300);
ok(await f.evaluate(() => !document.getElementById('shSet').classList.contains('on')), 'Back closes the sheet');
ok(/geo-camera/.test(await p.evaluate(() => location.hash)), 'and stays in Geo Camera');
await back(); await p.waitForTimeout(400);
ok(await p.evaluate(() => location.hash) === '#/' || await p.evaluate(() => location.hash) === '', 'a second Back leaves the tool');
await p.goto(srv.base + 'app/#/document-scanner'); await p.waitForTimeout(3000);
f = p.frames().find(x => x !== p.mainFrame() && /document-scanner/.test(x.url()));
const png = await f.evaluate(() => { const c = document.createElement('canvas'); c.width = 300; c.height = 400; c.getContext('2d').fillRect(0, 0, 300, 400); return c.toDataURL('image/png').split(',')[1]; });
await f.setInputFiles('#fGal', [{ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') }]); await f.waitForSelector('#p2:not([hidden])'); await f.waitForTimeout(400);
await f.click('#bDone'); await f.waitForSelector('#p3:not([hidden])');
await back(); await p.waitForTimeout(500);
ok(await f.evaluate(() => !document.getElementById('p2').hidden), 'Back from the export step returns to editing the page');
await back(); await p.waitForTimeout(500);
ok(!/document-scanner/.test(await p.evaluate(() => location.hash)), 'and only then leaves the tool');
ok(errs.length === 0, 'no page errors ' + errs.join('|'));
await b.close(); srv.close();
console.log(failed ? failed + ' FAILED' : 'back button checks passed'); process.exit(failed ? 1 : 0);
