#!/usr/bin/env node
// One command for contributors: runs every fast check, then (with --browser) the Playwright tests.
//   node scripts/run-all-checks.mjs            static + unit checks (about a minute)
//   node scripts/run-all-checks.mjs --browser  also the browser tests (needs Playwright + Chromium)
// Prints a table and exits 1 if anything failed. The same list runs in CI (.github/workflows/quality.yml).
import { spawnSync } from 'node:child_process'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STATIC = ['validate-repo.js', 'sync-version.js --check', 'check-bridge.mjs', 'build-device-test.mjs --check', 'check-js-syntax.mjs', 'audit-storage.js', 'security-check.js', 'test-notifications.js', 'test-remind-plan.js', 'test-heysecure.js', 'test-search.js', 'test-backup.js', 'sync-counts.js --check'];
const BROWSER = ['smoke-browser.mjs', 'test-all-tools.mjs', 'test-a11y-dialogs.mjs', 'test-a11y-games.mjs', 'test-a11y-calculator.mjs', 'test-geo-share.mjs', 'test-storage-native.mjs', 'test-clipboard.mjs', 'test-geo-capture.mjs', 'test-alarm-custom-tone.mjs', 'test-theme-font.mjs', 'test-error-log.mjs', 'test-remind-ui.mjs', 'test-display-size.mjs', 'test-doc-scanner.mjs', 'test-back-button.mjs', 'test-flow.mjs', 'test-device-page.mjs', 'test-reflow.mjs --tools', 'test-offline.mjs'];
const list = [...STATIC, ...(process.argv.includes('--browser') ? BROWSER : [])];
const rows = []; let failed = 0;
for (const item of list) {
  const [file, ...args] = item.split(' '); const t = Date.now();
  const r = spawnSync(process.execPath, [path.join(root, 'scripts', file), ...args], { cwd: root, encoding: 'utf8', timeout: 15 * 60 * 1000 });
  const ok = r.status === 0; if (!ok) { failed++; process.stdout.write((r.stdout || '').split('\n').slice(-15).join('\n') + '\n' + (r.stderr || '').split('\n').slice(-10).join('\n') + '\n'); }
  rows.push([ok ? 'PASS' : 'FAIL', item, ((Date.now() - t) / 1000).toFixed(1) + 's']);
}
console.log('\n' + rows.map((r) => r[0].padEnd(5) + r[1].padEnd(34) + r[2]).join('\n'));
console.log(failed ? `\n${failed} of ${rows.length} checks failed` : `\nAll ${rows.length} checks passed`);
process.exit(failed ? 1 : 0);
