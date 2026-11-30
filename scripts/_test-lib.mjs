// Shared helpers for test-all-tools / test-offline / benchmark: registry loader + tiny static server.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function loadRegistry() {
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'app/tools.js'), 'utf8'), sandbox);
  return sandbox.window.HEY_TOOLS;
}
/** Every non-external, non-appOnly tool: these have a public <id>/index.html page. */
export const webTools = () => loadRegistry().filter(t => !t.external && !t.appOnly);

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.wasm': 'application/wasm', '.onnx': 'application/octet-stream', '.txt': 'text/plain', '.xml': 'application/xml', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.ico': 'image/x-icon' };

/** Serve the repo root on 127.0.0.1 (random port). Honors HEYTOOLS_BASE_URL by skipping the server. */
export function startServer() {
  if (process.env.HEYTOOLS_BASE_URL) return Promise.resolve({ base: process.env.HEYTOOLS_BASE_URL, close: () => {} });
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = path.join(root, p);
    if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
    try { if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html'); } catch {}
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); return res.end('not found'); }
      res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(data);
    });
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () =>
    resolve({ base: 'http://127.0.0.1:' + server.address().port + '/', close: () => server.close() })));
}

export const isLocalHost = h => h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || h === '::1';
export function externalHost(url) {
  try { const u = new URL(url); if (!/^https?:$|^wss?:$/.test(u.protocol)) return null; return isLocalHost(u.hostname) ? null : u.hostname; } catch { return null; }
}

// ESM ignores NODE_PATH, so load Playwright through CommonJS resolution (works with local or NODE_PATH installs).
import { createRequire } from 'node:module';
export const { chromium } = createRequire(import.meta.url)('playwright');
