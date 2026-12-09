#!/usr/bin/env node
// Alarm Clock custom tones: add your own sound, select it, keep it after reload, ring with it, copy it to the app, remove it.
// Usage: NODE_PATH=$(npm root -g):/opt/npm-tools/node_modules node scripts/test-alarm-custom-tone.mjs
import { chromium, startServer } from './_test-lib.mjs';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const srv = await startServer(); const b = await chromium.launch(); let failed = 0;
const ok = (c, m) => { console.log((c ? '  PASS ' : '  FAIL ') + m); if (!c) failed++; };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tone-')); const wav = path.join(dir, 'Morning_birds.wav'), bad = path.join(dir, 'broken.mp3');
const n = 22050, buf = Buffer.alloc(44 + n * 2); buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(22050, 24); buf.writeUInt32LE(44100, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(12000 * Math.sin(2 * Math.PI * 660 * i / 22050)), 44 + i * 2);
fs.writeFileSync(wav, buf); fs.writeFileSync(bad, Buffer.from('this is not audio'.repeat(40)));
const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { window.__saved = []; window.__deleted = []; window.HeyNative = { isNative: true, hasToneFiles: true, saveAlarmTone: async (id, blob) => { window.__saved.push([id, blob.size]); }, deleteAlarmTone: async id => { window.__deleted.push(id); } }; });
await p.goto(srv.base + 'alarm-clock/'); await p.waitForTimeout(600);
await p.click('#add'); await p.waitForTimeout(300);
ok(await p.isVisible('#fAddTone'), 'editor offers "Add your own tone"');
await p.setInputFiles('#fToneFile', bad); await p.waitForTimeout(800);
ok(/not a sound|cannot play|could not/i.test(await p.textContent('#fToneNote')), 'a file that is not audio is refused with a clear message (' + (await p.textContent('#fToneNote')) + ')');
await p.setInputFiles('#fToneFile', wav); await p.waitForTimeout(1000);
const rowTxt = await p.evaluate(() => [...document.querySelectorAll('#fTones .tone label')].map(l => l.textContent));
ok(rowTxt[0] === 'Morning birds', 'the tone appears first as "Morning birds" (' + rowTxt[0] + ')');
ok(await p.evaluate(() => document.querySelector('#fTones input[type=radio]:checked').value.startsWith('custom_')), 'it is selected');
ok((await p.evaluate(() => window.__saved)).length === 1, 'a copy is handed to the Android app for when the app is closed');
await p.fill('#fLabel', 'Wake up'); await p.click('#sSave'); await p.waitForTimeout(500);
ok(/Morning birds/.test(await p.textContent('body')), 'the alarm list shows the custom tone name');
await p.reload(); await p.waitForTimeout(900);
ok(/Morning birds/.test(await p.textContent('body')), 'the tone and the alarm are still there after reloading');
const stored = await p.evaluate(() => JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => /alarm/i.test(k) && /tone/.test(localStorage.getItem(k) || '')) || '')).map(a => a.tone));
ok(stored[0] && stored[0].startsWith('custom_'), 'the alarm stores the custom tone id');
ok(await p.evaluate(() => { const stop = HeyTones.play(HeyTones.custom.list()[0].id, { loop: true }); const ok = typeof stop === 'function'; stop(); return ok; }), 'HeyTones.play can ring with it');
// remove: alarm falls back to Classic
await p.click('.alarm .meta, .item, [data-id]', { timeout: 1500 }).catch(() => {}); 
await p.evaluate(() => document.getElementById('add').click()); await p.waitForTimeout(300);
await p.click('#fTones .rm'); await p.waitForTimeout(600);
ok(!(await p.evaluate(() => HeyTones.custom.list().length)), 'removing the tone deletes it');
ok((await p.evaluate(() => window.__deleted)).length === 1, 'and removes the copy in the Android app');
ok(/Classic/.test(await p.evaluate(() => document.body.innerText)), 'alarms that used it fall back to Classic');
ok(errs.length === 0, 'no page errors ' + errs.join('|'));
await b.close(); srv.close(); fs.rmSync(dir, { recursive: true, force: true });
console.log(failed ? failed + ' FAILED' : 'custom tone checks passed'); process.exit(failed ? 1 : 0);
