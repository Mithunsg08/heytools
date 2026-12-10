#!/usr/bin/env node
// Builds device-test/index.html from DEVICE_TESTING.md so the checklist and the page can never drift apart.
// The page runs on the phone being tested: tap Pass / Fail / Not tested per line, add a note, copy the report or open it as a GitHub issue.
// Usage: node scripts/build-device-test.mjs          (write)    node scripts/build-device-test.mjs --check   (CI: fail if stale)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const md = fs.readFileSync(path.join(root, 'DEVICE_TESTING.md'), 'utf8');
const rows = md.split('\n').filter((l) => /^\|/.test(l) && !/^\|\s*(Area|---)/.test(l)).map((l) => l.split('|').slice(1, -1).map((c) => c.trim())).filter((c) => c.length === 2);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>HeyTools device test</title>
<style>
:root{color-scheme:light dark;--bg:#fff;--ink:#0a0a0c;--muted:#5b5b63;--line:#d8d8de;--panel:#f6f6f8;--blue:#0066cc;--ok:#1a7431;--bad:#c4001a}
@media(prefers-color-scheme:dark){:root{--bg:#000;--ink:#f5f5f7;--muted:#a1a1a8;--line:#2a2a2e;--panel:#0b0b0d;--blue:#0a84ff;--ok:#30d158;--bad:#ff6a5f}}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:720px;margin:0 auto;padding:20px 16px 90px}h1{font-size:1.6rem;margin:.2em 0}p{color:var(--muted)}
.dev{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:12px 14px;font-size:.9rem;white-space:pre-wrap;word-break:break-word}
.row{border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin:12px 0}.row h2{font-size:1rem;margin:0 0 4px}.row p{margin:0 0 10px;font-size:.92rem}
.opts{display:flex;gap:8px;flex-wrap:wrap}.opts label{position:relative}.opts input{position:absolute;opacity:0;inset:0}.opts span{display:inline-block;min-height:44px;line-height:44px;padding:0 16px;border:1px solid var(--line);border-radius:99px;font-weight:600;font-size:.9rem}
.opts input:checked+span.p{background:var(--ok);color:#fff;border-color:var(--ok)}.opts input:checked+span.f{background:var(--bad);color:#fff;border-color:var(--bad)}.opts input:checked+span.n{background:var(--ink);color:var(--bg)}
.opts input:focus-visible+span{outline:3px solid var(--blue);outline-offset:2px}
input.note{width:100%;box-sizing:border-box;min-height:44px;margin-top:10px;padding:8px 12px;border:1px solid var(--line);border-radius:12px;background:var(--bg);color:var(--ink);font:inherit}
.bar{position:fixed;left:0;right:0;bottom:0;background:var(--bg);border-top:1px solid var(--line);padding:10px 16px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
button,a.b{min-height:44px;padding:0 18px;border-radius:99px;border:1px solid var(--line);background:var(--blue);color:#fff;font:600 .95rem inherit;font-family:inherit;text-decoration:none;display:inline-flex;align-items:center;cursor:pointer}button.g{background:var(--bg);color:var(--ink)}
</style></head><body><main>
<h1>HeyTools device test</h1>
<p>Open this page on the phone you are testing, ideally inside the HeyTools app. Do each test from the list, then mark it. Your answers stay on this phone until you copy them.</p>
<div class="dev" id="dev" aria-label="Device details">Detecting device...</div>
<div id="list">
${rows.map(([area, test], i) => `<section class="row" data-i="${i}"><h2>${esc(area)}</h2><p>${esc(test)}</p><div class="opts" role="radiogroup" aria-label="${esc(area)} result"><label><input type="radio" name="r${i}" value="pass"><span class="p">Pass</span></label><label><input type="radio" name="r${i}" value="fail"><span class="f">Fail</span></label><label><input type="radio" name="r${i}" value="skip"><span class="n">Not tested</span></label></div><input class="note" type="text" aria-label="Note for ${esc(area)}" placeholder="What happened? (optional)" maxlength="200"></section>`).join('\n')}
</div>
<p id="sum" role="status"></p>
</main>
<div class="bar"><button id="copy" type="button">Copy report</button><a class="b" id="issue" href="#" target="_blank" rel="noopener">Open as GitHub issue</a><button class="g" id="clear" type="button">Start over</button></div>
<script>
(function(){var KEY='heytools.devicetest.v1',rows=[].slice.call(document.querySelectorAll('.row')),st={};
try{st=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}
var info=function(){var ua=navigator.userAgent,a=/Android ([\\d.]+)/.exec(ua),m=/;\\s*([^;)]+)\\s+Build/.exec(ua);return ['Date: '+new Date().toISOString().slice(0,10),'Android: '+(a?a[1]:'not Android'),'Device: '+(m?m[1]:'unknown (the browser hides it)'),'Screen: '+screen.width+'x'+screen.height+' @'+(window.devicePixelRatio||1)+'x','In the app: '+(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform()?'yes':'no (browser)'),'Page: '+location.origin].join('\\n')};
document.getElementById('dev').textContent=info();
rows.forEach(function(r,i){var s=st[i]||{};if(s.r){var el=r.querySelector('input[value='+s.r+']');if(el)el.checked=true}r.querySelector('.note').value=s.n||'';
r.addEventListener('change',save);r.addEventListener('input',save)});
function save(){rows.forEach(function(r,i){var c=r.querySelector('input:checked');st[i]={r:c?c.value:'',n:r.querySelector('.note').value}});try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}sum()}
function sum(){var p=0,f=0,n=0;rows.forEach(function(r,i){var v=(st[i]||{}).r;if(v==='pass')p++;else if(v==='fail')f++;else if(v==='skip')n++});document.getElementById('sum').textContent=p+' pass, '+f+' fail, '+n+' not tested, '+(rows.length-p-f-n)+' left'}
function report(){var out=['## HeyTools device test','',info(),'','| Area | Result | Note |','|---|---|---|'];rows.forEach(function(r,i){var s=st[i]||{};var v={pass:'Pass',fail:'FAIL',skip:'Not tested'}[s.r]||'Not answered';out.push('| '+r.querySelector('h2').textContent+' | '+v+' | '+(s.n||'').replace(/\\|/g,'/')+' |')});return out.join('\\n')}
document.getElementById('copy').onclick=function(){var t=report(),b=this;(navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(t):Promise.reject()).then(function(){b.textContent='Copied'},function(){window.prompt('Copy this report',t)});setTimeout(function(){b.textContent='Copy report'},1800)};
document.getElementById('issue').onclick=function(){this.href='https://github.com/Mithunsg08/heytools/issues/new?title='+encodeURIComponent('Device test: '+(/;\\s*([^;)]+)\\s+Build/.exec(navigator.userAgent)||[0,'phone'])[1])+'&body='+encodeURIComponent(report().slice(0,6000))};
document.getElementById('clear').onclick=function(){if(!confirm('Clear all answers on this page?'))return;st={};try{localStorage.removeItem(KEY)}catch(e){}rows.forEach(function(r){r.querySelectorAll('input').forEach(function(i){if(i.type==='radio')i.checked=false;else i.value=''})});sum()};
save();})();
</script></body></html>
`;
const out = path.join(root, 'device-test/index.html');
if (process.argv.includes('--check')) { const have = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : ''; if (have !== html) { console.error('FAIL: device-test/index.html is out of date with DEVICE_TESTING.md. Run: node scripts/build-device-test.mjs'); process.exit(1); } console.log('PASS: device-test page matches DEVICE_TESTING.md (' + rows.length + ' tests)'); }
else { fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, html); console.log('Built device-test/index.html with ' + rows.length + ' tests'); }
