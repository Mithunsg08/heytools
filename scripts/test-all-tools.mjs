#!/usr/bin/env node
// Opens EVERY web tool (not external, not appOnly) at 390x800 and 1280x800 and checks:
//  - no uncaught page errors, no console errors (allowlist below)
//  - no horizontal page scroll at 390px
//  - non-empty document.title, exactly one <h1>
//  - tools with net:'offline' make NO requests to non-localhost hosts (offenders listed)
// Usage: NODE_PATH=$(npm root -g):/opt/npm-tools/node_modules node scripts/test-all-tools.mjs [toolId ...]
// Env: HEYTOOLS_BASE_URL to test an already running server. Exit code 1 on any failure.
import { chromium, webTools, startServer, externalHost } from './_test-lib.mjs';

// ---- ALLOWLIST (edit here, always with a reason) -------------------------------------------
const ALLOW = {
  // Console messages matching any of these regexes are ignored for every tool.
  consoleAnywhere: [
    /favicon/i,                                   // missing favicon request is cosmetic
    /NotAllowedError|Permission denied|NotFoundError.*(device|Requested)|Permission dismissed/i, // headless has no camera/mic/geolocation; tools ask on load
    /Requested device not found/i,                // getUserMedia with no camera
    /Geolocation|geolocation/i,                   // permission prompt denied in headless
    /The AudioContext was not allowed to start/i, // autoplay policy warning, not a bug
  ],
  // Per-tool console allowlist: { 'tool-id': [/regex/] }
  consoleByTool: {},
  // Per-tool page-error allowlist.
  pageErrorByTool: { 'earth-zipcode': [/tailwind is not defined/] }, // online tool loads Tailwind from a CDN; unreachable in the offline test sandbox
  // Tools whose h1 count is exempt (id -> reason). Keep empty unless justified.
  h1Exempt: { 'markdown-editor': 'the live preview renders the user\'s own markdown, whose sample text contains a heading' },
  // Tools exempt from the 390px horizontal-scroll check (id -> reason).
  overflowExempt: {},
};
// Console "Failed to load resource" for an EXTERNAL host is a network failure: for partial/online tools
// that is expected (no internet in CI); for offline tools it is reported through the offender list instead.
// --------------------------------------------------------------------------------------------

const only = process.argv.slice(2);
const tools = webTools().filter(t => !only.length || only.includes(t.id));
const server = await startServer();
const browser = await chromium.launch({ headless: true });
const rows = []; const failures = [];

for (const tool of tools) {
  const row = { id: tool.id, net: tool.net, issues: [], external: new Set() };
  for (const [label, vw] of [['390', 390], ['1280', 1280]]) {
    const ctx = await browser.newContext({ viewport: { width: vw, height: 800 }, serviceWorkers: 'block', permissions: [] });
    const page = await ctx.newPage();
    const tag = '[' + label + '] ';
    page.on('pageerror', e => {
      if ((ALLOW.pageErrorByTool[tool.id] || []).some(r => r.test(e.message))) return;
      row.issues.push(tag + 'pageerror: ' + e.message.split('\n')[0]);
    });
    page.on('console', m => {
      if (m.type() !== 'error') return;
      const text = m.text(); const loc = m.location() || {};
      if (/Failed to load resource/i.test(text) && externalHost(loc.url || '')) return; // see note above
      if (ALLOW.consoleAnywhere.some(r => r.test(text))) return;
      if ((ALLOW.consoleByTool[tool.id] || []).some(r => r.test(text))) return;
      row.issues.push(tag + 'console.error: ' + text.slice(0, 160) + (loc.url ? ' @' + loc.url : ''));
    });
    // Record and abort every non-localhost request (deterministic, no real internet needed).
    await page.route('**/*', route => {
      const host = externalHost(route.request().url());
      if (host) { row.external.add(host); return route.abort('blockedbyclient'); }
      return route.continue();
    });
    try {
      const res = await page.goto(server.base + tool.id + '/index.html', { waitUntil: 'load', timeout: 30000 });
      if (!res || !res.ok()) row.issues.push(tag + 'HTTP ' + (res && res.status()));
      await page.waitForTimeout(1200); // let init scripts run / throw
      const info = await page.evaluate(() => ({
        title: document.title.trim(),
        h1: document.querySelectorAll('h1').length,
        sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
        bsw: document.body ? document.body.scrollWidth : 0,
        ox: getComputedStyle(document.documentElement).overflowX,
      }));
      if (!info.title) row.issues.push(tag + 'empty document.title');
      if (info.h1 !== 1 && !ALLOW.h1Exempt[tool.id]) row.issues.push(tag + 'h1 count = ' + info.h1);
      if (vw === 390 && !ALLOW.overflowExempt[tool.id] && Math.max(info.sw, info.bsw) > info.cw + 1) row.issues.push(tag + 'horizontal scroll: scrollWidth ' + Math.max(info.sw, info.bsw) + ' > ' + info.cw);
    } catch (e) { row.issues.push(tag + 'navigation failed: ' + e.message.split('\n')[0]); }
    await ctx.close();
  }
  row.issues = [...new Set(row.issues)];
  if (tool.net === 'offline' && row.external.size) row.issues.push('OFFLINE tool requested external hosts: ' + [...row.external].join(', '));
  row.status = row.issues.length ? 'FAIL' : 'ok';
  if (row.issues.length) failures.push(row);
  rows.push(row);
}
await browser.close(); server.close();

const w = Math.max(...rows.map(r => r.id.length));
console.log('\n' + 'tool'.padEnd(w) + '  net      status  external hosts / issues');
for (const r of rows) console.log(r.id.padEnd(w) + '  ' + r.net.padEnd(7) + '  ' + r.status.padEnd(6) + '  ' + (r.external.size ? [...r.external].join(',') : '-') + (r.issues.length ? '  | ' + r.issues.length + ' issue(s)' : ''));
if (failures.length) {
  console.error('\nFAILURES');
  for (const r of failures) { console.error('- ' + r.id + ' (' + r.net + ')'); r.issues.forEach(i => console.error('    ' + i)); }
  console.error('\n' + failures.length + ' of ' + rows.length + ' tools failed');
  process.exit(1);
}
console.log('\nPASS: all ' + rows.length + ' tools clean at 390px and 1280px');
