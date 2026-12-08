#!/usr/bin/env node
// Games and canvas accessibility: Spin Wheel canvas text equivalent + result announcement, Compass spoken heading,
// Cyber Rush spoken state and keyboard focus on each screen (needs WebGL; skipped with a notice when unavailable).
import { chromium, startServer } from './_test-lib.mjs';
const srv = await startServer(); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0, skip = 0;
const ok = (c, m) => { console.log((c ? '  PASS ' : '  FAIL ') + m); if (!c) bad++; };
async function open(id, w = 390, h = 800) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' }); const p = await ctx.newPage();
  await p.route('**/*', r => { const u = r.request().url(); /^https?:\/\/(127\.0\.0\.1|localhost)/.test(u) || !/^https?:/.test(u) ? r.continue() : r.abort(); });
  await p.goto(srv.base + id + '/'); await p.waitForTimeout(800); return p;
}
console.log('\nSpin Wheel');
let p = await open('spin-wheel');
await p.fill('#ops', 'Pizza\nSushi\nTacos'); await p.waitForTimeout(300);
const lbl = await p.getAttribute('#cv', 'aria-label');
ok(await p.getAttribute('#cv', 'role') === 'img' && /3 options/.test(lbl) && /Pizza/.test(lbl) && /Tacos/.test(lbl), 'canvas is an image with every option in its text: "' + lbl.slice(0, 80) + '…"');
await p.emulateMedia({ reducedMotion: 'reduce' });
await p.focus('#spin'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
ok(await p.textContent('#win') === 'Spinning…', 'live region says "Spinning…" while it turns');
await p.waitForTimeout(1500);
const res = await p.textContent('#win');
ok(['Pizza', 'Sushi', 'Tacos'].includes(res) && await p.getAttribute('#win', 'aria-live') === 'polite', 'live region announces the winner: "' + res + '"');
ok(await p.evaluate(() => document.activeElement.id === 'spin'), 'keyboard focus is back on the Spin button after the spin');
console.log('\nCompass');
p = await open('compass');
await p.click('#manual'); await p.waitForTimeout(400);
await p.evaluate(() => { const s = document.getElementById('slider'); s.value = 90; s.dispatchEvent(new Event('input', { bubbles: true })); });
await p.waitForTimeout(2200);
ok(/90 degrees/.test(await p.getAttribute('#dial', 'aria-label') || ''), 'dial label follows the heading: "' + await p.getAttribute('#dial', 'aria-label') + '"');
ok(/East/.test(await p.getAttribute('#slider', 'aria-valuetext') || ''), 'manual slider speaks its value: "' + await p.getAttribute('#slider', 'aria-valuetext') + '"');
const said = await p.evaluate(() => [...document.querySelectorAll('[aria-live]')].map(e => e.textContent).join(' | '));
ok(/Facing East, 90 degrees/.test(said), 'heading is spoken once it settles: "' + said.match(/Facing East[^|]*/)?.[0] + '"');
console.log('\nCyber Rush');
p = await open('cyber-rush', 900, 700);
const gl = await p.evaluate(() => !!document.querySelector('#gl canvas'));
if (!gl) { console.log('  SKIP WebGL / 3D engine not available in this environment (it loads from a CDN)'); skip++; }
else {
  ok(/keyboard/.test(await p.getAttribute('#gl', 'aria-label')), 'game view has a text description with the controls');
  await p.focus('#b-start'); await p.keyboard.press('Enter'); await p.waitForTimeout(1200);
  const say = () => p.textContent('#srlive');
  ok(/Run started.*Space boosts/.test(await say()), 'run start is announced with the controls: "' + (await say()).slice(0, 60) + '…"');
  await p.keyboard.press('KeyP'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => document.activeElement.id) === 'b-resume' && /Paused/.test(await say()), 'pausing announces it and focuses Resume');
  await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  ok(/Resumed/.test(await say()), 'resuming is announced');
}
await b.close(); srv.close();
console.log(bad ? bad + ' check(s) FAILED' : 'games accessibility checks passed' + (skip ? ' (' + skip + ' skipped)' : '')); process.exit(bad ? 1 : 0);
