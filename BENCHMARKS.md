# Benchmarks

`scripts/benchmark.mjs` measures how heavy every web tool is to open. It is a regression guard, not a substitute for testing on a real phone.

## Run it

```sh
npm install --no-save playwright && npx playwright install chromium   # once
NODE_PATH=$(npm root -g):/opt/npm-tools/node_modules node scripts/benchmark.mjs            # all tools (about 4 minutes)
NODE_PATH=$(npm root -g):/opt/npm-tools/node_modules node scripts/benchmark.mjs calculator # one or more tools
```

It serves the repo on localhost (or uses `HEYTOOLS_BASE_URL`), opens each tool page at 390x800 in headless Chromium with the HTTP cache disabled, the service worker blocked and external hosts blocked, and CDP CPU throttling of 4x. Each tool gets one warm-up load and then the median of 3 measured loads. It prints a table (slowest first) and writes `benchmarks/latest.json`.

| Column | Source |
| --- | --- |
| DCL ms / load ms | `performance.getEntriesByType('navigation')` (`domContentLoadedEventEnd`, `loadEventEnd`) |
| heap MB | CDP `Performance.getMetrics` `JSHeapUsedSize` about 0.8 s after load (falls back to `performance.memory`) |
| transfer MB | sum of CDP `Network.loadingFinished.encodedDataLength` (localhost serves uncompressed, so this is an upper bound of what GitHub Pages sends with gzip) |

Environment overrides: `BENCH_CPU_THROTTLE` (4), `BENCH_RUNS` (3), `BENCH_BUDGET_LOAD_MS` (3000), `BENCH_BUDGET_BYTES` (3145728), `HEYTOOLS_BASE_URL`.

## Budgets

| Budget | Limit |
| --- | --- |
| Load time with 4x CPU throttle | 3 s |
| Transferred bytes per tool | 3 MB |

A tool over either limit is marked `OVER BUDGET` in the table and listed in `flagged` in the JSON. This is informational: the script exits 0 and never fails CI for budgets (it exits 1 only if a tool page cannot be opened at all). Tools that deliberately load big assets on demand (ML models, WASM) should load them after first paint, not on page load, so they stay inside the budget.

## Offline test

`scripts/test-offline.mjs` checks every tool with `net: 'offline'`: all local files each page references are in the service worker precache lists, and with the browser switched offline every tool still renders without page errors. It runs in CI after the all-tools step.

## What a desktop run cannot tell you

Headless Chromium with CPU throttling approximates a slow CPU only. It does not capture a phone's thermal throttling, memory pressure, storage speed, radio, GPU or battery. Measure these on a real mid-range or low-end Android phone (see `DEVICE_TESTING.md`) and fill in the table below.

### Real-device results (fill in)

Device: ______  Android/iOS version: ______  Browser/app version: ______  Date: ______  Battery at start: ____%  Network: ______

| Tool | Cold start to usable (s) | Warm start (s) | Battery drain over 10 min active (%) | Battery drain over 10 min in background (%) | Peak memory (MB) | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| calculator | | | | | | |
| world-clock | | | | | | |
| recorder | | | | | | |
| music-player | | | | | | |
| video-player | | | | | | |
| cyber-rush | | | | | | |
| background-removal | | | | | | |
| (add rows) | | | | | | |

How to measure: cold start = force-stop the app/browser, tap the tool, stopwatch (or screen record at 60 fps) until it responds to input. Battery = full charge to 100%, screen at fixed brightness, airplane mode off, read Settings > Battery usage or `adb shell dumpsys batterystats` after the run. Peak memory = Chrome `chrome://inspect` Memory tab or `adb shell dumpsys meminfo <package>`.
