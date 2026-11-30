#!/usr/bin/env node
// Per-tool load benchmark with 4x CPU throttling (rough low-end-phone simulation).
// Measures DOMContentLoaded, load, JS heap (CDP Performance.getMetrics, falls back to performance.memory) and transferred bytes.
// Prints a table, writes benchmarks/latest.json. Tools over budget are FLAGGED; the script never fails CI for that
// (exit 1 only if the harness itself breaks, e.g. a tool page cannot be opened at all).
// Usage: NODE_PATH=$(npm root -g):/opt/npm-tools/node_modules node scripts/benchmark.mjs [toolId ...]
// Env: HEYTOOLS_BASE_URL (running server), BENCH_CPU_THROTTLE (default 4), BENCH_RUNS (default 3, median), BENCH_BUDGET_LOAD_MS (3000), BENCH_BUDGET_BYTES (3145728).
import fs from 'node:fs';
import path from 'node:path';
import { chromium, root, webTools, startServer, externalHost } from './_test-lib.mjs';

const CPU = Number(process.env.BENCH_CPU_THROTTLE || 4);
const RUNS = Math.max(1, Number(process.env.BENCH_RUNS || 3));
const BUDGET = { loadMs: Number(process.env.BENCH_BUDGET_LOAD_MS || 3000), bytes: Number(process.env.BENCH_BUDGET_BYTES || 3 * 1024 * 1024) };
const only = process.argv.slice(2);
const tools = webTools().filter(t => !only.length || only.includes(t.id));
const median = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const mb = b => (b / 1048576).toFixed(2);

const server = await startServer();
const browser = await chromium.launch({ headless: true, args: ['--enable-precise-memory-info'] });
const results = []; const broken = [];

async function once(tool) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, serviceWorkers: 'block', permissions: [] });
  const page = await ctx.newPage();
  await page.route('**/*', r => externalHost(r.request().url()) ? r.abort('blockedbyclient') : r.continue()); // no real internet: deterministic
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Performance.enable');
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  let bytes = 0, requests = 0, errors = 0;
  cdp.on('Network.loadingFinished', e => { bytes += e.encodedDataLength || 0; requests++; });
  page.on('pageerror', () => errors++);
  const res = await page.goto(server.base + tool.id + '/index.html', { waitUntil: 'load', timeout: 60000 });
  if (!res || !res.ok()) throw new Error('HTTP ' + (res && res.status()));
  await page.waitForTimeout(800); // let init code and late allocations settle
  const nav = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return { dcl: n.domContentLoadedEventEnd, load: n.loadEventEnd }; });
  const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]));
  let heap = m.JSHeapUsedSize;
  if (!heap) heap = await page.evaluate(() => performance.memory && performance.memory.usedJSHeapSize || 0);
  await ctx.close();
  return { dcl: nav.dcl, load: nav.load, heap, bytes, requests, errors };
}

for (const tool of tools) {
  try {
    await once(tool).catch(() => {}); // warm-up: JIT/disk cache so the measured runs are comparable
    const runs = []; for (let i = 0; i < RUNS; i++) runs.push(await once(tool));
    const r = {
      id: tool.id, net: tool.net,
      dclMs: Math.round(median(runs.map(x => x.dcl))), loadMs: Math.round(median(runs.map(x => x.load))),
      heapBytes: Math.round(median(runs.map(x => x.heap))), transferredBytes: Math.round(median(runs.map(x => x.bytes))),
      requests: runs[0].requests, pageErrors: runs[0].errors, flags: [],
    };
    if (r.loadMs > BUDGET.loadMs) r.flags.push('load > ' + BUDGET.loadMs + 'ms');
    if (r.transferredBytes > BUDGET.bytes) r.flags.push('transfer > ' + mb(BUDGET.bytes) + 'MB');
    results.push(r);
  } catch (e) { broken.push(tool.id + ': ' + e.message.split('\n')[0]); }
}
await browser.close(); server.close();

results.sort((a, b) => b.loadMs - a.loadMs);
const w = Math.max(4, ...results.map(r => r.id.length));
console.log('\nCPU throttle ' + CPU + 'x, median of ' + RUNS + ' runs, 390x800, cache disabled, localhost (transfer is uncompressed size)');
console.log('tool'.padEnd(w) + '  DCL ms  load ms  heap MB  transfer MB  reqs  flags');
for (const r of results) console.log(r.id.padEnd(w) + '  ' + String(r.dclMs).padStart(6) + '  ' + String(r.loadMs).padStart(7) + '  ' + mb(r.heapBytes).padStart(7) + '  ' + mb(r.transferredBytes).padStart(11) + '  ' + String(r.requests).padStart(4) + '  ' + (r.flags.length ? 'OVER BUDGET: ' + r.flags.join(', ') : ''));
const flagged = results.filter(r => r.flags.length);
console.log('\n' + flagged.length + ' of ' + results.length + ' tools over budget (load > ' + BUDGET.loadMs + 'ms throttled or transfer > ' + mb(BUDGET.bytes) + 'MB). Informational only, CI is not failed.');
if (broken.length) console.error('\nCould not benchmark:\n- ' + broken.join('\n- '));

fs.mkdirSync(path.join(root, 'benchmarks'), { recursive: true });
fs.writeFileSync(path.join(root, 'benchmarks/latest.json'), JSON.stringify({
  generatedAt: new Date().toISOString(), cpuThrottle: CPU, runs: RUNS, budget: BUDGET,
  note: 'Headless Chromium on a dev machine/CI runner with CPU throttling. Not real-device numbers.',
  node: process.version, results: results.sort((a, b) => a.id.localeCompare(b.id)), flagged: flagged.map(r => r.id), broken,
}, null, 2) + '\n');
console.log('Wrote benchmarks/latest.json');
process.exit(broken.length ? 1 : 0);
