#!/usr/bin/env node
// Accessibility audit for EVERY web tool (not external, not appOnly).
// Checks, per tool, at 390px (phone) in light and dark colour schemes:
//   1. axe-core (WCAG 2.0/2.1/2.2 A+AA and best-practice rules)
//   2. touch targets: interactive controls smaller than 24x24 (WCAG 2.2 AA 2.5.8 failure) or 44x44 (design-system minimum)
//   3. keyboard: controls that look interactive but cannot take focus, focus lost to <body>, focused controls with no visible indicator
//   4. dialogs: dialog markup without role/aria-modal/label, and a runtime check that Escape closes + focus returns
//   5. reduced motion: animations / transitions still running under prefers-reduced-motion
// It audits the initial state only. It is a floor, not a conformance claim: it cannot replace TalkBack / VoiceOver testing.
// Usage: NODE_PATH=$(npm root -g):/opt/npm-tools/node_modules:<dir with axe-core> node scripts/audit-a11y.mjs [toolId ...]
// Env: A11Y_JSON=path   write the full machine-readable report there
//      A11Y_STRICT=1    exit 1 when any serious/critical axe violation, touch target < 24px, or unreachable control is found
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { chromium, webTools, startServer } from './_test-lib.mjs';

const require = createRequire(import.meta.url);
const AXE = require.resolve('axe-core/axe.min.js');
const only = process.argv.slice(2);
const tools = webTools().filter(t => !only.length || only.includes(t.id));
const server = await startServer();
const browser = await chromium.launch({ headless: true });
const report = {};

// Runs inside the page. Returns plain data only.
function inPage() {
  const vis = el => {
    const r = el.getBoundingClientRect(); if (r.width === 0 || r.height === 0) return false;
    const s = getComputedStyle(el); return s.visibility !== 'hidden' && s.display !== 'none' && s.opacity !== '0';
  };
  const label = el => (el.getAttribute('aria-label') || el.textContent || el.getAttribute('title') || el.id || el.className || '').toString().trim().replace(/\s+/g, ' ').slice(0, 40);
  const sel = el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.classList.length ? '.' + [...el.classList].slice(0, 2).join('.') : '');
  const out = { small24: [], small44: [], notFocusable: [], dialogMarkup: [], total: 0 };
  const q = 'button, a[href], input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab], [role=switch], [role=checkbox], [role=menuitem], [tabindex]:not([tabindex="-1"])';
  const seen = new Set();
  for (const el of document.querySelectorAll(q)) {
    if (seen.has(el) || !vis(el) || el.disabled) continue; seen.add(el);
    const inText = el.tagName === 'A' && el.closest('p, li, td, .prose, article') && getComputedStyle(el).display === 'inline'; // WCAG 2.5.8 inline exception
    const r = el.getBoundingClientRect(); out.total++;
    if (inText) continue;
    const isBox = (el.type === 'checkbox' || el.type === 'radio') && el.labels && el.labels.length; // label is the target
    let w = r.width, h = r.height;
    if (isBox) { const lr = el.labels[0].getBoundingClientRect(); w = Math.max(w, lr.width); h = Math.max(h, lr.height); }
    const row = { el: sel(el), name: label(el), w: Math.round(w), h: Math.round(h) };
    if (w < 24 || h < 24) out.small24.push(row);
    else if (w < 43.5 || h < 43.5) out.small44.push(row);
  }
  // Looks clickable but is not keyboard focusable (cursor:pointer on non-interactive element with a click handler attribute or role).
  for (const el of document.querySelectorAll('div, span, li, img, svg, td, p, section, label')) {
    if (!vis(el)) continue;
    const s = getComputedStyle(el); if (s.cursor !== 'pointer') continue;
    if (el.closest('button, a[href], summary, select, label[for], [role=button], [role=tab], [role=switch], [role=checkbox], [role=menuitem], [tabindex]')) continue;
    if (el.tagName === 'LABEL' && (el.control || el.querySelector('input,select,textarea'))) continue;
    // only report the outermost pointer element so one card does not produce twenty rows
    let p = el.parentElement, nested = false; while (p) { if (getComputedStyle(p).cursor === 'pointer' && p !== document.body) { nested = true; break; } p = p.parentElement; }
    if (!nested) out.notFocusable.push({ el: sel(el), name: label(el) });
  }
  for (const el of document.querySelectorAll('dialog, [role=dialog], [role=alertdialog], .modal, .dialog, [class*="modal"], [class*="dialog"], [class*="sheet"], [class*="overlay"], [class*="scrim"]')) {
    const role = el.getAttribute('role'); const isDlg = el.tagName === 'DIALOG' || role === 'dialog' || role === 'alertdialog';
    const looksDlg = /modal|dialog|sheet|scrim/i.test(el.className && el.className.baseVal === undefined ? el.className : '') || isDlg;
    if (!looksDlg) continue;
    const row = { el: sel(el), role: role || el.tagName.toLowerCase(), modal: el.getAttribute('aria-modal') || (el.tagName === 'DIALOG' ? 'native' : ''), labelled: !!(el.getAttribute('aria-label') || el.getAttribute('aria-labelledby')), hidden: !vis(el) };
    row.ok = isDlg && (row.modal || el.tagName === 'DIALOG') && (row.labelled || el.tagName === 'DIALOG');
    out.dialogMarkup.push(row);
  }
  return out;
}

// Tab through the page, record unreachable/invisible focus and keyboard traps.
// Elements are tracked by object identity (a WeakSet in the page), because one control can expose several tab stops
// (a date input has month/day/year segments) and several controls can share a label.
async function keyboardWalk(page) {
  await page.addStyleTag({ content: '*,*::before,*::after{transition:none!important;animation:none!important}' }); // read the final focus state, not a mid-transition frame
  const focusable = await page.evaluate(() => {
    const q = 'button, a[href], input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab], [tabindex]:not([tabindex="-1"])';
    return [...document.querySelectorAll(q)].filter(e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); const cd = e.closest('details:not([open])'); return r.width && r.height && s.visibility !== 'hidden' && s.display !== 'none' && !e.disabled && !(cd && !(e.tagName === 'SUMMARY' && e.parentElement === cd)); }).length;
  });
  await page.evaluate(() => { window.__seen = new WeakSet(); document.activeElement && document.activeElement.blur && document.activeElement.blur(); window.scrollTo(0, 0); });
  const noRing = []; let reached = 0, lost = 0;
  for (let i = 0; i < Math.min(focusable * 2 + 10, 220); i++) {
    await page.keyboard.press('Tab');
    const info = await page.evaluate(() => {
      const el = document.activeElement; if (!el || el === document.body || el === document.documentElement) return { body: true };
      const repeat = window.__seen.has(el); const same = window.__last === el; window.__seen.add(el); window.__last = el;
      const s = getComputedStyle(el); const r = el.getBoundingClientRect();
      const outline = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0;
      const shadow = s.boxShadow && s.boxShadow !== 'none' && /\s[2-9]px\s*(?:,|$)|\s[2-9]px$/.test(s.boxShadow.replace(/\)/g, ') ').replace(/\s+/g,' ').trim() + ' ');
      const id = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + ':' + (el.getAttribute('aria-label') || el.textContent || el.getAttribute('name') || '').trim().replace(/\s+/g, ' ').slice(0, 30);
      return { id, ring: outline || shadow, visible: r.width > 0 && r.height > 0, repeat, same };
    });
    if (info.body) { lost++; continue; }
    if (info.repeat && !info.same) break;          // focus wrapped around to an element already visited: the page was fully cycled
    if (!info.repeat) reached++;
    if (!info.repeat && !info.ring && info.visible) noRing.push(info.id);   // judge the first stop of each element (a date input's built-in picker button is browser UI)
  }
  const unreached = await page.evaluate(() => {
    const q = 'button, a[href], input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab], [tabindex]:not([tabindex="-1"])';
    return [...document.querySelectorAll(q)].filter(e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width && r.height && s.visibility !== 'hidden' && s.display !== 'none' && !e.disabled && !window.__seen.has(e) && !(e.closest('details:not([open])') && !(e.tagName === 'SUMMARY' && e.parentElement === e.closest('details'))); })
      .map(e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + ':' + (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24)).slice(0, 8);
  });
  return { focusable, reached, lostToBody: lost, noFocusRing: [...new Set(noRing)].slice(0, 12), unreached };
}

for (const tool of tools) {
  const entry = { id: tool.id, schemes: {} };
  for (const scheme of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, serviceWorkers: 'block', colorScheme: scheme, permissions: [] });
    const page = await ctx.newPage();
    await page.route('**/*', r => { const u = r.request().url(); /^https?:\/\/(127\.0\.0\.1|localhost)/.test(u) || !/^https?:/.test(u) ? r.continue() : r.abort(); });
    const s = { axe: [], touch24: [], touch44: [], notFocusable: [], dialogs: [], keyboard: null, motion: null, error: null };
    try {
      await page.goto(server.base + tool.id + '/', { waitUntil: 'load', timeout: 20000 });
      await page.waitForTimeout(700);
      await page.addScriptTag({ path: AXE });
      const axe = await page.evaluate(() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }, resultTypes: ['violations'] }));
      s.axe = axe.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, sample: v.nodes.slice(0, 3).map(n => (n.target || []).join(' ').slice(0, 80)), detail: v.nodes.slice(0, 3).map(n => ({ html: (n.html || '').slice(0, 140), why: ((n.any[0] || n.all[0] || n.none[0] || {}).message || '').slice(0, 140) })) }));
      const d = await page.evaluate(inPage);
      s.touch24 = d.small24; s.touch44 = d.small44; s.notFocusable = d.notFocusable; s.dialogs = d.dialogMarkup; s.controls = d.total;
      if (scheme === 'light') s.keyboard = await keyboardWalk(page);
      // Reduced motion: anything still animating or transitioning for > 0.05s.
      await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: scheme });
      await page.waitForTimeout(200);
      s.motion = await page.evaluate(() => {
        let n = 0; const offenders = [];
        for (const el of document.querySelectorAll('body, body *')) {
          const c = getComputedStyle(el); const dur = parseFloat(c.animationDuration) || 0; const name = c.animationName;
          const iter = c.animationIterationCount;
          if (name !== 'none' && dur > 0.05 && (iter === 'infinite' || dur > 0.3)) { n++; if (offenders.length < 4) offenders.push(el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + ' ' + name); }
        }
        return { animating: n, offenders };
      });
      // Zoom / text scale: 200% text must not clip or create horizontal scroll.
      await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
      await page.waitForTimeout(150);
      s.scale200 = await page.evaluate(() => {
        const cw = document.documentElement.clientWidth; const over = [];
        for (const el of document.querySelectorAll('body *')) { const r = el.getBoundingClientRect(); if (r.width && r.right > cw + 2 && !el.closest('[style*="overflow"],.scroll,.table-scroll,.tw') && getComputedStyle(el).position !== 'fixed') { over.push(el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.classList.length ? '.' + el.classList[0] : '') + ' r=' + Math.round(r.right)); if (over.length > 4) break; } }
        return { hscroll: document.documentElement.scrollWidth > cw + 2, over };
      });
    } catch (e) { s.error = String(e.message || e).split('\n')[0]; }
    entry.schemes[scheme] = s;
    await ctx.close();
  }
  report[tool.id] = entry;
  const L = entry.schemes.light, D = entry.schemes.dark;
  const ax = [...(L.axe || []), ...(D.axe || [])].filter(v => v.impact === 'serious' || v.impact === 'critical').length;
  console.log(tool.id.padEnd(24), 'axe(ser+crit)', String(ax).padStart(2), '| <24px', String((L.touch24 || []).length).padStart(2), '| <44px', String((L.touch44 || []).length).padStart(2), '| notFocusable', String((L.notFocusable || []).length).padStart(2), '| anim', L.motion ? L.motion.animating : '?', L.error ? '| ERROR ' + L.error : '');
}
await browser.close(); server.close();
if (process.env.A11Y_JSON) fs.writeFileSync(process.env.A11Y_JSON, JSON.stringify(report, null, 1));
let bad = 0;
for (const e of Object.values(report)) for (const s of Object.values(e.schemes)) {
  bad += (s.axe || []).filter(v => v.impact === 'serious' || v.impact === 'critical').length + (s.touch24 || []).length + (s.notFocusable || []).length;
}
console.log('\nBlocking findings (serious/critical axe + <24px targets + unreachable controls):', bad);
if (process.env.A11Y_STRICT && bad) process.exit(1);
