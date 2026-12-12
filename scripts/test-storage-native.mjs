#!/usr/bin/env node
// Storage Analyzer in the Android app: permission prompt, full-access scan, duplicate hashing, delete (mocked native bridge).
// Usage: NODE_PATH=$(npm root -g):/opt/npm-tools/node_modules node scripts/test-storage-native.mjs
import { chromium, startServer } from './_test-lib.mjs';
const srv = await startServer(); const b = await chromium.launch(); let failed = 0;
const ok = (c, m) => { console.log((c ? '  PASS ' : '  FAIL ') + m); if (!c) failed++; };
const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => {
  const R = '/storage/emulated/0', dup = 'aGVsbG8gd29ybGQ=';
  const tree = { [R]: [['Download', 1], ['DCIM', 1], ['x.txt', 0, 11]], [R + '/Download']: [['a.bin', 0, 11], ['sub', 1]], [R + '/Download/sub']: [['b.bin', 0, 11]], [R + '/DCIM']: [] };
  window.__granted = false; window.__calls = []; window.__deleted = [];
  window.HeyNative = { isNative: true, hasStorage: true,
    storageStatus: async () => ({ supported: true, granted: window.__granted, root: R, total: 128e9, free: 28e9 }),
    storageRequestAll: async () => { window.__calls.push('request'); },
    storageListDir: async path => { if (!window.__granted || !tree[path]) throw new Error('nope'); return { entries: tree[path].map(([n, d, s]) => ({ n, d: !!d, s: s || 0, m: 1700000000000 })) }; },
    storageScan: (root, onBatch) => new Promise(res => { const out = []; const walk = d => (tree[d] || []).forEach(([n, isDir, sz]) => { if (isDir) walk(d + '/' + n); else out.push([d + '/' + n, sz || 0, 1700000000000]); }); walk(root); setTimeout(() => { onBatch({ entries: out.slice(0, 2), dir: root + '/Download', files: 2 }); onBatch({ entries: out.slice(2), dir: root, files: out.length }); res({ files: out.length, skipped: 0, cancelled: false }); }, 50); }),
    storageScanCancel: async () => {},
    storageRead: async () => ({ data: dup }),
    storageHash: async (path, mode) => { window.__calls.push('hash:' + mode); return { h: (path.endsWith('x.txt') && mode === 'quick' ? 'other-' : 'same-') + mode }; },
    startWork: () => { window.__calls.push('work'); }, stopWork: () => { window.__calls.push('workstop'); },
    storageDelete: async path => { window.__deleted.push(path); } };
});
await p.goto(srv.base + 'storage-analyzer/'); await p.waitForTimeout(700);
ok(await p.isVisible('#natPanel'), 'full-access panel shows in the app');
ok(/Allow full access/.test(await p.textContent('#natChips')), 'asks to allow full access first');
await p.click('#natChips button'); await p.waitForTimeout(200);
ok((await p.evaluate(() => window.__calls)).includes('request'), 'opens the Android settings request');
await p.evaluate(() => { window.__granted = true; }); await p.evaluate(() => window.dispatchEvent(new Event('focus'))); await p.waitForTimeout(800);
ok(/Full access is on/.test(await p.textContent('#natMsg')), 'detects access after coming back');
const chips = (await p.textContent('#natChips')); ok(/Whole phone/.test(chips) && /Download/.test(chips) && !/Music/.test(chips), 'offers Whole phone and only folders that exist');
await p.click('#pickDir'); await p.waitForTimeout(300);
await p.click('#natChips button:has-text("Whole phone")'); await p.waitForTimeout(3000);
ok(await p.evaluate(() => !document.getElementById('results').classList.contains('hidden')), 'scan finishes and shows results');
ok(/3 files/.test(await p.evaluate(() => document.body.innerText)), 'finds all 3 files (including nested)');
ok(/Why this is smaller than Android/.test(await p.evaluate(() => document.body.innerText)), 'explains the gap to Android\'s own storage screen');
await p.click('[role=tab]:has-text("Largest"), button:has-text("Largest")'); await p.waitForTimeout(300);
await p.click('button:has-text("Preview")'); await p.waitForTimeout(300);
ok(await p.evaluate(() => !!document.getElementById('pvDlg') && document.getElementById('pvDlg').open), 'Preview opens for a file before deleting it');
await p.click('#pvDlg button:has-text("Close")'); await p.waitForTimeout(150);

await p.click('[role=tab]:has-text("Duplicates"), button:has-text("Duplicates")'); await p.waitForTimeout(400);
await p.click('button:has-text("Find duplicates")'); await p.waitForFunction(() => /2 copies/.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {});
const calls = await p.evaluate(() => window.__calls);
ok(/2 copies/.test(await p.evaluate(() => document.body.innerText)), 'duplicates found with the native hasher (2 copies)');
ok(calls.includes('hash:quick') && calls.includes('hash:full'), 'quick check first, full hash only for the survivors');
ok(calls.filter(c => c === 'hash:full').length === 2, 'the file that failed the quick check is not read in full');
ok(calls.includes('work') && calls.includes('workstop'), 'app is kept alive while checking, then released');
ok(errs.length === 0, 'no page errors ' + errs.join('|'));
await b.close(); srv.close();
console.log(failed ? failed + ' FAILED' : 'storage native checks passed'); process.exit(failed ? 1 : 0);
