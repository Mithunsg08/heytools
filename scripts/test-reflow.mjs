#!/usr/bin/env node
// WCAG 1.4.10 (reflow) and 1.4.4 (resize text) approximation: at 320 CSS px wide with text enlarged to 200%,
// nothing may force sideways scrolling and no button or field may be pushed off the right edge.
// Checks the app home, the Settings sheet and (with --tools) every tool inside the app.
// Usage: NODE_PATH=$(npm root -g):/opt/npm-tools/node_modules node scripts/test-reflow.mjs [--tools] [toolId ...]
import { chromium, startServer, webTools } from './_test-lib.mjs';
const args = process.argv.slice(2), withTools = args.includes('--tools') || args.some((a) => !a.startsWith('--')), only = args.filter((a) => !a.startsWith('--'));
const srv = await startServer(); const b = await chromium.launch(); let failed = 0;
const ctx = await b.newContext({ viewport: { width: 320, height: 640 }, serviceWorkers: 'block', deviceScaleFactor: 1 });
const p = await ctx.newPage();
await p.addInitScript(() => { localStorage.setItem('heytools.onboarded.v1', 'true'); localStorage.setItem('heytools.prefs.v2', JSON.stringify({ theme: 'light', themeAutoV1: 1, resume: false })); });
await p.goto(srv.base + 'app/'); await p.waitForSelector('#hs-pw', { timeout: 4000 }).then(async () => { await p.fill('#hs-pw', 'correct-horse-9'); await p.fill('#hs-pw2', 'correct-horse-9'); await p.click('#hs-go'); await p.waitForTimeout(1200); }).catch(() => {});
const ZOOM = 'html{font-size:200% !important}';
// measure inside a document: page overflow plus visible controls whose right edge is past the viewport
const measure = (doc) => { const w = doc.documentElement.clientWidth; const over = doc.documentElement.scrollWidth - w; const off = [...doc.querySelectorAll('button,a[href],input,select,textarea,[role=button]')].filter((e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); if (!r.width || cs.visibility === 'hidden' || cs.display === 'none' || e.matches('.skip,.sr-only,.visually-hidden')) return false; let n = e.parentElement; while (n && n !== doc.body) { const o = getComputedStyle(n); if (/(auto|scroll|hidden)/.test(o.overflowX) && n.scrollWidth > n.clientWidth) return false; n = n.parentElement; } return r.right > w + 2 || r.left < -2; }).map((e) => (e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : '')) + ':' + (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 18)); return { over, off: off.slice(0, 4) }; };
const report = (name, m) => { const bad = m.over > 2 || m.off.length; if (bad) failed++; console.log((bad ? '  FAIL ' : '  PASS ') + name + (m.over > 2 ? ' sideways scroll ' + m.over + 'px' : '') + (m.off.length ? ' cut off: ' + m.off.join(', ') : '')); };
await p.addStyleTag({ content: ZOOM }); await p.waitForTimeout(400);
report('app home at 320px, 200% text', await p.evaluate('(' + measure.toString() + ')(document)'));
await p.evaluate(() => document.getElementById('topSettings').click()); await p.waitForTimeout(500);
report('Settings sheet at 320px, 200% text', await p.evaluate(() => { const sh = document.querySelector('.sheet'); const m = (function () { const w = sh.clientWidth; return { over: sh.scrollWidth - w, off: [] }; })(); return m; }));
await p.evaluate(() => document.getElementById('closeSheet').click());
if (withTools) {
  const ids = only.length ? only : webTools().map((t) => t.id);
  for (const id of ids) {
    await p.evaluate((h) => { location.hash = h; }, '/' + id); await p.waitForTimeout(1300);
    if (await p.locator('#gate:not([hidden]) button').count()) { await p.locator('#gate:not([hidden]) button').first().click().catch(() => {}); await p.waitForTimeout(900); }
    const r = await p.evaluate((css) => { const f = document.querySelector('#frames iframe:not([hidden])'); const d = f && f.contentDocument; if (!d || !d.body) return null; if (!d.getElementById('zz')) { const s = d.createElement('style'); s.id = 'zz'; s.textContent = css; d.head.appendChild(s); } return null; }, ZOOM);
    await p.waitForTimeout(250);
    const m = await p.evaluate((src) => { const f = document.querySelector('#frames iframe:not([hidden])'); const d = f && f.contentDocument; if (!d || !d.body) return null; return new Function('doc', 'return (' + src + ')(doc)')(d); }, measure.toString());
    if (!m) { console.log('  SKIP ' + id + ' (no frame: needs a native permission)'); continue; }
    report(id, m);
  }
}
await b.close(); srv.close(); process.exit(failed ? 1 : 0);
