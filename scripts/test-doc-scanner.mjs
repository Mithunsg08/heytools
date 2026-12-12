#!/usr/bin/env node
// Document Scanner: keeps the photo as taken by default, edits, merge, PDF sized to the photo.
// Usage: NODE_PATH=$(npm root -g):/opt/npm-tools/node_modules node scripts/test-doc-scanner.mjs
import { chromium, startServer } from './_test-lib.mjs';
const srv = await startServer(); const b = await chromium.launch(); let failed = 0;
const ok = (c, m) => { console.log((c ? '  PASS ' : '  FAIL ') + m); if (!c) failed++; };
const ctx = await b.newContext({ viewport: { width: 393, height: 900 }, acceptDownloads: true, serviceWorkers: 'block' });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(srv.base + 'document-scanner/'); await p.waitForTimeout(600);
const png = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 600; c.height = 900; const x = c.getContext('2d'); x.fillStyle = '#c33'; x.fillRect(0, 0, 600, 900); x.fillStyle = '#39c'; x.fillRect(100, 100, 400, 300); return c.toDataURL('image/png').split(',')[1]; });
const buf = Buffer.from(png, 'base64');
await p.setInputFiles('#fGal', [{ name: 'a.png', mimeType: 'image/png', buffer: buf }, { name: 'b.png', mimeType: 'image/png', buffer: buf }]);
await p.waitForSelector('#p2:not([hidden])'); await p.waitForTimeout(500);
ok(await p.getAttribute('#filters [data-f=original]', 'aria-pressed') === 'true', 'Original is the default filter');
const full = await p.evaluate(() => document.getElementById('poly').getAttribute('points'));
ok(/^0,0 100,0 100,100 0,100$/.test(full), 'whole photo kept by default (no automatic cropping)');
await p.fill('#rBr', '120'); await p.dispatchEvent('#rBr', 'input'); await p.waitForTimeout(700);
ok(await p.textContent('#oBr') === '120%', 'brightness slider works');
await p.click('#bReset'); ok(await p.inputValue('#rBr') === '100', 'Reset edits');
await p.click('#bDone'); await p.waitForSelector('#p3:not([hidden])'); await p.waitForTimeout(500);
let [d] = await Promise.all([p.waitForEvent('download'), p.click('#bMerge')]);
ok(d.suggestedFilename() === 'scan-merged.jpg', 'two pages merge into one image');
[d] = await Promise.all([p.waitForEvent('download', { timeout: 15000 }), p.click('#bPdf')]);
ok(d.suggestedFilename() === 'scan.pdf', 'PDF downloads');
ok(errs.length === 0, 'no page errors ' + errs.join('|'));
await b.close(); srv.close();
console.log(failed ? failed + ' FAILED' : 'document scanner checks passed'); process.exit(failed ? 1 : 0);
