#!/usr/bin/env node
// The device-test page: answers are saved, survive a reload, produce a Markdown report and a prefilled issue link.
import { chromium, startServer } from './_test-lib.mjs';
const srv = await startServer(); const b = await chromium.launch(); let failed = 0;
const ok = (c, m) => { console.log((c ? '  PASS ' : '  FAIL ') + m); if (!c) failed++; };
const ctx = await b.newContext({ viewport: { width: 393, height: 852 }, serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(srv.base + 'device-test/'); await p.waitForTimeout(300);
const n = await p.locator('.row').count(); ok(n >= 15, n + ' tests are listed');
await p.locator('.row').nth(0).locator('input[value=pass]').evaluate((e) => { e.checked = true; e.dispatchEvent(new Event('change', { bubbles: true })); }); await p.waitForTimeout(150);
await p.locator('.row').nth(1).locator('input[value=fail]').evaluate((e) => { e.checked = true; e.dispatchEvent(new Event('change', { bubbles: true })); }); await p.waitForTimeout(150);
await p.locator('.row').nth(1).locator('.note').fill('rang late | by 2 min');
ok(/1 pass, 1 fail/.test(await p.textContent('#sum')), 'the summary counts answers');
await p.reload(); await p.waitForTimeout(300);
ok(await p.locator('.row').nth(0).locator('input[value=pass]').isChecked() && (await p.locator('.row').nth(1).locator('.note').inputValue()).includes('rang late'), 'answers and notes survive a reload');
await p.click('#copy'); await p.waitForTimeout(300);
const clip = await p.evaluate(() => navigator.clipboard.readText());
ok(/## HeyTools device test/.test(clip) && /\| FAIL \| rang late \/ by 2 min \|/.test(clip) && /Pass/.test(clip), 'the copied report is a Markdown table with the note (pipe characters removed)');
await p.evaluate(() => document.getElementById('issue').dispatchEvent(new MouseEvent('click', { bubbles: true })));
ok(/issues\/new\?title=.*&body=.*FAIL/.test(await p.getAttribute('#issue', 'href')), 'the issue link is prefilled with the report');
p.on('dialog', (d) => d.accept()); await p.click('#clear'); await p.waitForTimeout(200);
ok(/0 pass, 0 fail/.test(await p.textContent('#sum')), 'Start over clears everything');
ok(errs.length === 0, 'no page errors ' + errs.join('|'));
await b.close(); srv.close(); process.exit(failed ? 1 : 0);
