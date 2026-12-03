// Idempotent: adds <link href="../hey-skin.css"> as the last head element of every web tool and tags <html data-hey-tool="id">.
import fs from 'node:fs';
import path from 'node:path';
import { root, webTools } from './_test-lib.mjs';
const LINK = '<link rel="stylesheet" href="../hey-skin.css">';
let n = 0;
for (const t of webTools()) {
  const f = path.join(root, t.id, 'index.html');
  let h = fs.readFileSync(f, 'utf8'), o = h;
  h = h.replace(/<link rel="stylesheet" href="\.\.\/hey-skin\.css">\n?/g, '');
  if (!/<\/head>/i.test(h)) { console.log('NO </head>', t.id); continue; }
  h = h.replace(/<\/head>/i, LINK + '\n</head>');
  if (!/<html[^>]*data-hey-tool=/.test(h)) h = h.replace(/<html\b/i, '<html data-hey-tool="' + t.id + '"');
  if (h !== o) { fs.writeFileSync(f, h); n++; }
}
console.log('updated', n);
