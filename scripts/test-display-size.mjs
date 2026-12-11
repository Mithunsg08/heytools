#!/usr/bin/env node
// Layout comfort: Spacious is the default tile size, Compact is still available, and Display size enlarges the app and open tools without sideways scrolling.
import { chromium, startServer } from './_test-lib.mjs';
const srv = await startServer(); const b = await chromium.launch(); let failed = 0;
const ok = (c, m) => { console.log((c ? '  PASS ' : '  FAIL ') + m); if (!c) failed++; };
const ctx = await b.newContext({ viewport: { width: 393, height: 852 }, serviceWorkers: 'block' });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.addInitScript(() => { localStorage.setItem('heytools.onboarded.v1', 'true'); if (!localStorage.getItem('heytools.prefs.v2')) localStorage.setItem('heytools.prefs.v2', JSON.stringify({ theme: 'light', themeAutoV1: 1, resume: false, density: 'comfortable' })); });
await p.goto(srv.base + 'app/'); await p.waitForTimeout(500);
await p.waitForSelector('#hs-pw', { timeout: 4000 }).then(async () => { await p.fill('#hs-pw', 'correct-horse-9'); await p.fill('#hs-pw2', 'correct-horse-9'); await p.click('#hs-go'); await p.waitForTimeout(1500); }).catch(() => {});
const dens = () => p.evaluate(() => document.body.getAttribute('data-density'));
ok((await dens()) === 'spacious', 'an old "comfortable" choice moves to the roomier Spacious layout once');
const h0 = await p.evaluate(() => document.querySelector('.tool').getBoundingClientRect().height);
await p.click('#topSettings'); await p.waitForTimeout(300);
await p.click('[data-pref=density] [data-v=compact]'); await p.waitForTimeout(200);
const h1 = await p.evaluate(() => document.querySelector('.tool').getBoundingClientRect().height);
ok((await dens()) === 'compact' && h1 < h0, 'Compact is still available and makes tiles shorter (' + Math.round(h1) + ' vs ' + Math.round(h0) + ' px)');
await p.click('[data-pref=density] [data-v=spacious]');
await p.click('[data-pref=scale] [data-v=larger]'); await p.waitForTimeout(200);
ok(await p.evaluate(() => getComputedStyle(document.documentElement).fontSize) === '20px', 'Display size Larger enlarges the app text');
await p.click('#closeSheet');
ok(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1 && document.querySelector('.home').scrollWidth <= document.querySelector('.home').clientWidth + 1), 'the home screen does not scroll sideways at Larger');
await p.goto(srv.base + 'app/#/calculator'); await p.waitForTimeout(1200);
const z = await p.evaluate(() => { const f = document.querySelector('iframe'); const d = f.contentDocument; return { zoom: d.documentElement.style.zoom, over: d.documentElement.scrollWidth - d.documentElement.clientWidth }; });
ok(z.zoom === '1.25' && z.over <= 2, 'an open tool is enlarged too and still fits (zoom ' + z.zoom + ', overflow ' + z.over + ')');
await p.reload(); await p.waitForTimeout(1200);
ok(await p.evaluate(() => document.documentElement.getAttribute('data-scale')) === 'larger', 'the display size is remembered after a restart');
{
  const c2 = await b.newContext({ viewport: { width: 393, height: 852 }, serviceWorkers: 'block' });
  await c2.addInitScript(() => { localStorage.setItem('heytools.onboarded.v1', 'true'); });
  const q = await c2.newPage();
  await q.goto(srv.base + 'app/');
  await q.waitForSelector('#hs-pw', { timeout: 4000 }).then(async () => { await q.fill('#hs-pw', 'correct-horse-9'); await q.fill('#hs-pw2', 'correct-horse-9'); await q.click('#hs-go'); await q.waitForTimeout(1500); }).catch(() => {});
  ok(await q.locator('#firstNoteBox').isVisible(), 'the home tip is shown');
  ok((await q.locator('#noteClose').boundingBox()).width >= 44, 'it has a close button of at least 44 px');
  await q.click('#noteClose'); await q.waitForTimeout(150);
  ok(!(await q.locator('#firstNoteBox').isVisible()), 'closing hides the tip');
  await q.reload(); await q.waitForTimeout(1000);
  ok(!(await q.locator('#firstNoteBox').isVisible()), 'and it stays closed after a restart');
}
ok(errs.length === 0, 'no page errors ' + errs.join('|'));
await b.close(); srv.close(); process.exit(failed ? 1 : 0);
