#!/usr/bin/env node
// App theme + font: one choice in Settings reaches every tool, live and after reload.
// Usage: NODE_PATH=$(npm root -g):/opt/npm-tools/node_modules node scripts/test-theme-font.mjs
import { chromium, startServer } from './_test-lib.mjs';
const srv = await startServer(); const b = await chromium.launch(); let failed = 0;
const ok = (c, m) => { console.log((c ? '  PASS ' : '  FAIL ') + m); if (!c) failed++; };
const ctx = await b.newContext({ viewport: { width: 393, height: 852 }, serviceWorkers: 'block' });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { localStorage.setItem('heytools.onboarded.v1', 'true'); if (!localStorage.getItem('heytools.prefs.v2')) localStorage.setItem('heytools.prefs.v2', JSON.stringify({ theme: 'light', themeAutoV1: 1, layout: 'grid', density: 'comfortable', desc: true, resume: false })); });
const TOOLS = ['calculator', 'unit-converter', 'word-counter', 'dice-roller', 'json-formatter'];
const frameInfo = () => p.evaluate(() => { const f = document.querySelector('iframe'); const d = f && f.contentDocument; if (!d || !d.body) return null; const c = getComputedStyle(d.body); return { bg: c.backgroundColor, font: c.fontFamily }; });
await p.goto(srv.base + 'app/'); await p.waitForTimeout(500);
await p.waitForSelector('#hs-pw', { timeout: 4000 }).then(async () => { await p.fill('#hs-pw', 'correct-horse-9'); await p.fill('#hs-pw2', 'correct-horse-9'); await p.click('#hs-go'); await p.waitForTimeout(1500); }).catch(() => {});
await p.click('#openSettings').catch(() => p.click('#topSettings')); await p.waitForTimeout(300);
ok(await p.locator('#fonts .fontopt').count() === 10, 'Settings offers exactly 10 fonts');
const kinds = await p.evaluate(() => [...document.querySelectorAll('#fonts .fk')].map(e => e.textContent));
ok(['Modern', 'Curved', 'Serif', 'Code'].every(k => kinds.includes(k)), 'they cover modern, curved, serif and code styles (' + [...new Set(kinds)].join(', ') + ')');
await p.click('#themes [data-theme-id="rose"]'); await p.click('#fonts [data-font-id="nunito"]'); await p.waitForTimeout(200);
ok(/Nunito/.test(await p.evaluate(() => getComputedStyle(document.body).fontFamily)), 'the app itself uses the chosen font');
await p.click('#closeSheet');
for (const id of TOOLS) {
  await p.goto(srv.base + 'app/#/' + id); await p.waitForTimeout(900); const r = await frameInfo();
  ok(r && r.bg === 'rgb(255, 240, 244)' && /Nunito/.test(r.font), id + ' follows the theme (Rose) and the font (Nunito): ' + (r && r.bg + ' / ' + r.font.slice(0, 20)));
}
// change while a tool is open: no reload needed
await p.click('#topMenu'); await p.click('#flSettings'); await p.waitForTimeout(400);
await p.click('#themes [data-theme-id="aurora"]'); await p.click('#fonts [data-font-id="lora"]'); await p.waitForTimeout(400);
const live = await frameInfo();
ok(live && live.bg === 'rgb(6, 19, 15)' && /Lora/.test(live.font), 'an open tool changes at once (Aurora, Lora): ' + (live && live.bg + ' / ' + live.font.slice(0, 12)));
await p.reload(); await p.waitForTimeout(1200);
const again = await frameInfo();
ok(again && /Lora/.test(again.font) && again.bg === 'rgb(6, 19, 15)', 'both are remembered after reload');
ok(errs.length === 0, 'no page errors ' + errs.join('|'));
await b.close(); srv.close(); process.exit(failed ? 1 : 0);
