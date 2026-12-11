#!/usr/bin/env node
// The shared reminder control inside the real tools: presets, custom h:mm, start mode, alarm style off by default, saved choices.
import { chromium, startServer } from './_test-lib.mjs';
const srv = await startServer(); const b = await chromium.launch(); let failed = 0;
const ok = (c, m) => { console.log((c ? '  PASS ' : '  FAIL ') + m); if (!c) failed++; };
const ctx = await b.newContext({ viewport: { width: 393, height: 852 }, serviceWorkers: 'block' });
await ctx.addInitScript(() => { try { localStorage.setItem('heytools.onboarded.v1', 'true'); } catch (e) {} });
for (const [tool, group] of [['habit-tracker', 'habit'], ['water-tracker', 'water'], ['breathing', 'breathe'], ['notes-to-do-list', 'notes']]) {
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(srv.base + tool + '/'); await p.waitForTimeout(900);
  const host = p.locator('#remind');
  ok(await host.locator('.hr-sw').first().count() === 1, tool + ': the reminder control is on the page');
  const wasOn = (await host.locator('.hr-sw').first().getAttribute('aria-checked')) === 'true';
  if (!wasOn) await host.locator('.hr-sw').first().click({ force: true });
  await p.waitForTimeout(200);
  const labels = await host.locator('[data-m]').allTextContents();
  ok(['Every 5 min', 'Every 10 min', 'Every 20 min', 'Every 30 min', 'Custom'].every((l) => labels.includes(l)), tool + ': 5, 10, 20, 30 min and Custom are offered');
  const alarm = host.locator('.hr-alarm .hr-sw');
  ok((await alarm.getAttribute('aria-checked')) === 'false', tool + ': "Ring like an alarm" is off by default');
  if (tool === 'water-tracker' || tool === 'breathing') {
    await host.locator('[data-m=custom]').click(); await p.waitForTimeout(100);
    await host.locator('input[type=number]').nth(0).fill('1'); await host.locator('input[type=number]').nth(0).dispatchEvent('change');
    await host.locator('input[type=number]').nth(1).fill('3'); await host.locator('input[type=number]').nth(1).dispatchEvent('change'); await p.waitForTimeout(200);
    ok(/1 h 03 min/.test(await host.locator('.hr-msg').textContent()), tool + ': a custom 1 h 03 min interval is described');
    await alarm.click({ force: true }); await p.waitForTimeout(200);
    ok(/Rings like an alarm/.test(await host.locator('.hr-msg').textContent()), tool + ': turning alarm style on is reflected');
    const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('heytools.remind.v1')));
    ok(saved[group] && saved[group].alarm === true && saved[group].mode === 'custom' && saved[group].cM === 3, tool + ': the choice is saved');
    await p.reload(); await p.waitForTimeout(900);
    ok((await p.locator('#remind .hr-alarm .hr-sw').getAttribute('aria-checked')) === 'true', tool + ': the choice survives a reload');
  }
  ok(errs.length === 0, tool + ': no page errors ' + errs.join('|'));
  await p.close();
}
{
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(srv.base + 'alarm-clock/'); await p.waitForTimeout(900);
  await p.click('#add'); await p.waitForTimeout(200);
  const labels = await p.locator('#fEvery button').allTextContents();
  ok(['Off', '5 min', '10 min', '30 min', 'Every hour', 'Custom'].every((l) => labels.includes(l)), 'alarm clock: interval choices are offered');
  await p.locator('#fEvery button', { hasText: 'Custom' }).click();
  await p.fill('#fCH', '1'); await p.fill('#fCM', '3'); await p.dispatchEvent('#fCM', 'change');
  await p.locator('#fStartMode button', { hasText: 'From now' }).click();
  ok(/1 h 03 min/.test(await p.textContent('#fEveryHint')), 'alarm clock: custom 1 h 03 min is described');
  await p.fill('#fLabel', 'Stretch'); await p.click('#sSave'); await p.waitForTimeout(500);
  const row = await p.textContent('#list');
  ok(/Every 1 h 03 min/.test(row) && /Stretch/.test(row), 'alarm clock: the interval alarm is listed as "Every 1 h 03 min"');
  await p.click('#add'); await p.waitForTimeout(200);
  await p.locator('#fEvery button', { hasText: 'Every hour' }).click(); await p.fill('#fTime', '17:00'); await p.fill('#fStop', '21:00');
  await p.locator('#fStartMode button', { hasText: 'At the time above' }).click(); await p.click('#sSave'); await p.waitForTimeout(500);
  ok(/Every hour, 5:00 ?PM to 9:00 ?PM/i.test(await p.textContent('#list')), 'alarm clock: "every hour from 5 pm" is listed with its window');
  ok(errs.length === 0, 'alarm clock: no page errors ' + errs.join('|'));
  await p.close();
}
await b.close(); srv.close(); process.exit(failed ? 1 : 0);
