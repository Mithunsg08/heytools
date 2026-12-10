#!/usr/bin/env node
// Error log: errors in the app and inside a tool are recorded (30 max, de-duplicated), can be copied and cleared, and hold no typed text.
// Usage: NODE_PATH=$(npm root -g):/opt/npm-tools/node_modules node scripts/test-error-log.mjs
import { chromium, startServer } from './_test-lib.mjs';
const srv = await startServer(); const b = await chromium.launch(); let failed = 0;
const ok = (c, m) => { console.log((c ? '  PASS ' : '  FAIL ') + m); if (!c) failed++; };
const ctx = await b.newContext({ viewport: { width: 393, height: 852 }, serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] });
const p = await ctx.newPage();
await p.addInitScript(() => { localStorage.setItem('heytools.onboarded.v1', 'true'); });
await p.goto(srv.base + 'app/'); await p.waitForSelector('#hs-pw', { timeout: 4000 }).then(async () => { await p.fill('#hs-pw', 'correct-horse-9'); await p.fill('#hs-pw2', 'correct-horse-9'); await p.click('#hs-go'); await p.waitForTimeout(1200); }).catch(() => {});
await p.evaluate(() => { Promise.reject(new Error('rejected promise')); setTimeout(() => { throw new Error('boom in the shell'); }, 20); setTimeout(() => { throw new Error('boom in the shell'); }, 30); });
await p.evaluate(() => { location.hash = '/word-counter'; }); await p.waitForTimeout(1500);
await p.evaluate(() => { const f = document.querySelector('#frames iframe:not([hidden])'); f.contentWindow.eval("setTimeout(function () { throw new Error('boom inside the tool'); }, 0)"); });
await p.waitForTimeout(1200);
const log = await p.evaluate(() => JSON.parse(localStorage.getItem('heytools.errlog') || '[]'));
if (process.env.DEBUG_LOG) console.log(log.join('\n'));
ok(log.some((l) => /\[app\] boom in the shell/.test(l)), 'a shell error is recorded');
ok(log.filter((l) => /boom in the shell/.test(l)).length === 1, 'the same error twice in a row is one line');
ok(log.some((l) => /\[app\] rejected promise/.test(l)), 'an unhandled promise rejection is recorded');
ok(log.some((l) => /\[word-counter\] boom inside the tool/.test(l)), 'an error inside a tool is recorded with the tool id');
await p.evaluate(() => { for (let i = 0; i < 45; i++) setTimeout(() => { throw new Error('flood ' + i); }, i); }); await p.waitForTimeout(1500);
ok((await p.evaluate(() => JSON.parse(localStorage.getItem('heytools.errlog')).length)) <= 30, 'the log keeps at most 30 lines');
await p.click('#topMenu'); await p.click('#flSettings'); await p.waitForTimeout(400);
await p.click('#diagCopy'); await p.waitForTimeout(500);
const clip = await p.evaluate(() => navigator.clipboard.readText());
ok(/HeyTools diagnostics/.test(clip) && /flood/.test(clip), 'Copy error log puts the diagnostics on the clipboard');
await p.click('#diagClear'); await p.waitForTimeout(200);
ok(await p.evaluate(() => localStorage.getItem('heytools.errlog') === null), 'Clear empties the log');
await b.close(); srv.close(); process.exit(failed ? 1 : 0);
