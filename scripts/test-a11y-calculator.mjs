#!/usr/bin/env node
// What a screen-reader user hears in the Calculator: key names, current input, result, errors, angle mode.
// Reads the accessible name (Chromium accessibility tree) and the live-region text after each action.
import { chromium, startServer } from './_test-lib.mjs';
const srv = await startServer(); const b = await chromium.launch(); let bad = 0;
const ok = (c, m) => { console.log((c ? '  PASS ' : '  FAIL ') + m); if (!c) bad++; };
const p = await (await b.newContext({ viewport: { width: 390, height: 800 }, serviceWorkers: 'block' })).newPage();
await p.goto(srv.base + 'calculator/'); await p.waitForTimeout(700);
await p.evaluate(() => { const t = document.querySelector('[role=tab][aria-controls="p-calc"], #tab-calc'); t && t.click(); });
await p.waitForTimeout(300);
const heard = async () => { await p.waitForTimeout(150); return p.textContent('#c-sr'); };
const nameOf = async sel => (await p.locator(sel).first().ariaSnapshot()).replace(/^- /, '');
const keys = { '[data-k="÷"]': 'divide', '[data-k="×"]': 'times', '[data-k="−"]': 'minus', '[data-k="+"]': 'plus', '[data-k="("]': 'open bracket', '[data-k=")"]': 'close bracket', '[data-k="."]': 'decimal point', '[data-k="√("]': 'square root', '[data-k="π"]': 'pi', '[data-k="^"]': 'power', '[data-a="ac"]': 'all clear', '[data-a="del"]': 'Backspace', '[data-a="eq"]': 'Equals', '[data-k="7"]': '7' };
const miss = []; for (const [sel, want] of Object.entries(keys)) { const n = await nameOf('#p-calc ' + sel); if (!n.includes(want)) miss.push(sel + ' -> ' + n); }
ok(!miss.length, 'all ' + Object.keys(keys).length + ' sampled keys have spoken names' + (miss.length ? ': ' + miss.join(' ; ') : ''));
ok(await p.evaluate(() => [...document.querySelectorAll('#p-calc .key')].every(k => (k.getAttribute('aria-label') || k.textContent).trim().length)), 'no key is unnamed');
await p.click('#p-calc [data-k="7"]'); await p.click('#p-calc [data-k="×"]'); await p.click('#p-calc [data-k="6"]');
let h = await heard(); ok(/Expression 7 times 6, equals 42/.test(h), 'typing 7 × 6 speaks the input and running result: "' + h + '"');
await p.click('#p-calc [data-a="eq"]'); h = await heard();
ok(/Result 42/.test(h), 'pressing Equals speaks the result: "' + h + '"');
await p.click('#p-calc [data-a="ac"]'); h = await heard(); ok(/Cleared/.test(h), 'All clear says so: "' + h + '"');
await p.click('#p-calc [data-k="("]'); await p.click('#p-calc [data-a="eq"]'); h = await heard();
ok(/Check your expression/.test(h), 'an invalid expression is spoken as an error: "' + h + '"');
await p.click('#p-calc [data-a="ac"]');
const before = await nameOf('#deg'); await p.click('#deg'); h = await heard();
ok(/radians/.test(h) && /RAD/.test(await nameOf('#deg')) && before !== await nameOf('#deg'), 'DEG/RAD toggle names its mode and speaks the change: "' + h + '"');
await p.focus('#c-in'); await p.keyboard.type('2+3'); await p.keyboard.press('Enter'); h = await heard();
ok(/Result 5/.test(h) && await p.inputValue('#c-in') === '5', 'physical keyboard: typing 2+3 and Enter speaks "Result 5"');
await b.close(); srv.close();
console.log(bad ? bad + ' check(s) FAILED' : 'calculator screen-reader checks passed'); process.exit(bad ? 1 : 0);
