#!/usr/bin/env node
/* Generates the homepage (index.html) and the features page (features/index.html)
   from app/tools.js (the tool registry) + features-data.json (what each tool does) + screenshots/<id>.webp.
   Run: node scripts/build-site.js     Screenshots: node scripts/make-screenshots.js */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const BASE = 'https://mithunsg08.github.io/heytools';
const APK = 'https://github.com/Mithunsg08/heytools/releases/download/android-latest/HeyTools.apk';
const sandbox = { window: {} };
new Function('window', fs.readFileSync(path.join(root, 'app/tools.js'), 'utf8'))(sandbox.window);
const CATS = sandbox.window.HEY_CATS, ALL = sandbox.window.HEY_TOOLS;
const FD = JSON.parse(fs.readFileSync(path.join(root, 'features-data.json'), 'utf8'));
const FDET = JSON.parse(fs.readFileSync(path.join(root, 'features-detail.json'), 'utf8'));
const SPOL = JSON.parse(fs.readFileSync(path.join(root, 'storage-policy.json'), 'utf8'));
/* Measured size of the release APK (GitHub release asset android-latest, 9 Dec 2026): 21,902,935 bytes. Update when a release changes. */
const APK_BYTES = 21902935, APK_MB = Math.round(APK_BYTES / 1e6 * 10) / 10, CHECKED = '10 December 2026';
const local = ALL.filter((t) => !t.external && !t.appOnly);
const ext = ALL.filter((t) => t.external);
const guard = ALL.find((t) => t.appOnly);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const NET = { offline: ['Works offline', 'ok'], partial: ['Partly online', 'mid'], online: ['Needs internet', 'net'] };
const missing = local.filter((t) => !FD[t.id] || !fs.existsSync(path.join(root, 'screenshots', t.id + '.webp')));
if (missing.length) { console.error('Missing features/screenshot for: ' + missing.map((t) => t.id).join(', ')); process.exit(1); }
const N = local.length;

const FONT = `<style>@font-face{font-family:"Geist";src:url(%fonts%fonts/geist-latin-ext.woff2) format("woff2");font-weight:100 900;font-style:normal;font-display:swap;unicode-range:%EXT%}@font-face{font-family:"Geist";src:url(%fonts%fonts/geist-latin.woff2) format("woff2");font-weight:100 900;font-style:normal;font-display:swap;unicode-range:%LAT%}</style>`.replace('%EXT%', 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF').replace('%LAT%', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD');
/* Two themes only: pure white with black text, pure black with white text. data-theme is set before paint by THEME_INIT. */
const THEME_KEY = 'heytools.site.theme.v1';
const THEME_INIT = `<script>(function(){var d=document.documentElement,t=null;try{t=localStorage.getItem('${THEME_KEY}')}catch(e){}if(t!=='light'&&t!=='dark'){t=window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}d.setAttribute('data-theme',t);d.style.colorScheme=t}())</script>`;
const THEME_JS = `<script>(function(){var b=document.getElementById('themeBtn');if(!b)return;var d=document.documentElement;function cur(){return d.getAttribute('data-theme')==='dark'?'dark':'light'}function sync(){var t=cur();b.setAttribute('aria-label',t==='dark'?'Switch to white theme':'Switch to black theme');b.setAttribute('aria-pressed',t==='dark');var m=document.querySelectorAll('meta[name=theme-color]');for(var i=0;i<m.length;i++)m[i].setAttribute('content',t==='dark'?'#000000':'#ffffff')}b.addEventListener('click',function(){var t=cur()==='dark'?'light':'dark';d.setAttribute('data-theme',t);d.style.colorScheme=t;try{localStorage.setItem('${THEME_KEY}',t)}catch(e){}sync()});sync()}())</script>`;
const THEME_BTN = `<button class="tt" id="themeBtn" type="button" aria-label="Switch theme"><svg class="tt-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg><svg class="tt-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/></svg></button>`;
const CSS = `
:root{--bg:#fff;--ink:#000;--muted:#5f5f66;--line:rgba(0,0,0,.1);--hair:rgba(0,0,0,.08);--panel:#f6f6f8;--panel2:#ececf0;--blue:#0066cc;--blue2:#0057ad;--blue-ink:#fff;--tint:#f6f6f8;--ok:#1f7a35;--warn:#a04a00;--net:#c4001a;--r:16px;--btn-r:14px;--sf:"Geist",-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,system-ui,sans-serif;color-scheme:light}
:root[data-theme=dark]{--blue-ink:#000;--bg:#000;--ink:#fff;--muted:#a1a1a8;--line:rgba(255,255,255,.12);--hair:rgba(255,255,255,.08);--panel:#0b0b0d;--panel2:#141417;--blue:#0a84ff;--blue2:#409cff;--tint:#0b0b0d;--ok:#30d158;--warn:#ff9f0a;--net:#ff453a;color-scheme:dark}
@media (prefers-color-scheme:dark){:root:not([data-theme]){--blue-ink:#000;--bg:#000;--ink:#fff;--muted:#a1a1a8;--line:rgba(255,255,255,.12);--hair:rgba(255,255,255,.08);--panel:#0b0b0d;--panel2:#141417;--blue:#0a84ff;--blue2:#409cff;--tint:#0b0b0d;--ok:#30d158;--warn:#ff9f0a;--net:#ff453a;color-scheme:dark}}
*{box-sizing:border-box}html{scroll-behavior:smooth;-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:400 16px/1.55 var(--sf);letter-spacing:-.006em;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-rendering:optimizeLegibility;font-variant-numeric:tabular-nums;transition:background-color .2s,color .2s}
h1,h2,h3{font-family:var(--sf);line-height:1.1;margin:0;letter-spacing:-.02em;font-weight:600}
a{color:var(--blue);text-decoration:none}a:hover{text-decoration:underline}p a:not(.btn),.crumb a,footer .wrap>a{text-decoration:underline;text-underline-offset:2px}:focus-visible{outline:3px solid var(--blue);outline-offset:3px;border-radius:10px}
.wrap{max-width:1080px;margin:0 auto;padding:0 22px}
.skip{position:absolute;left:-999px}.skip:focus{left:12px;top:12px;background:#000;color:#fff;padding:8px 14px;border-radius:10px;z-index:99}
header.top{position:sticky;top:0;z-index:40;background:color-mix(in srgb,var(--bg) 80%,transparent);backdrop-filter:saturate(180%) blur(20px);-webkit-backdrop-filter:saturate(180%) blur(20px);border-bottom:1px solid var(--hair)}
.bar{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:60px}
.logo{font-weight:600;font-size:1.2rem;color:var(--ink);letter-spacing:-.02em}.logo:hover{text-decoration:none}.logo span{opacity:.55;margin-left:1px}
nav.m{display:flex;gap:4px;align-items:center}nav.m a{color:var(--ink);opacity:.72;font-size:.9rem;font-weight:500;padding:8px 14px;border-radius:99px;transition:background .15s,opacity .15s}nav.m a:hover,nav.m a[aria-current]{opacity:1;text-decoration:none;background:var(--panel)}
nav.m a.btn{opacity:1;background:var(--blue);color:var(--blue-ink);min-height:40px;padding:8px 18px;border:0;font-size:.88rem;border-radius:99px;margin-left:4px}
.tt{display:inline-grid;place-items:center;width:40px;height:40px;margin-left:4px;padding:0;border:1px solid var(--hair);border-radius:50%;background:var(--panel);color:var(--ink);cursor:pointer;transition:background .15s,transform .15s}.tt:hover{background:var(--panel2)}.tt:active{transform:scale(.94)}.tt svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.tt-moon{display:none}:root[data-theme=dark] .tt-sun{display:none}:root[data-theme=dark] .tt-moon{display:block}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:12px 26px;border-radius:var(--btn-r);font:600 1rem var(--sf);border:1px solid var(--line);color:var(--ink);background:var(--panel);cursor:pointer;letter-spacing:-.01em;transition:background .15s,transform .15s,box-shadow .15s;box-shadow:0 1px 0 rgba(255,255,255,.06) inset,0 1px 2px rgba(0,0,0,.06)}.btn:active{transform:scale(.97)}
.btn:hover{text-decoration:none;background:var(--panel2)}
.btn.pri{background:var(--blue);color:var(--blue-ink);border-color:transparent}.btn.pri:hover{background:var(--blue2)}
.hero{padding:clamp(48px,9vw,110px) 0 clamp(20px,4vw,40px);text-align:center}
.hero-g{display:block}.hero .lead{margin-left:auto;margin-right:auto}.hero .btns{justify-content:center}
.pill{display:inline-block;font-weight:600;font-size:.95rem;color:var(--ink);margin:0 0 14px;letter-spacing:-.01em}
h1{font-size:clamp(2.5rem,7.6vw,4.8rem);font-weight:600;letter-spacing:-.035em;line-height:1.04}h1 em{font-style:normal;color:var(--ink)}
.lead{font-size:clamp(1.05rem,2vw,1.3rem);color:var(--muted);max-width:46ch;margin:22px 0 32px;line-height:1.5;letter-spacing:-.01em}
.btns{display:flex;flex-wrap:wrap;gap:12px}.fine{font-size:.85rem;color:var(--muted);margin:16px 0 0}
.shots{display:flex;gap:clamp(12px,3vw,24px);justify-content:center;align-items:flex-start;margin-top:clamp(28px,5vw,56px)}
.phone{width:min(44%,250px);max-width:250px;border-radius:34px;border:7px solid #1d1d1f;background:#1d1d1f;box-shadow:0 40px 80px -30px rgba(0,0,0,.45);overflow:hidden;flex:1 1 0;min-width:0}
.phone img{width:100%;height:auto;aspect-ratio:600/1077;object-fit:cover;object-position:top;display:block}
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:0;margin:clamp(28px,5vw,48px) 0 0;border-top:1px solid var(--hair);border-bottom:1px solid var(--hair)}
.stat{padding:26px 14px;text-align:center}.stat+.stat{border-left:1px solid var(--hair)}.stat b{display:block;font-size:clamp(1.8rem,4vw,2.6rem);letter-spacing:-.03em;font-weight:600;font-variant-numeric:tabular-nums}.stat span{color:var(--muted);font-size:.9rem}
section{padding:clamp(64px,10vw,120px) 0}
.alt{background:var(--panel)}
.sh{max-width:760px;margin:0 auto 48px;text-align:center}.sh h2{font-size:clamp(1.9rem,5vw,3.2rem);font-weight:600;letter-spacing:-.03em}.sh p{color:var(--muted);margin:16px auto 0;font-size:clamp(1rem,1.8vw,1.2rem);line-height:1.5;max-width:54ch}
.cols{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(260px,1fr))}
.card{background:var(--panel);border:1px solid var(--hair);border-radius:var(--r);padding:28px}.alt .card{background:var(--bg)}
.card h3{font-size:1.25rem;margin-bottom:8px;letter-spacing:-.02em}.card p{margin:0;color:var(--muted)}.card ul{margin:10px 0 0;padding-left:1.1em;color:var(--muted)}
.ico{font-size:1.6rem;display:grid;place-items:center;width:52px;height:52px;border-radius:14px;background:var(--panel2);margin-bottom:16px}.alt .ico{background:var(--panel)}
.tools-bar{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 24px;align-items:center;justify-content:center}
.chip{min-height:40px;padding:8px 18px;border-radius:99px;border:1px solid var(--hair);background:var(--panel);color:var(--ink);font:500 .9rem var(--sf);cursor:pointer;transition:background .15s,transform .15s}.chip:active{transform:scale(.96)}.alt .chip{background:var(--bg)}
.chip[aria-pressed=true]{background:var(--ink);color:var(--bg)}.chip:hover{text-decoration:none}
.search{flex:1 1 100%;max-width:420px;min-height:44px;padding:8px 18px;border-radius:99px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font:1rem var(--sf);height:48px}.search:focus{outline:0;border-color:var(--blue);box-shadow:0 0 0 3px color-mix(in srgb,var(--blue) 30%,transparent)}
.grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fill,minmax(250px,1fr))}
.tool{display:flex;flex-direction:column;background:var(--bg);border-radius:var(--r);overflow:hidden;color:var(--ink);transition:transform .3s cubic-bezier(.2,.8,.2,1),box-shadow .3s}
.tool:hover{transform:translateY(-3px);box-shadow:0 20px 40px -24px rgba(0,0,0,.45);text-decoration:none}
.tool .im{aspect-ratio:5/4;overflow:hidden;display:flex;justify-content:center;align-items:flex-start;padding-top:18px;background:linear-gradient(180deg,var(--alt,#f2f3f5),var(--hair,#e5e5ea))}.tool .im img{width:min(56%,230px);height:auto;aspect-ratio:600/1077;object-fit:cover;object-position:top;display:block;border:5px solid #1d1d1f;border-bottom:0;border-radius:22px 22px 0 0;box-shadow:0 18px 40px -18px rgba(0,0,0,.5)}
.tool .tx{padding:16px 18px 20px;display:flex;flex-direction:column;gap:6px;flex:1}.tool h3{font-size:1.1rem}.tool p{margin:0;color:var(--muted);font-size:.92rem}
.bd{display:inline-block;align-self:flex-start;font-size:.72rem;font-weight:600;padding:2px 10px;border-radius:99px;background:var(--panel);margin-top:2px}.bd.ok{color:var(--ok)}.bd.mid{color:var(--warn)}.bd.net{color:var(--net)}
.alt .bd{background:var(--bg)}.tool .bd{background:var(--panel)}.tool{border:1px solid var(--hair)}
.three{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(270px,1fr))}.three .card b.n{display:block;font-size:.85rem;color:var(--blue);margin-bottom:10px;font-weight:600}
.faq{max-width:760px}.faq details{border-bottom:1px solid var(--hair);padding:2px 0}.faq summary{cursor:pointer;font-weight:600;font-size:1.1rem;padding:18px 0;min-height:44px;list-style:none;display:flex;justify-content:space-between;gap:12px}.faq summary::after{content:'+';font-size:1.5rem;line-height:1;color:var(--muted)}.faq details[open] summary::after{content:'–'}.faq summary::-webkit-details-marker{display:none}.faq p{margin:0 0 18px;color:var(--muted)}
.getg{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(260px,1fr))}.getg .card.is-you{box-shadow:0 0 0 2px var(--blue)}
footer{padding:36px 0 56px;background:var(--panel);color:var(--muted);font-size:.8rem;border-top:1px solid var(--hair)}.fl{display:flex;flex-wrap:wrap;gap:6px 22px;margin:0 0 14px}.fl a{color:var(--ink);opacity:.85;font-size:.85rem}
.feat{display:grid;grid-template-columns:minmax(0,260px) 1fr;gap:clamp(22px,5vw,64px);align-items:start;padding:clamp(32px,6vw,64px) 0;border-top:1px solid var(--hair);scroll-margin-top:70px}
.feat .phone{width:100%;max-width:260px;position:sticky;top:84px;flex:none}@media(max-width:860px){.feat .phone{position:static}}.feat h2{font-size:clamp(1.7rem,3.6vw,2.5rem);letter-spacing:-.03em}.feat ul{padding-left:1.15em;margin:16px 0 22px;color:var(--muted)}.feat li{margin:7px 0}.feat li::marker{color:var(--ink)}
.cat-h{font-size:.85rem;color:var(--muted);margin:48px 0 0;text-transform:uppercase;letter-spacing:.1em;font-weight:600}
.crumb{font-size:.88rem;color:var(--muted);margin:0 0 14px}
.prose{max-width:720px}.prose h2{font-size:clamp(1.5rem,3vw,2rem);margin:48px 0 12px;letter-spacing:-.025em}.prose p,.prose li{color:var(--muted);font-size:1rem;line-height:1.6}.prose strong{color:var(--ink)}
.center{text-align:center}
@media(max-width:560px){.wrap{padding:0 20px}nav.m a.btn{padding:8px 14px}}
@media(max-width:860px){.stats{grid-template-columns:repeat(2,1fr)}.stat:nth-child(3){border-left:0}.stat:nth-child(n+3){border-top:1px solid var(--line)}nav.m a.hide-s{display:none}.feat{grid-template-columns:1fr;text-align:left}.feat .phone{max-width:240px;margin-inline:auto}}

.why{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(250px,1fr))}.why .card h3{margin-bottom:6px}
.calc{display:grid;gap:22px;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:start}
.calc .box{border:1px solid var(--hair);border-radius:22px;background:var(--panel);padding:clamp(20px,3vw,30px)}
.calc label{display:flex;justify-content:space-between;gap:10px;font-weight:600;margin:18px 0 8px}.calc label:first-child{margin-top:0}.calc label output{font-variant-numeric:tabular-nums;color:var(--blue)}
.calc input[type=range]{width:100%;min-height:44px;accent-color:var(--blue)}
.calc .pre{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}.calc .pre button{min-height:40px;padding:6px 14px;border-radius:99px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font:600 .85rem var(--sf);cursor:pointer}.calc .pre button[aria-pressed=true]{background:var(--blue);color:var(--blue-ink);border-color:transparent}
.res{display:grid;gap:14px}.res .row{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding-bottom:12px;border-bottom:1px solid var(--hair)}.res .row:last-child{border:0;padding:0}.res b{font-size:clamp(1.5rem,3.4vw,2.1rem);letter-spacing:-.03em;font-variant-numeric:tabular-nums}.res .hi b{color:var(--blue)}
.bar2{height:12px;border-radius:99px;background:var(--panel2);overflow:hidden;margin-top:6px}.bar2 i{display:block;height:100%;background:var(--blue);border-radius:99px;min-width:3px;transition:width .3s}
.tabs2{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 18px}.tabs2 button{min-height:44px;padding:8px 18px;border-radius:99px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font:600 .92rem var(--sf);cursor:pointer}.tabs2 button[aria-selected=true]{background:var(--blue);color:var(--blue-ink);border-color:transparent}
.sheet{overflow-x:auto;border:1px solid var(--hair);border-radius:18px;background:var(--bg)}.sheet table{border-collapse:collapse;width:100%;min-width:620px;font-size:.93rem}
.sheet th,.sheet td{padding:13px 16px;text-align:left;vertical-align:top;border-bottom:1px solid var(--hair)}.sheet tr:last-child th,.sheet tr:last-child td{border-bottom:0}
.sheet thead th{background:var(--panel);font-weight:600;position:sticky;top:0}.sheet tbody th{font-weight:600;width:22%;color:var(--ink)}.sheet td{color:var(--muted)}.sheet .us{background:color-mix(in srgb,var(--blue) 7%,transparent);color:var(--ink)}
.sheet .y::before{content:"\\2713  ";color:var(--ok);font-weight:700}.sheet .n::before{content:"\\2715  ";color:var(--muted);font-weight:700}
.srcs{font-size:.82rem;color:var(--muted);margin-top:14px;line-height:1.6}
.det{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));margin-top:18px}.det h3{font-size:.8rem;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);margin:0 0 6px;font-weight:600}.det ol,.det ul{margin:0;padding-left:1.15em;font-size:.92rem;color:var(--ink)}.det li{margin:3px 0}
.data-line{font-size:.88rem;color:var(--muted);margin:12px 0 0;padding:10px 14px;border-radius:12px;background:var(--panel)}
@media(max-width:760px){.calc{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important;scroll-behavior:auto!important}}
`;
const NAV = (cur, up) => `<header class="top"><div class="wrap bar"><a class="logo" href="${up}">Hey<span>Tools</span></a><nav class="m" aria-label="Main"><a class="hide-s" href="${up}#tools"${cur === 'tools' ? ' aria-current="page"' : ''}>Tools</a><a href="${up}features/"${cur === 'features' ? ' aria-current="page"' : ''}>Features</a><a class="hide-s" href="${up}about/"${cur === 'about' ? ' aria-current="page"' : ''}>About</a><a class="hide-s" href="${up}privacy/">Privacy</a><a class="btn pri" href="${up}#get-app">Get the app</a>${THEME_BTN}</nav></div></header>`;
const FOOT = (up) => `<footer><div class="wrap"><div class="fl"><a href="${up}">Home</a><a href="${up}features/">Features</a><a href="${up}about/">About</a><a href="${up}privacy/">Privacy</a><a href="https://github.com/Mithunsg08/heytools/blob/main/SECURITY.md" rel="noopener">Security</a><a href="${up}licenses/">Licenses</a><a href="https://github.com/Mithunsg08/heytools" rel="noopener">GitHub</a></div>© <span id="yr">2026</span> HeyTools. No accounts, no ads. Built to run on your device. Safeguards are listed honestly on the <a href="${up}privacy/">privacy page</a>; they are not a security certification.</div></footer><script>document.getElementById('yr').textContent=new Date().getFullYear()</script>${THEME_JS}`;
const HEAD = ({ title, desc, url, up, ld, og = 'og/heytools.jpg' }) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}"><link rel="alternate" hreflang="en" href="${url}"><link rel="sitemap" type="application/xml" href="${BASE}/sitemap.xml"><meta name="author" content="HeyTools"><meta name="application-name" content="HeyTools"><meta name="robots" content="index,follow,max-image-preview:large">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#000000" media="(prefers-color-scheme: dark)"><meta name="color-scheme" content="light dark">
<meta property="og:type" content="website"><meta property="og:site_name" content="HeyTools"><meta property="og:locale" content="en">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}">
<meta property="og:image" content="${BASE}/${og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${BASE}/${og}">
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='8' fill='%2314213D'/><rect x='6' y='6' width='10' height='10' rx='3' fill='%23FFC93C'/><rect x='16' y='16' width='10' height='10' rx='3' fill='%232B4EFF'/></svg>">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
${THEME_INIT}
${FONT.replace(/%fonts%/g, up)}
<style>${CSS}</style></head><body><a class="skip" href="#main">Skip to content</a>`;

const badge = (t) => { const [l, c] = NET[t.net] || NET.offline; return `<span class="bd ${c}">${l}</span>`; };
const shot = (t, w) => `<img src="${w}screenshots/${t.id}.webp" alt="${esc(t.name)} screenshot" width="600" height="1077" loading="lazy" decoding="async">`;
const FAQ = [
  ['Is HeyTools really free? Do I need an account?', 'Yes, it is free, and there is no account, no sign-up and no advertising. You can open any tool straight away.'],
  ['Where is my data stored?', 'On your device. Notes, trackers, expenses, recordings and photos are never sent to a HeyTools server, because there is no such server. In the Android app, private tool data is encrypted on the device.'],
  ['Which tools use the internet?', `Mainly Music Player and Video Player (streaming, live TV, search), Geo Camera (weather, address, map), Earth’s Zipcode, Internet Speed and Media Downloads. Everything else works offline. The privacy page lists every service and what it receives.`],
  ['Can I lock my private data with a password or my fingerprint?', 'In the Android app you choose: a password (with optional fingerprint or face unlock, which needs the password to turn on), or no password, where the data is still encrypted with a key kept on the device and opens automatically.'],
  ['What happens if I forget my password?', 'It cannot be recovered, by design: nobody, including us, can open the encrypted data. You can erase it and start fresh, or restore an encrypted backup with that backup’s own password.'],
  ['Is HeyTools security-certified?', 'No. It uses safeguards such as a Content Security Policy, blocked cleartext traffic, disabled Android backup, Android Keystore encryption, encrypted backups, dependency audits and source checks, all verified automatically. That is not a certification or an independent audit, and SECURITY.md lists the limits.'],
  ['What is Anti-Theft Guard?', 'An Android-app-only tool. It watches for the charger being unplugged or the phone being snatched, locks the screen and sounds a loud alarm until you unlock. It cannot stop a hardware force-restart.'],
  ['Does it work offline?', `Yes, most of the ${N} tools do. Each tool shows whether it works offline, partly online or needs internet.`],
  ['What permissions does the Android app ask for, and why?', 'Only what a tool needs, when you use it: camera and microphone for recording and scanning, location for Geo Camera and Compass, notifications and exact alarms for reminders, and media access for the player. The Storage Analyzer can use Android’s All files access, which stays off until you switch it on in Android settings. The privacy page lists every permission.'],
  ['Can the Clipboard Manager save everything I copy in the background?', 'Not in the background. Android 10 and later, and browsers, only let an app read the clipboard while it is open on screen. If you choose Allow all access, HeyTools saves your last 1000 copies whenever the tool is open or you return to it. If you copy several things in a row elsewhere, only the latest one is picked up. Choose Only paste manually if you prefer to decide each time.'],
  ['Is HeyTools accessible with a screen reader?', 'We have worked to make it usable: keyboard access, labelled controls, focus handling in dialogs, spoken results in the calculator and text descriptions for the wheel and games, checked automatically on every change. It has not yet been tested on real TalkBack or VoiceOver devices and it is not a conformance certificate, so please tell us about any barrier you find.'],
  ['Is HeyTools open source?', 'The source is public to read, but it is not open source: all rights are reserved and copying or redistributing it needs written permission. Bundled libraries keep their own open-source licenses, listed on the licenses page.'],
  ['How do I install it?', 'On Android, download the APK from the Get the app section. On iPhone, iPad and computers, open the web app and use Add to Home Screen or your browser’s install button.']
];

/* ---------------- homepage ---------------- */
function home() {
  const ldTools = local.map((t, i) => ({ '@type': 'ListItem', position: i + 1, url: `${BASE}/${t.id}/`, name: t.name }));
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Organization', '@id': BASE + '/#org', name: 'HeyTools', url: BASE + '/', logo: BASE + '/og/heytools.jpg', sameAs: ['https://github.com/Mithunsg08/heytools'] },
    { '@type': 'WebSite', '@id': BASE + '/#site', name: 'HeyTools', url: BASE + '/', description: 'Free, private, local-first tools for your phone and browser.', publisher: { '@id': BASE + '/#org' }, inLanguage: 'en', potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: BASE + '/?q={search_term_string}' }, 'query-input': 'required name=search_term_string' } },
    { '@type': 'WebPage', '@id': BASE + '/#page', url: BASE + '/', name: `HeyTools: ${N} free private tools`, dateModified: '2026-12-08', isPartOf: { '@id': BASE + '/#site' }, about: { '@id': BASE + '/#org' }, breadcrumb: { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'HeyTools', item: BASE + '/' }] } },
    { '@type': 'HowTo', name: 'How to install HeyTools', description: 'Install HeyTools on Android, iPhone or a computer.', totalTime: 'PT2M', step: [{ '@type': 'HowToStep', name: 'Download', text: 'On Android, download HeyTools.apk from the Get the app section. On iPhone or a computer, open the web app.', url: BASE + '/#get-app' }, { '@type': 'HowToStep', name: 'Install', text: 'Allow installs from your browser once and tap Install on Android, or choose Add to Home Screen (iPhone) or your browser install button (computer).' }, { '@type': 'HowToStep', name: 'Open a tool', text: 'Pick any tool. Most work offline. Private data in the Android app is encrypted on your device.' }] },
    { '@type': 'SoftwareApplication', name: 'HeyTools', softwareVersion: '1.0', operatingSystem: 'Android', applicationCategory: 'UtilitiesApplication', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, downloadUrl: APK, image: BASE + '/og/heytools.jpg', description: `One free app with ${N} private tools: video and music player, recorder, alarm clock, notes, geo camera, converters, calculators and an Anti-Theft Guard.` },
    { '@type': 'ItemList', name: 'HeyTools tools', numberOfItems: N, itemListElement: ldTools },
    { '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }
  ] };
  const hero = ['video-player', 'music-player', 'geo-camera'].map((id) => local.find((t) => t.id === id)).filter(Boolean);
  const grid = local.map((t) => `<a class="tool" href="${t.id}/" data-id="${t.id}" data-cat="${t.cat}" data-q="${esc((t.name + ' ' + t.desc).toLowerCase())}"><div class="im">${shot(t, '')}</div><div class="tx"><h3>${esc(t.name)}</h3><p>${esc(t.desc)}</p>${badge(t)}</div></a>`).join('');
  const chips = `<button class="chip" aria-pressed="true" data-f="all">All ${N}</button>` + CATS.filter((c) => local.some((t) => t.cat === c.id)).map((c) => `<button class="chip" aria-pressed="false" data-f="${c.id}">${esc(c.label)}</button>`).join('');
  return HEAD({ title: `HeyTools: ${N} free private tools for your phone and browser`, desc: `Free app and website with ${N} private tools: video and music player, recorder, notes, alarms, converters and more. No account, no ads, works offline.`, url: BASE + '/', up: '', ld }) + NAV('', '') + `
<main id="main">
<div class="hero"><div class="wrap hero-g"><div>
  <p class="pill">Free · No account · No ads</p>
  <h1>Everyday tools.<br><em>Kept on your device.</em></h1>
  <p class="lead">HeyTools is ${N} small, fast tools in one place: play your videos and music, record, take notes, set alarms, convert files, calculate and more. They run on your phone or in your browser, and your data stays with you.</p>
  <div class="btns"><a class="btn pri" href="#get-app">Download for Android</a><a class="btn ghost" href="app/">Open the web app</a><a class="btn ghost" href="features/">See every feature</a></div>
  <p class="fine">Some tools (streaming, weather, speed test, downloads) use the internet when you use them. <a href="privacy/">See exactly what is sent.</a></p>
</div><div class="shots" aria-hidden="true">${hero.slice(0, 2).map((t) => `<div class="phone">${shot(t, '').replace('loading="lazy"', 'fetchpriority="high"')}</div>`).join('')}</div></div></div>

<div class="wrap"><div class="stats"><div class="stat"><b>${N}</b><span>tools you can open today</span></div><div class="stat"><b>0</b><span>accounts, ads or trackers by default</span></div><div class="stat"><b>${local.filter((t) => t.net === 'offline').length}</b><span>tools that work fully offline</span></div><div class="stat"><b>AES-256</b><span>encryption for private data in the app</span></div></div></div>

<section id="solve" class="alt"><div class="wrap"><div class="sh"><h2>What HeyTools solves</h2><p>Most phones are full of single-purpose apps that ask for an account, show ads, or upload what you give them. HeyTools replaces that pile with one app that does the job and stays out of your way.</p></div>
<div class="cols">
<div class="card"><span class="ico">🧰</span><h3>Too many apps</h3><p>Video and music players, a recorder, notes, timers, alarms, converters and calculators in one install, with one consistent design.</p></div>
<div class="card"><span class="ico">🔒</span><h3>Privacy you can check</h3><p>No sign-up and no ad networks. Files you pick are processed on your device. Private data in the app is encrypted, and the privacy page lists every online service a tool can contact.</p></div>
<div class="card"><span class="ico">📴</span><h3>Works without signal</h3><p>${local.filter((t) => t.net === 'offline').length} tools work fully offline, and most others work offline for the parts that do not need the internet.</p></div>
<div class="card"><span class="ico">⚡</span><h3>Fast and light</h3><p>Each tool is a small page that opens instantly. No bloated suite to wait for, and no account to create first.</p></div>
</div></div></section>


<section id="why"><div class="wrap"><div class="sh"><h2>Why HeyTools, and what makes it different</h2><p>Plenty of good single-purpose apps exist. HeyTools is for people who would rather install one small app than fifty, and who want to know where their data goes.</p></div>
<div class="why">
<div class="card"><span class="ico">1️⃣</span><h3>One install, ${N} jobs</h3><p>Players, recorder, notes, alarms, scanners, converters and calculators share one design, one theme and one font choice you control in Settings.</p></div>
<div class="card"><span class="ico">🔒</span><h3>No account, no ads, no HeyTools server</h3><p>There is nothing to sign in to and nothing to upload to us, because we run no server that receives your content. Optional anonymous counts are off until you turn them on.</p></div>
<div class="card"><span class="ico">🧾</span><h3>Honest about the online parts</h3><p>The <a href="privacy/">privacy page</a> lists every outside service a tool can contact (streaming, weather, speed test, downloads) and what it receives. Each tool is labelled offline, partly online or needs internet.</p></div>
<div class="card"><span class="ico">🪶</span><h3>Small</h3><p>The Android download is ${APK_MB} MB for all ${N} tools. That is about ${(APK_MB / N).toFixed(2)} MB per tool. Use the calculator below with your own numbers.</p></div>
<div class="card"><span class="ico">🛠️</span><h3>Checked on every change</h3><p>Accessibility, storage, security and offline tests run automatically on each update. They are safeguards, not a certification or an independent audit.</p></div>
<div class="card"><span class="ico">🚫</span><h3>What it is not</h3><p>No cloud sync between devices, no sharing or teamwork, and the players rely on your phone’s built-in decoders, so they handle fewer formats than a dedicated player. See the comparison sheets.</p></div>
</div></div></section>

<section id="storage" class="alt"><div class="wrap"><div class="sh"><h2>Storage calculator: many apps or one?</h2><p>Enter how many single-purpose apps you would otherwise install and roughly how big each one is. The HeyTools figure is measured; yours is your estimate.</p></div>
<div class="calc">
<div class="box">
<label for="nApps">Apps you would install <output id="nOut">50</output></label>
<input id="nApps" type="range" min="1" max="60" value="50" aria-describedby="calcNote">
<label for="sApp">Average size of one app <output id="sOut">30 MB</output></label>
<input id="sApp" type="range" min="2" max="200" value="30" aria-describedby="calcNote">
<div class="pre" role="group" aria-label="Quick sizes"><button type="button" data-mb="10" aria-pressed="false">10 MB</button><button type="button" data-mb="30" aria-pressed="true">30 MB</button><button type="button" data-mb="60" aria-pressed="false">60 MB</button><button type="button" data-mb="100" aria-pressed="false">100 MB</button></div>
<p class="fine" id="calcNote">The average size is an assumption, not a measurement: app sizes vary a lot. To use real numbers, open your phone’s Settings, then Apps, sort by size, and enter what your own apps take.</p>
</div>
<div class="box res" aria-live="polite">
<div class="row"><span>Your <b id="rN">50</b> separate apps</span><b id="rA">1.5 GB</b></div>
<div><div class="bar2"><i id="barA" style="width:100%"></i></div></div>
<div class="row"><span>HeyTools, all ${N} tools</span><b id="rH">${APK_MB} MB</b></div>
<div><div class="bar2"><i id="barH" style="width:2%"></i></div></div>
<div class="row hi"><span id="rLbl">You would save about</span><b id="rS">1.5 GB</b></div>
<p class="fine" style="margin:0">HeyTools is ${APK_MB} MB to download (version 1.0, measured ${CHECKED}). Installed size and each app’s saved data are larger for both. HeyTools covers ${N} jobs; the apps you compare against may do more than the matching HeyTools tool.</p>
</div></div></div></section>

<section id="compare"><div class="wrap"><div class="sh"><h2>Compare with popular apps</h2><p>Three short sheets. Where another app is better, the sheet says so. Facts about other apps were checked on ${CHECKED} and link to their sources; terms change, so check the app’s own page before you decide.</p></div>
<div class="tabs2" role="tablist" aria-label="Comparison sheets"><button role="tab" aria-selected="true" aria-controls="sh1" id="t1" type="button">Video and music</button><button role="tab" aria-selected="false" aria-controls="sh2" id="t2" type="button" tabindex="-1">Notes and tasks</button><button role="tab" aria-selected="false" aria-controls="sh3" id="t3" type="button" tabindex="-1">What you give up</button></div>

<div class="sheet" role="tabpanel" tabindex="0" id="sh1" aria-labelledby="t1"><table><caption class="srcs" style="caption-side:bottom;text-align:left;padding:12px 16px">VLC is built by the VideoLAN project; Spotify Free limits are from a SoundGuys comparison (12 June 2025). Sources below.</caption>
<thead><tr><th scope="col">Video and music</th><th scope="col" class="us">HeyTools (Video and Music Player)</th><th scope="col">VLC for Android</th><th scope="col">Spotify Free</th></tr></thead><tbody>
<tr><th scope="row">Price</th><td class="us y">Free</td><td class="y">Free</td><td class="y">Free plan with limits</td></tr>
<tr><th scope="row">Account needed</th><td class="us y">No</td><td class="y">No</td><td class="n">Yes, a Spotify account</td></tr>
<tr><th scope="row">Ads</th><td class="us y">None</td><td class="y">None</td><td class="n">Ads between songs</td></tr>
<tr><th scope="row">Your own files</th><td class="us y">Videos and music from your phone</td><td class="y">Yes, and it plays a very wide range of formats</td><td class="n">Streaming catalogue</td></tr>
<tr><th scope="row">Live TV and web links</th><td class="us y">Live TV list, stream search and pasted links (needs internet)</td><td class="y">Network streams you open yourself</td><td class="n">No</td></tr>
<tr><th scope="row">Offline downloads</th><td class="us y">Your own files play offline</td><td class="y">Your own files play offline</td><td class="n">Premium only</td></tr>
<tr><th scope="row">Formats</th><td class="us">Whatever your phone’s built-in decoders play (MKV may not work)</td><td>Built for broad format support: the better choice for unusual files</td><td>Not applicable</td></tr>
<tr><th scope="row">Source code</th><td class="us">Public to read, not open source</td><td>Open source</td><td>Closed</td></tr>
</tbody></table></div>

<div class="sheet" role="tabpanel" tabindex="0" id="sh2" aria-labelledby="t2" hidden><table><caption class="srcs" style="caption-side:bottom;text-align:left;padding:12px 16px">Account and sync facts for Google Keep are from TechRadar (1 April 2024); Microsoft To Do from Microsoft’s support page. Sources below.</caption>
<thead><tr><th scope="col">Notes and tasks</th><th scope="col" class="us">HeyTools (Notes and To-do, Habits, Expenses)</th><th scope="col">Google Keep</th><th scope="col">Microsoft To Do</th></tr></thead><tbody>
<tr><th scope="row">Account needed</th><td class="us y">No</td><td class="n">Yes, a Google account</td><td class="n">Yes: free with a personal Microsoft account; work or school accounts need a supported licence</td></tr>
<tr><th scope="row">Sync across devices</th><td class="us n">No. Move data with an encrypted backup file</td><td class="y">Yes, while connected to the internet</td><td class="y">Yes, with your account</td></tr>
<tr><th scope="row">Where data lives</th><td class="us y">On your device only; encrypted in the Android app</td><td>In your Google account</td><td>In your Microsoft account</td></tr>
<tr><th scope="row">Habits and expenses</th><td class="us y">Built in, same app</td><td>Notes and lists only</td><td>Tasks and lists only</td></tr>
<tr><th scope="row">Sharing and teamwork</th><td class="us n">None</td><td class="y">Notes can be shared</td><td class="y">Lists can be shared</td></tr>
<tr><th scope="row">Reminders</th><td class="us y">Notifications from the Android app</td><td>Yes</td><td>Yes</td></tr>
</tbody></table></div>

<div class="sheet" role="tabpanel" tabindex="0" id="sh3" aria-labelledby="t3" hidden><table><caption class="srcs" style="caption-side:bottom;text-align:left;padding:12px 16px">This sheet describes HeyTools only, so you can judge the trade-off.</caption>
<thead><tr><th scope="col">If you need…</th><th scope="col" class="us">HeyTools</th><th scope="col">Better to use</th></tr></thead><tbody>
<tr><th scope="row">Notes on your phone and laptop</th><td class="us n">No sync between devices</td><td>An account-based notes app</td></tr>
<tr><th scope="row">Playing every kind of video file</th><td class="us">Limited to what your phone can decode</td><td>A dedicated player such as VLC</td></tr>
<tr><th scope="row">Working with other people</th><td class="us n">No sharing or accounts</td><td>A cloud tool built for teams</td></tr>
<tr><th scope="row">A professional editor, scanner or recorder</th><td class="us">Everyday features only</td><td>A specialist app</td></tr>
<tr><th scope="row">No account, no ads, data on the device</th><td class="us y">Yes</td><td>That is the case HeyTools is built for</td></tr>
<tr><th scope="row">One small install for many small jobs</th><td class="us y">${APK_MB} MB for ${N} tools</td><td>Separate apps add up: try the calculator above</td></tr>
</tbody></table></div>
<p class="srcs">Sources: <a href="https://www.soundguys.com/free-spotify-vs-premium-36632/" rel="noopener">SoundGuys, Spotify Free vs Premium</a> · <a href="https://www.techradar.com/computing/websites-apps/in-praise-of-google-keep-an-ode-to-the-digital-notebook-for-modern-minds" rel="noopener">TechRadar on Google Keep</a> · <a href="https://support.microsoft.com/en-us/Outlook/which-accounts-can-i-use-microsoft-to-do-with" rel="noopener">Microsoft: accounts for To Do</a> · <a href="https://www.videolan.org/vlc/" rel="noopener">VideoLAN: VLC</a>. Spotify and VLC account and ad details are as published on their own sites.</p>
</div></section>

<section id="tools"><div class="wrap"><div class="sh"><h2>All ${N} tools</h2><p>Tap a tool to open it. The label shows whether it works offline. <a href="features/">Read what each one can do →</a></p></div>
<div class="tools-bar" role="group" aria-label="Filter tools">${chips}<input class="search" id="q" type="search" placeholder="Search tools" aria-label="Search tools"></div>
<div class="grid" id="grid">${grid}</div><p id="none" class="fine" hidden>No tool matches that search.</p>
${ext.map((t) => `<p class="fine">Also from the maker: <a href="${t.external}" target="_blank" rel="noopener">${esc(t.name)}</a>, ${esc(t.desc.replace(/\.$/, ''))}. It has its own privacy policy.</p>`).join('')}
</div></section>

<section id="categories"><div class="wrap prose" style="max-width:860px"><div class="sh" style="text-align:left;margin-left:0"><h2>Free online tools for every day</h2><p>HeyTools groups its ${N} tools into the jobs people do most. Each one opens instantly, with no sign-up.</p></div>
${CATS.filter((c) => local.some((t) => t.cat === c.id)).map((c) => `<h3 style="margin:28px 0 6px;font-size:1.4rem">${esc(c.label)}</h3><p>${local.filter((t) => t.cat === c.id).map((t) => `<a href="${t.id}/"><strong>${esc(t.name)}</strong></a> (${esc(t.desc.replace(/\.$/, '').toLowerCase())})`).join(', ')}.</p>`).join('')}
</div></section>

<section id="highlights" class="alt"><div class="wrap"><div class="sh"><h2>Highlights</h2><p>A few things people use HeyTools for most.</p></div>
<div class="cols">
<div class="card"><span class="ico">▶️</span><h3>Video Player</h3><p>Import videos or folders, resume where you stopped, watch live TV from 100+ countries, search streaming sites, with a queue, picture-in-picture and subtitles.</p></div>
<div class="card"><span class="ico">🎵</span><h3>Music Player</h3><p>A 3D vinyl player for your own audio files, plus Spotify, YouTube, SoundCloud, Apple Music and Deezer links.</p></div>
<div class="card"><span class="ico">🛡️</span><h3>Anti-Theft Guard <small>(Android app)</small></h3><p>${esc(guard ? guard.desc : 'Locks the screen and sounds an alarm if your phone is snatched or unplugged.')} Not available on the website.</p></div>
<div class="card"><span class="ico">📍</span><h3>Geo Camera</h3><p>Photos stamped with place, date, time, weather and coordinates.</p></div>
<div class="card"><span class="ico">🎙️</span><h3>Recorder</h3><p>Voice, video and screen recording with pause and markers. Recordings stay on your device, encrypted in the app.</p></div>
<div class="card"><span class="ico">📝</span><h3>Notes, trackers and money</h3><p>Notes, to-dos, habits, water, expenses and bill splitting, with reminders, all private.</p></div>
</div><p class="fine center"><a href="features/">See screenshots and details for every tool →</a></p></div></section>

<section id="privacy"><div class="wrap"><div class="sh"><h2>Privacy, with clear boundaries</h2><p>No account and no advertising is the promise. These three lines say where the honest edges are.</p></div>
<div class="three">
<div class="card"><b class="n">1</b><h3>Never leaves your device</h3><p>Notes, trackers, expenses, recordings, photos, passwords and settings. Files you pick are processed locally. Private data in the app is encrypted with a password you choose, or with a device-only key if you prefer no password.</p></div>
<div class="card"><b class="n">2</b><h3>Sent only when you use an online feature</h3><p>Music and video streaming, live TV, weather and place lookups, the internet speed test and media downloads contact the services that provide them, and those services receive the request they need to answer.</p></div>
<div class="card"><b class="n">3</b><h3>Optional analytics</h3><p>Anonymous download counts are off until you turn them on. When on, they send an event name, device type and a random number, never your files or notes.</p></div>
</div><p class="fine center"><a href="privacy/">Read the full privacy page →</a> · Security checks are safeguards, not a certification: <a href="https://github.com/Mithunsg08/heytools/blob/main/SECURITY.md" rel="noopener">what they cover and what they don’t</a>.</p></div></section>

<section id="get-app" class="alt"><div class="wrap"><div class="sh"><h2>Get HeyTools</h2><p>One app with every tool. It finds the videos and music on your phone, keeps playback going with the screen off, and sends alarm and reminder notifications.</p></div>
<div class="getg">
<div class="card" data-for="android"><h3>Android phone or tablet</h3><p>Free download. Your phone may ask once to allow installs from your browser, and Google Play Protect may offer to scan the app: tap <b>Scan</b> or <b>Install anyway</b>. If your browser says the file "may be harmful", that is its standard warning for any app that is not from the Play Store and is not yet widely downloaded. Tap <b>Download anyway</b>. Updates keep the same signature, so they install over your current copy.</p><p style="margin-top:14px"><a class="btn pri" data-apk data-where="hub-section" href="${APK}" download>Download for Android</a></p></div>
<div class="card" data-for="ios"><h3>iPhone and iPad</h3><p>Open the web app, tap Share, then <b>Add to Home Screen</b>. Many tools run offline. App-only tools such as Anti-Theft Guard are Android only.</p><p style="margin-top:14px"><a class="btn ghost" href="app/">Open the web app</a></p></div>
<div class="card" data-for="desktop"><h3>Windows, Mac and Chromebook</h3><p>Open the web app and use your browser’s install button to add it to your computer.</p><p style="margin-top:14px"><a class="btn ghost" href="app/">Open the web app</a></p></div>
</div></div></section>

<section id="faq"><div class="wrap faq" style="margin:auto"><div class="sh"><h2>Questions</h2></div>${FAQ.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div></section>
</main>` + FOOT('') + `
<script>(function(){var n=document.getElementById('nApps'),a=document.getElementById('sApp');if(!n||!a)return;var H=${APK_MB},T=${N};function f(mb){return mb>=1024?(mb/1024).toFixed(mb>=10240?0:1)+' GB':Math.round(mb)+' MB'}
function run(){var c=+n.value,s=+a.value,tot=c*s,sv=tot-H;document.getElementById('nOut').textContent=c;document.getElementById('sOut').textContent=s+' MB';document.getElementById('rN').textContent=c;document.getElementById('rA').textContent=f(tot);document.getElementById('rH').textContent=H+' MB';
var m=Math.max(tot,H);document.getElementById('barA').style.width=Math.max(3,tot/m*100)+'%';document.getElementById('barH').style.width=Math.max(2,H/m*100)+'%';
document.getElementById('rLbl').textContent=sv>=0?'You would save about':'HeyTools would take more by about';document.getElementById('rS').textContent=f(Math.abs(sv));
[].forEach.call(document.querySelectorAll('.calc .pre button'),function(b){b.setAttribute('aria-pressed',String(+b.dataset.mb===s))})}
n.oninput=a.oninput=run;[].forEach.call(document.querySelectorAll('.calc .pre button'),function(b){b.onclick=function(){a.value=b.dataset.mb;run()}});run();
var tabs=[].slice.call(document.querySelectorAll('.tabs2 [role=tab]'));function sel(t){tabs.forEach(function(x){var on=x===t;x.setAttribute('aria-selected',on);x.tabIndex=on?0:-1;document.getElementById(x.getAttribute('aria-controls')).hidden=!on});t.focus()}
tabs.forEach(function(t,i){t.onclick=function(){sel(t)};t.onkeydown=function(e){var k=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(k){e.preventDefault();sel(tabs[(i+k+tabs.length)%tabs.length])}}})})();</script><script src="hey-search.js"></script><script src="track-config.js"></script><script src="heytrack.js"></script><script src="install-prompt.js" defer></script>
<script>(function(){var g=document.getElementById('grid'),cs=[].slice.call(g.children),q=document.getElementById('q'),bs=[].slice.call(document.querySelectorAll('.chip')),f='all',n=document.getElementById('none');
var T=window.HEY_TOOLS_LITE||{};function run(){var t=q.value.trim(),c=0,sc=[];cs.forEach(function(e,i){var s=1;if(t){var o=T[e.dataset.id]||{id:e.dataset.id,name:e.querySelector('h3').textContent,desc:e.querySelector('p').textContent,cat:e.dataset.cat};s=window.HeySearch?window.HeySearch.score(o,t):(e.dataset.q.indexOf(t.toLowerCase())>=0?1:0)}var ok=(f==='all'||e.dataset.cat===f)&&s>0;e.hidden=!ok;if(ok){c++;sc.push([e,s,i])}});if(t){sc.sort(function(a,b){return b[1]-a[1]||a[2]-b[2]});sc.forEach(function(x){g.appendChild(x[0])})}else{cs.forEach(function(e){g.appendChild(e)})}n.hidden=c>0}
bs.forEach(function(b){b.onclick=function(){f=b.dataset.f;bs.forEach(function(x){x.setAttribute('aria-pressed',x===b)});run()}});q.oninput=run;try{var pq=new URLSearchParams(location.search).get('q');if(pq){q.value=pq;run()}}catch(e){}
var ua=navigator.userAgent||'',k=/iPhone|iPad|iPod/i.test(ua)||(/Macintosh/i.test(ua)&&navigator.maxTouchPoints>1)?'ios':/Android/i.test(ua)?'android':'desktop',c=document.querySelector('[data-for="'+k+'"]');if(c){c.classList.add('is-you');c.parentNode.insertBefore(c,c.parentNode.firstChild)}})();</script>
</body></html>
`;
}


const CATINTRO = {
  media: 'Players and recorders that work with files on your own phone. Streaming and live TV need internet; your own files do not.',
  image: 'Resize, compress, convert and scan images and PDFs on your device. The files you pick are processed locally and are not uploaded.',
  daily: 'Notes, trackers, timers and reminders for the everyday. Data stays on your device and is encrypted inside the Android app.',
  utility: 'Small tools for quick jobs: calculators, converters, scanners, a flashlight, a compass and more. Most work with no connection.',
  dev: 'Formatters, encoders and pickers for people who build things. Everything runs in the page, so what you paste stays with you.',
  games: 'A few games for short breaks, built to run in the page without an account.',
  business: 'Money tools for bills, budgets and invoices that keep their figures on your device.'
};
const PERM_TXT = { video: 'Asks for access to your videos (a folder you choose).', audio: 'Asks for access to your music (a folder you choose).', camera: 'Asks for the camera.', mic: 'Asks for the microphone, and the camera or screen when you record video or screen.', motion: 'Uses the motion sensor.', geo: 'Asks for the camera and your location.', torch: 'Uses the camera light.' };
function dataLine(t) {
  const keys = SPOL.keys.filter((k) => k.tool === t.id);
  if (!keys.length) return 'HeyTools keeps nothing for this tool beyond what is on screen. There is no saved history.';
  if (keys.some((k) => k.encrypted === 'app-only' || k.encrypted === true)) return 'Saved on this device only, never sent to HeyTools. Encrypted in the Android app; on the website it sits in your browser’s local storage, unencrypted.';
  return 'Settings and history are saved on this device only and are not sent to HeyTools.';
}
function detail(t) {
  const d = FDET[t.id]; if (!d) return '';
  const li = (a) => a.map((x) => `<li>${esc(x)}</li>`).join('');
  return `<div class="det"><div><h3>How to use it</h3><ol>${li(d.how)}</ol></div><div><h3>Good to know</h3><ul>${li(d.tips)}</ul></div><div><h3>Limits</h3><ul>${li(d.limits)}</ul></div></div>` +
    `<p class="data-line"><b>Your data:</b> ${esc(dataLine(t))}${t.perm && PERM_TXT[t.perm] ? ' <b>Permission:</b> ' + esc(PERM_TXT[t.perm]) : ''}</p>`;
}

/* ---------------- features page ---------------- */
function features() {
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'ItemList', name: 'HeyTools tools and their features', numberOfItems: N, itemListElement: local.map((t, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'SoftwareApplication', name: t.name, url: BASE + '/' + t.id + '/', description: t.desc, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Android, iOS, Web', image: BASE + '/screenshots/' + t.id + '.webp', featureList: FD[t.id], offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } } })) },
    { '@type': 'CollectionPage', name: 'HeyTools features', dateModified: '2026-12-08', url: BASE + '/features/', description: `Screenshots and features of all ${N} HeyTools tools.`, isPartOf: { '@id': BASE + '/#site' } },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'HeyTools', item: BASE + '/' }, { '@type': 'ListItem', position: 2, name: 'Features', item: BASE + '/features/' }] }
  ] };
  let body = '';
  for (const c of CATS) {
    const ts = local.filter((t) => t.cat === c.id); if (!ts.length) continue;
    body += `<h2 class="cat-h" id="c-${c.id}">${esc(c.label)}</h2><p class="fine" style="max-width:70ch">${esc(CATINTRO[c.id] || '')}</p>` + ts.map((t) => `<article class="feat" id="${t.id}"><div class="phone">${shot(t, '../')}</div><div><h2>${esc(t.icon)} ${esc(t.name)}</h2><p style="margin:8px 0 10px;color:var(--muted)">${esc(t.desc)}</p>${badge(t)}${t.netNote ? `<p class="fine">${esc(t.netNote)}</p>` : ''}<ul>${FD[t.id].map((f) => `<li>${esc(f)}</li>`).join('')}</ul>${detail(t)}<a class="btn pri" style="margin-top:16px" href="../${t.id}/">Open ${esc(t.name)}</a></div></article>`).join('');
  }
  const guardCard = guard ? `<article class="feat" id="${guard.id}"><div class="phone" style="display:grid;place-items:center;font-size:4rem;aspect-ratio:9/12;background:linear-gradient(160deg,#14213D,#2B4EFF)">🛡️</div><div><h2>${esc(guard.name)}</h2><p style="margin:8px 0 10px;color:var(--muted)">${esc(guard.desc)}</p><span class="bd ok">Android app only</span><ul><li>Arms when the phone is charging and sounds a loud alarm if the charger is unplugged</li><li>Detects a real snatch (carried away, not just picked up and put down), locks the screen and sounds the siren</li><li>Alarm keeps going until you unlock the phone, or until your own time limit</li><li>History log of events, kept on the device</li></ul><p class="fine">It cannot stop a hardware force-restart or the power menu; Android does not allow that without special powers.</p><a class="btn pri" href="../#get-app">Get the Android app</a></div></article>` : '';
  return HEAD({ title: `HeyTools features: screenshots of all ${N} tools`, desc: `See what every HeyTools tool does, with screenshots: video and music player, recorder, geo camera, notes, trackers, converters, calculators, games and more. Free, private, no account.`, url: BASE + '/features/', up: '../', ld }) + NAV('features', '../') + `
<main id="main"><div class="wrap"><div style="padding:clamp(28px,5vw,56px) 0 8px"><p class="crumb"><a href="../">HeyTools</a> › Features</p><h1 style="font-size:clamp(2.1rem,5vw,3.6rem)">Every tool. <em>In pictures.</em></h1><p class="lead">What each of the ${N} tools does, with a real screenshot. Labels show whether a tool works offline.</p>
<div class="tools-bar" aria-label="Jump to a category">${CATS.filter((c) => local.some((t) => t.cat === c.id)).map((c) => `<a class="chip" style="text-decoration:none;display:inline-flex;align-items:center" href="#c-${c.id}">${esc(c.label)}</a>`).join('')}<a class="chip" style="text-decoration:none;display:inline-flex;align-items:center" href="#${guard ? guard.id : ''}">App only</a></div></div>
${body}${guardCard}</div></main>` + FOOT('../') + `<script src="../track-config.js"></script><script src="../heytrack.js"></script></body></html>
`;
}
fs.mkdirSync(path.join(root, 'features'), { recursive: true });
fs.writeFileSync(path.join(root, 'index.html'), home());
fs.writeFileSync(path.join(root, 'features/index.html'), features());
module.exports = { HEAD, NAV, FOOT, BASE, N, esc };
if (require.main === module) console.log('Built index.html and features/index.html for', N, 'tools');

/* ---------------- about page ---------------- */
function about() {
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'AboutPage', name: 'About HeyTools', url: BASE + '/about/', isPartOf: { '@id': BASE + '/#site' }, about: { '@id': BASE + '/#org' } },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'HeyTools', item: BASE + '/' }, { '@type': 'ListItem', position: 2, name: 'About', item: BASE + '/about/' }] }
  ] };
  return HEAD({ title: 'About HeyTools: private, local-first tools with no account or ads', desc: 'Why HeyTools exists: replace a pile of single-purpose apps with one free set of private tools. What we solve, how it works, what stays on your device and the honest limits.', url: BASE + '/about/', up: '../', ld }) + NAV('about', '../') + `
<main id="main"><div class="wrap prose" style="padding-top:clamp(28px,5vw,56px)"><p class="crumb"><a href="../">HeyTools</a> › About</p>
<h1 style="font-size:clamp(2.1rem,5vw,3.4rem)">Small tools. <em>Big respect for your data.</em></h1>
<p class="lead">HeyTools is a free collection of ${N} everyday tools for your phone and browser, built around three ideas: no account, no advertising, and your data stays on your device.</p>
<h2>What we are solving</h2>
<ul><li><strong>App clutter.</strong> Players, recorders, notes, timers, converters and calculators usually come from different apps with different designs. HeyTools puts them in one place.</li>
<li><strong>Sign-ups and ads for simple jobs.</strong> Counting words or resizing an image should not need an account or an ad network.</li>
<li><strong>Uploads you cannot verify.</strong> Where possible the work happens on your device, so there is no upload step to trust.</li>
<li><strong>Private notes and trackers.</strong> Your notes, expenses, habits and recordings are yours. In the Android app they are encrypted on the device.</li></ul>
<h2>How it works</h2>
<p>Every tool is a self-contained page that runs in your browser. The Android app wraps the same tools, adds things a website cannot do (background playback, reliable alarms, notifications, Anti-Theft Guard) and encrypts private data. There is no HeyTools server that receives your content.</p>
<h2>Local-first, with honest edges</h2>
<p>Some tools are useful because they go online: music and video streaming, live TV, weather and place lookups, the internet speed test, media downloads. Those services receive the requests needed to answer, only when you use that feature. The <a href="../privacy/">privacy page</a> separates what never leaves your device, what is sent when you use an online feature, and the optional anonymous download counts that are off by default.</p>
<h2>Security, without overclaiming</h2>
<p>HeyTools uses a Content Security Policy, blocks cleartext network traffic on Android, disables Android backup, keeps encryption keys in the Android Keystore, encrypts backups, audits dependencies and checks its own source automatically. These are safeguards, <strong>not a security certification or an independent audit</strong>. <a href="https://github.com/Mithunsg08/heytools/blob/main/SECURITY.md" rel="noopener">SECURITY.md</a> explains what each one does and does not cover, including limits such as Anti-Theft Guard being unable to stop a hardware force-restart.</p>
<h2>Who makes it</h2>
<p>HeyTools is built and maintained by one developer, Mithun. The code is public on <a href="https://github.com/Mithunsg08/heytools" rel="noopener">GitHub</a>, where you can report a problem or suggest a tool.</p>
<p class="btns" style="margin-top:28px"><a class="btn pri" href="../#get-app">Get the app</a><a class="btn ghost" href="../features/">See every feature</a><a class="btn ghost" href="../privacy/">Read the privacy page</a></p>
</div></main>` + FOOT('../') + `<script src="../track-config.js"></script><script src="../heytrack.js"></script></body></html>
`;
}
fs.mkdirSync(path.join(root, 'about'), { recursive: true });
fs.writeFileSync(path.join(root, 'about/index.html'), about());
