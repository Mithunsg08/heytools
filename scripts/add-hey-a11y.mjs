// Idempotent: adds the shared accessibility layer to every web tool page:
//   <link rel="stylesheet" href="../hey-a11y.css">  right after hey-skin.css (or as the last head element)
//   <script src="../hey-a11y.js" defer></script>     as the last head element
// Also removes the 0.8/0.85 opacity from the generated "More free tools" footer, which dropped its link contrast below 4.5:1.
import fs from 'node:fs';
import path from 'node:path';
import { root, webTools } from './_test-lib.mjs';
const LINK = '<link rel="stylesheet" href="../hey-a11y.css">';
const SCRIPT = '<script src="../hey-a11y.js" defer></script>';
let n = 0;
for (const t of webTools()) {
  const f = path.join(root, t.id, 'index.html');
  let h = fs.readFileSync(f, 'utf8'), o = h;
  h = h.replace(/<link rel="stylesheet" href="\.\.\/hey-a11y\.css">\n?/g, '').replace(/<script src="\.\.\/hey-a11y\.js" defer><\/script>\n?/g, '');
  if (!/<\/head>/i.test(h)) { console.log('NO </head>', t.id); continue; }
  h = h.replace(/<\/head>/i, LINK + '\n' + SCRIPT + '\n</head>');
  h = h.replace(/(<(?:footer|nav) class="hey-related"[^>]*?);?opacity:\.8\d?(?=["';])/g, '$1');
  if (h !== o) { fs.writeFileSync(f, h); n++; }
}
console.log('updated', n);
