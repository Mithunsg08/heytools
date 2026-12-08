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
    window.__clip = 'first copy'; window.__reads = 0;
    const read = async () => { window.__reads++; return window.__clip; };
    if (n) window.HeyNative = { isNative: true, hasClipboard: true, clipboardRead: read };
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
  const N = native ? 6 : 55;
  for (let i = 0; i < N; i++) { await p.evaluate(i => { window.__clip = 'bulk ' + i; }, i); await p.waitForTimeout(1600); if (i === 3 && false) break; }
  ok((await items(p)) === (native ? 8 : 50), 'keeps and shows only the last 50 (' + (await items(p)) + ')');
  ok(await p.evaluate(n => document.querySelector('#list li .txt').textContent === 'bulk ' + n, N-1), 'newest is on top');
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
