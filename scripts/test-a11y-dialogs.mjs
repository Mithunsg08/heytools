#!/usr/bin/env node
// Behavioural test of the shared dialog manager (hey-a11y.js) in real tools. For each dialog it checks the four rules:
//   1. focus moves into the dialog when it opens
//   2. Tab / Shift+Tab keep focus inside while it is open (modal dialogs)
//   3. Escape closes it
//   4. focus returns to the control that opened it, and nothing is left inert afterwards
// Usage: NODE_PATH=$(npm root -g):/opt/npm-tools/node_modules node scripts/test-a11y-dialogs.mjs
import { chromium, startServer } from './_test-lib.mjs';

// tool, opener (selector clicked or evaluated), dialog selector, expectation notes
const CASES = [
  { tool: 'alarm-clock', open: '#add', dialog: '.sheet[role="dialog"]', name: 'Alarm editor sheet' },
  { tool: 'notes-to-do-list', open: '#fab', dialog: '#sheet-panel', name: 'Note editor sheet' },
  { tool: 'privacy-dashboard', open: null, dialog: '[role="alertdialog"]', name: 'Privacy dashboard confirm', trigger: async page => { const b = await page.$('button:has-text("Clear"), button:has-text("Delete"), button:has-text("Reset"), button:has-text("Erase")'); if (b) { await b.focus(); await b.click(); return b; } return null; } },
  { tool: 'geo-camera', open: '#bSet', dialog: '#shSet', name: 'Geo Camera settings sheet' },
];

const srv = await startServer();
const browser = await chromium.launch();
let failed = 0, skipped = 0;
const out = (ok, msg) => { console.log((ok ? '  PASS ' : '  FAIL ') + msg); if (!ok) failed++; };

for (const c of CASES) {
  console.log('\n' + c.name + ' (' + c.tool + ')');
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, serviceWorkers: 'block', permissions: [] });
  const page = await ctx.newPage();
  await page.route('**/*', r => /^https?:\/\/(127\.0\.0\.1|localhost)/.test(r.request().url()) || !/^https?:/.test(r.request().url()) ? r.continue() : r.abort());
  try {
    await page.goto(srv.base + c.tool + '/', { waitUntil: 'load' });
    await page.waitForTimeout(600);
    let opener;
    if (c.trigger) opener = await c.trigger(page); else { await page.focus(c.open).catch(() => {}); await page.click(c.open); opener = await page.$(c.open); }
    if (!opener) { console.log('  SKIP could not open (trigger not found)'); skipped++; await ctx.close(); continue; }
    await page.waitForTimeout(700);
    const dlgSel = c.dialog;
    const inside = () => page.evaluate(s => { const d = document.querySelector(s); return !!d && d.contains(document.activeElement); }, dlgSel);
    out(await inside(), '1. focus moved into the dialog on open');
    // 2. Tab round trip: press Tab 40 times forwards, then 10 times backwards; focus must never leave
    let escaped = false;
    for (let i = 0; i < 40 && !escaped; i++) { await page.keyboard.press('Tab'); if (!(await inside())) escaped = true; }
    for (let i = 0; i < 10 && !escaped; i++) { await page.keyboard.press('Shift+Tab'); if (!(await inside())) escaped = true; }
    out(!escaped, '2. Tab / Shift+Tab stay inside the dialog');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(900);
    const closed = await page.evaluate(s => { const d = document.querySelector(s); if (!d) return true; const st = getComputedStyle(d), r = d.getBoundingClientRect(); return d.hidden || d.getAttribute('aria-hidden') === 'true' || st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) < .02 || r.width < 1 || r.bottom <= 0 || r.top >= innerHeight; }, dlgSel);
    out(closed, '3. Escape closes the dialog');
    const back = await page.evaluate(() => { const a = document.activeElement; return a && a !== document.body ? (a.id || a.tagName) : 'body'; });
    const openerId = await opener.evaluate(e => e.id || e.tagName);
    out(back === openerId, '4. focus returned to the opener (' + openerId + '; active: ' + back + ')');
    const inert = await page.evaluate(() => document.querySelectorAll('[inert]').length);
    out(inert === 0, '   nothing left inert after closing (' + inert + ' inert elements)');
  } catch (e) { out(false, 'error: ' + String(e.message).split('\n')[0]); }
  await ctx.close();
}
await browser.close(); srv.close();
console.log('\n' + (failed ? failed + ' check(s) FAILED' : 'dialog checks passed') + (skipped ? ', ' + skipped + ' skipped' : ''));
process.exit(failed ? 1 : 0);
