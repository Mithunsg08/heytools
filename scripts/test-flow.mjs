#!/usr/bin/env node
// HeyFlow: scan -> Next step bar -> Compress loads the same file automatically -> chain continues. Also inside the app shell.
// Usage: NODE_PATH=$(npm root -g):/opt/npm-tools/node_modules node scripts/test-flow.mjs
import { chromium, startServer } from './_test-lib.mjs';
const srv = await startServer(); const b = await chromium.launch(); let failed = 0;
const ok = (c, m) => { console.log((c ? '  PASS ' : '  FAIL ') + m); if (!c) failed++; };
const ctx = await b.newContext({ viewport: { width: 393, height: 850 }, acceptDownloads: true, serviceWorkers: 'block' });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(srv.base + 'document-scanner/'); await p.waitForTimeout(500);
const png = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 600; c.height = 800; const x = c.getContext('2d'); x.fillStyle = '#c33'; x.fillRect(0, 0, 600, 800); x.fillStyle = '#39c'; x.fillRect(100, 100, 400, 300); return c.toDataURL('image/png').split(',')[1]; });
await p.setInputFiles('#fGal', [{ name: 'page.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') }]);
await p.waitForSelector('#p2:not([hidden])'); await p.click('#bDone'); await p.waitForSelector('#p3:not([hidden])'); await p.waitForTimeout(400);
ok(await p.evaluate(() => !document.querySelector('.hf-bar')), 'nothing is saved or offered until you choose');
await p.click('.hf-next'); await p.waitForSelector('.hf-bar'); await p.click('.hf-bar button:has-text("As pictures")');
await p.waitForFunction(() => /Keep going/.test(document.body.innerText), null, { timeout: 8000 });
const labels = await p.$$eval('.hf-bar button', bs => bs.map(x => x.textContent));
ok(labels.includes('Compress') && labels.includes('Resize or change format') && !labels.includes('Scan as a document'), 'Next step (before saving) offers the right tools for the picture, not the tool you are in: ' + labels.join(' | '));
await p.click('.hf-bar button:has-text("Compress")');
await p.waitForURL(/image-compress/, { timeout: 8000 });
await p.waitForTimeout(1500);
const loaded = await p.evaluate(() => document.body.innerText);
ok(/scan-page-1\.jpg/.test(loaded), 'Image Compress opens with the scanned picture already loaded (no second upload)');
ok(/scan-page-1\.jpg/.test(loaded) && /KB/.test(loaded), 'and lists it ready to compress');
ok(errs.length === 0, 'no page errors ' + errs.join('|'));
// the same hand-off inside the app shell
const c2 = await b.newContext({ viewport: { width: 393, height: 850 }, acceptDownloads: true, serviceWorkers: 'block' });
await c2.addInitScript(() => { localStorage.setItem('heytools.onboarded.v1', 'true'); });
const q = await c2.newPage();
await q.goto(srv.base + 'app/'); await q.waitForSelector('#hs-pw', { timeout: 4000 }).then(async () => { await q.fill('#hs-pw', 'correct-horse-9'); await q.fill('#hs-pw2', 'correct-horse-9'); await q.click('#hs-go'); await q.waitForTimeout(1200); }).catch(() => {});
await q.goto(srv.base + 'app/#/image-resizer'); await q.waitForTimeout(2500);
let fr = q.frames().find(x => x !== q.mainFrame() && /image-resizer/.test(x.url()));
await fr.setInputFiles('#file', [{ name: 'photo.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') }]); await fr.waitForTimeout(1200);
await fr.waitForSelector('.hf-next'); await fr.click('.hf-next'); await fr.waitForSelector('.hf-bar'); await fr.click('.hf-bar button:has-text("Compress")'); await q.waitForTimeout(3500);
fr = q.frames().find(x => x !== q.mainFrame() && /image-compress/.test(x.url()));
ok(!!fr && /photo-\d+x\d+\.(jpg|png|webp)/.test(await fr.evaluate(() => document.body.innerText)), 'inside the app: the next tool opens with the file already loaded');
await b.close(); srv.close();
console.log(failed ? failed + ' FAILED' : 'flow checks passed'); process.exit(failed ? 1 : 0);
