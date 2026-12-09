#!/usr/bin/env node
// Clipboard Manager: access prompt, auto-capture with "Allow all access" (last 50 kept), and manual-only mode (mocked clipboard).
// Usage: NODE_PATH=$(npm root -g):/opt/npm-tools/node_modules node scripts/test-clipboard.mjs
import { chromium, startServer } from './_test-lib.mjs';
const srv = await startServer(); const b = await chromium.launch(); let failed = 0;
const ok = (c, m) => { console.log((c ? '  PASS ' : '  FAIL ') + m); if (!c) failed++; };
const mk = async (native) => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const p = await ctx.newPage(); p._errs = []; p.on('pageerror', e => p._errs.push(e.message));
  await p.addInitScript(n => {
    window.__clip = 'first copy'; window.__reads = 0; window.__HEY_CLIP_MAX = 5; window.__queue = []; window.__q = [];
    const read = async () => { window.__reads++; return window.__clip; };
    if (n) window.HeyNative = { isNative: true, hasClipboard: true, clipboardRead: read, hasClipQueue: true, clipQueueEnable: async on => { window.__q.push(on); }, clipQueueDrain: async () => { const q = window.__queue; window.__queue = []; return q; } };
    else Object.defineProperty(navigator, 'clipboard', { value: { readText: read, writeText: async () => {} }, configurable: true });
  }, native);
  await p.goto(srv.base + 'clipboard-manager/'); await p.waitForTimeout(700); return p;
};
const items = p => p.evaluate(() => document.querySelectorAll('#list li').length);
for (const native of [false, true]) {
  console.log(native ? 'Android app (native reader)' : 'Browser');
  let p = await mk(native);
  ok(await p.isVisible('#access'), 'asks for access first');
  ok((await p.evaluate(() => window.__reads)) === 0, 'reads nothing before the person chooses');
  await p.click('#allowAll'); await p.waitForTimeout(500);
  ok(!(await p.isVisible('#access')) && await p.isVisible('#autobar'), 'access card replaced by auto-capture status');
  ok((await items(p)) === 1, 'saves what was already copied');
  await p.evaluate(() => { window.__clip = 'second copy'; }); await p.waitForTimeout(2200);
  ok((await items(p)) === 2, 'new copy appears automatically');
  await p.evaluate(() => { window.__clip = 'second copy'; }); await p.waitForTimeout(1800);
  ok((await items(p)) === 2, 'same text is not added twice');
  await p.evaluate(() => { window.__clip = 'Tr0ub4dor&3xyz'; }); await p.waitForTimeout(2000);
  ok((await items(p)) === 2, 'sensitive item skipped by default');
  const N = 8;
  for (let i = 0; i < N; i++) { await p.evaluate(i => { window.__clip = 'bulk ' + i; }, i); await p.waitForTimeout(1600); if (i === 3 && false) break; }
  ok((await items(p)) === 5, 'keeps only the newest items up to the limit (limit 5 in this test, 1000 in the app): ' + (await items(p)));
  ok(await p.evaluate(n => document.querySelector('#list li .txt').textContent === 'bulk ' + n, N-1), 'newest is on top');
  // merge: select three items in a chosen order, merge, check the text, the pin and the originals
  await p.click('#selBtn'); await p.waitForTimeout(200);
  const texts = await p.evaluate(() => [...document.querySelectorAll('#list li .txt')].map(x => x.textContent));
  await p.click('#list li:nth-child(3) .chk'); await p.click('#list li:nth-child(1) .chk'); await p.click('#list li:nth-child(2) .chk');
  ok(await p.isEnabled('#mergeBtn'), 'Merge turns on once two or more are selected');
  await p.click('#mergeBtn'); await p.waitForTimeout(300);
  const mv = await p.inputValue('#mtext');
  ok(mv === [texts[2], texts[0], texts[1]].join('\n\n'), 'merged text is in tap order with a blank line between each');
  await p.click('#msave'); await p.waitForTimeout(400);
  const first = await p.evaluate(() => ({ t: document.querySelector('#list li .txt').textContent, tag: document.querySelector('#list li .meta').textContent }));
  ok(first.t.includes('\n\n') && /Merged · 3/.test(first.tag) && /Pinned/.test(first.tag), 'merged item is saved, tagged and pinned');
  ok(!(await p.isVisible('#selbar')), 'selection mode closes after merging');
  if (native) {
    await p.evaluate(() => { window.__queue = [{ t: 'copied while closed 1', ts: Date.now() - 2000 }, { t: 'copied while closed 2', ts: Date.now() - 1000 }]; });
    await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(600);
    ok(await p.evaluate(() => document.body.innerText.includes('copied while closed 1') && document.body.innerText.includes('copied while closed 2')), 'items saved with the notification button while closed are imported');
    ok(await p.isVisible('#quickBtn'), 'quick-save setting is offered in the app');
    await p.click('#quickBtn'); await p.waitForTimeout(200);
    ok((await p.evaluate(() => window.__q)).includes(true), 'turning it on tells the app to show the notification button');
  }
  await p.reload(); await p.waitForTimeout(800);
  ok(await p.isVisible('#autobar') && !(await p.isVisible('#access')), 'choice is remembered after reload');
  ok(p._errs.length === 0, 'no page errors ' + p._errs.join('|'));
  await p.context().close();
  p = await mk(native);
  await p.click('#manualOnly'); await p.waitForTimeout(3500);
  ok((await p.evaluate(() => window.__reads)) === 0 && (await items(p)) === 0, 'manual only: nothing read or saved automatically');
  await p.click('#paste'); await p.waitForTimeout(400);
  ok((await items(p)) === 1, 'manual Paste & save saves what is copied');
  await p.context().close();
}
await b.close(); srv.close();
console.log(failed ? failed + ' FAILED' : 'clipboard checks passed'); process.exit(failed ? 1 : 0);
