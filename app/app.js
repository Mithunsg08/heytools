(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var NATIVE = window.HeyNative || { isNative: false, hasMedia: false };
  /* tools marked appOnly need the Android app (background services), so the website and PWA do not list them */
  var TOOLS = window.HEY_TOOLS.filter(function (t) { return !t.appOnly || NATIVE.isNative; }), CATS = window.HEY_CATS;
  var byId = {}, catLabel = {};
  TOOLS.forEach(function (t) { byId[t.id] = t; });
  CATS.forEach(function (c) { catLabel[c.id] = c.label; });

  var NET = { offline: 'Works offline', partial: 'Partly offline', online: 'Needs internet' };
  var PERM_LABEL = { video: 'Asks for your videos', audio: 'Asks for your music', camera: 'Asks for the camera', mic: 'Asks for mic + camera', motion: 'Asks for the motion sensor', geo: 'Asks for camera + location', torch: 'Asks for the camera (torch)' };

  /* ---------- themes (white and black by default) ---------- */
  var THEMES = [
    { id: 'light',    name: 'Light',    tone: 'light', bg: '#FFFFFF', panel: '#F5F5F7', panel2: '#ECECF0', ink: '#1D1D1F', muted: '#6E6E73', line: '#D2D2D7', accent: '#0071E3', accentInk: '#FFFFFF' },
    { id: 'paper',    name: 'Paper',    tone: 'light', bg: '#FFFFFF', panel: '#FFFFFF', panel2: '#F4F4F4', ink: '#000000', muted: '#6B6B6B', line: '#E6E6E6', accent: '#000000', accentInk: '#FFFFFF' },
    { id: 'dark',     name: 'Dark',     tone: 'dark',  bg: '#000000', panel: '#1C1C1E', panel2: '#2C2C2E', ink: '#F5F5F7', muted: '#A1A1A6', line: '#38383A', accent: '#0A84FF', accentInk: '#FFFFFF' },
    { id: 'midnight', name: 'Midnight', tone: 'dark',  bg: '#000000', panel: '#0E0E10', panel2: '#1A1A1D', ink: '#FFFFFF', muted: '#8E8E93', line: '#232326', accent: '#F5F5F7', accentInk: '#000000' },
    { id: 'graphite', name: 'Graphite', tone: 'dark',  bg: '#1C1C1E', panel: '#2C2C2E', panel2: '#3A3A3C', ink: '#F2F2F7', muted: '#A1A1A6', line: '#48484A', accent: '#0A84FF', accentInk: '#FFFFFF' },
    { id: 'ocean',    name: 'Ocean',    tone: 'light', bg: '#EAF3FB', panel: '#FFFFFF', panel2: '#EEF5FB', ink: '#0B2540', muted: '#54708C', line: '#D5E4F2', accent: '#0A7AFF', accentInk: '#FFFFFF' },
    { id: 'forest',   name: 'Forest',   tone: 'light', bg: '#EDF4EE', panel: '#FFFFFF', panel2: '#F1F7F2', ink: '#11291A', muted: '#5A7364', line: '#D6E5DA', accent: '#1F8F4E', accentInk: '#FFFFFF' },
    { id: 'sunset',   name: 'Sunset',   tone: 'light', bg: '#FFF3EA', panel: '#FFFFFF', panel2: '#FFF6EF', ink: '#3A1D10', muted: '#8B6552', line: '#F5DFD0', accent: '#F26B2D', accentInk: '#FFFFFF' },
    { id: 'rose',     name: 'Rose',     tone: 'light', bg: '#FFF0F4', panel: '#FFFFFF', panel2: '#FFF5F8', ink: '#3B0F1F', muted: '#8C5B6A', line: '#F6D9E1', accent: '#E0245E', accentInk: '#FFFFFF' },
    { id: 'lavender', name: 'Lavender', tone: 'light', bg: '#F2EFFF', panel: '#FFFFFF', panel2: '#F6F4FF', ink: '#1F1747', muted: '#6B6590', line: '#E1DBF7', accent: '#6C4CF1', accentInk: '#FFFFFF' },
    { id: 'sand',     name: 'Sand',     tone: 'light', bg: '#F4EFE6', panel: '#FFFDF9', panel2: '#F7F2E9', ink: '#2A2113', muted: '#7A6D58', line: '#E7DEC9', accent: '#A06A1C', accentInk: '#FFFFFF' },
    { id: 'aurora',   name: 'Aurora',   tone: 'dark',  bg: '#06130F', panel: '#0D1F19', panel2: '#142A22', ink: '#E8FFF5', muted: '#86A99A', line: '#1D3A2E', accent: '#30D98B', accentInk: '#04130C' },
    { id: 'plum',     name: 'Plum',     tone: 'dark',  bg: '#12081C', panel: '#1C0F2A', panel2: '#26163A', ink: '#F6EDFF', muted: '#A48FBD', line: '#34214D', accent: '#BF5AF2', accentInk: '#12081C' }
  ];
  var themeById = {}; THEMES.forEach(function (t) { themeById[t.id] = t; });
  /* Accessible colours (WCAG 2.2 AA, 4.5:1): nudge each theme's accent and muted text just enough to read on the
     background and panels, and pick black or white ink for text on the accent. The look stays the same to the eye. */
  function lum(h) { var n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255].map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce(function (a, c, i) { return a + c * [0.2126, 0.7152, 0.0722][i]; }, 0); }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function mixHex(h, to, f) { var n = parseInt(h.slice(1), 16), k = parseInt(to.slice(1), 16); function c(i) { return Math.round(((n >> i) & 255) * (1 - f) + ((k >> i) & 255) * f); } return '#' + ((1 << 24) + (c(16) << 16) + (c(8) << 8) + c(0)).toString(16).slice(1).toUpperCase(); }
  function readable(color, toward, bgs) { var f = 0, c = color; while (f < 1 && bgs.some(function (b) { return ratio(c, b) < 4.5; })) { f += 0.01; c = mixHex(color, toward, f); } return c; }
  THEMES.forEach(function (t) {
    t.accent = readable(t.accent, t.tone === 'light' ? '#000000' : '#FFFFFF', [t.bg, t.panel]);
    t.muted = readable(t.muted, t.ink, [t.bg, t.panel, t.panel2]);
    t.accentInk = ratio('#FFFFFF', t.accent) >= ratio('#000000', t.accent) ? '#FFFFFF' : '#000000';
  });
  function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }

  /* ---------- storage ---------- */
  function get(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }

  var PREFS = Object.assign({ theme: 'auto', font: 'geist', layout: 'grid', density: 'spacious', scale: 'default', desc: true, text: false, resume: true }, get('heytools.prefs.v2', {}));
  /* people who never chose a tile size were on 'comfortable', which felt tight: they move to the roomier 'spacious' once; anyone can switch back in Settings */
  if (!PREFS.densityV2) { if (PREFS.density === 'comfortable') PREFS.density = 'spacious'; PREFS.densityV2 = true; }
  var SCALES = { 'default': 1, large: 1.12, larger: 1.25 };
  if (!PREFS.themeAutoV1) { PREFS.theme = 'auto'; PREFS.themeAutoV1 = 1; put('heytools.prefs.v2', PREFS); }   /* once: follow the system theme */
  if (PREFS.theme !== 'auto' && !themeById[PREFS.theme]) PREFS.theme = 'auto';
  var LAYOUT = get('heytools.layout.v1', { order: [], hidden: [] });
  var RECENT = get('heytools.recent.v1', []);
  function normalizeLayout() {
    var seen = {}, order = [];
    (LAYOUT.order || []).forEach(function (id) { if (byId[id] && !seen[id]) { seen[id] = 1; order.push(id); } });
    TOOLS.forEach(function (t) { if (!seen[t.id]) order.push(t.id); });       // new tools land at the end
    LAYOUT.order = order;
    LAYOUT.hidden = (LAYOUT.hidden || []).filter(function (id) { return byId[id]; });
    LAYOUT.pinned = (LAYOUT.pinned || []).filter(function (id, i, a) { return byId[id] && a.indexOf(id) === i; }).slice(0, 8);
  }
  normalizeLayout();
  /* once: Anti-Theft Guard is no longer pinned by default (it was before) */
  if (!LAYOUT.guardUnpinned) {
    LAYOUT.pinned = (LAYOUT.pinned || []).filter(function (id) { return id !== 'charge-guard'; });
    LAYOUT.guardUnpinned = 1; put('heytools.layout.v1', LAYOUT);
  }
  RECENT = RECENT.filter(function (r) { return r && byId[r.id]; }).slice(0, 12);
  /* first-run answers: put the matching tools first and pin the top few */
  function arrangeFor(ids) {
    ids = ids.filter(function (id) { return byId[id] && !byId[id].appOnly || (byId[id] && NATIVE.isNative); });
    LAYOUT.order = ids.concat(LAYOUT.order.filter(function (id) { return ids.indexOf(id) < 0; }));
    LAYOUT.hidden = (LAYOUT.hidden || []).filter(function (id) { return ids.indexOf(id) < 0; });
    LAYOUT.pinned = ids.slice(0, 6);
    put('heytools.layout.v1', LAYOUT);
    if (typeof render === 'function') render();
  }
  function saveLayout() { put('heytools.layout.v1', LAYOUT); }
  function savePrefs() { put('heytools.prefs.v2', PREFS); }
  function isHidden(id) { return LAYOUT.hidden.indexOf(id) !== -1; }

  /* ---------- state ---------- */
  var current = null, editing = false, netFilter = 'all', cat = 'all';
  var q = $('q'), nav = $('nav'), grid = $('grid'), loading = $('loading');

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'text') n.textContent = attrs[k]; else if (k === 'class') n.className = attrs[k]; else n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }
  function ico(t) { var i = el('span', { 'class': 'ico', 'data-cat': t.cat, 'aria-hidden': 'true' }); i.textContent = t.icon; return i; }
  var toastTimer = 0;
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 2200);
  }

  /* ---------- tool address ----------
     The Android app serves files itself and answers any address without a file name (like /calculator/) with the home page,
     so inside the app every tool must be opened by its real file: /calculator/index.html */
  function toolPath(t) { return '../' + t.id + '/' + (NATIVE.isNative ? 'index.html' : ''); }


  /* ---------- fonts: 10 choices, applied to the app and to every tool ---------- */
  var SYS = ',-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,system-ui,sans-serif';
  var FONTS = [
    { id: 'geist',   name: 'Geist',             kind: 'Modern',  stack: '"Geist"' + SYS },
    { id: 'inter',   name: 'Inter',             kind: 'Modern',  stack: '"Inter"' + SYS },
    { id: 'jakarta', name: 'Plus Jakarta',      kind: 'Modern',  stack: '"Plus Jakarta Sans"' + SYS },
    { id: 'outfit',  name: 'Outfit',            kind: 'Modern',  stack: '"Outfit"' + SYS },
    { id: 'sora',    name: 'Sora',              kind: 'Modern',  stack: '"Sora"' + SYS },
    { id: 'nunito',  name: 'Nunito',            kind: 'Curved',  stack: '"Nunito"' + SYS },
    { id: 'fredoka', name: 'Fredoka',           kind: 'Curved',  stack: '"Fredoka"' + SYS },
    { id: 'poppins', name: 'Poppins',           kind: 'Round',   stack: '"Poppins"' + SYS },
    { id: 'lora',    name: 'Lora',              kind: 'Serif',   stack: '"Lora",Georgia,"Times New Roman",serif' },
    { id: 'jetbrains', name: 'JetBrains Mono',  kind: 'Code',    stack: '"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace' }
  ];
  var fontById = {}; FONTS.forEach(function (f) { fontById[f.id] = f; });
  if (!fontById[PREFS.font]) PREFS.font = 'geist';
  function curFont() { return fontById[PREFS.font] || fontById.geist; }
  /* ---------- theme + preferences ---------- */
  function resolveTheme() {
    if (PREFS.theme !== 'auto') return themeById[PREFS.theme];
    return themeById[window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'];
  }
  function applyTheme() {
    var t = resolveTheme(), s = document.documentElement.style;
    s.setProperty('--bg', t.bg); s.setProperty('--panel', t.panel); s.setProperty('--panel2', t.panel2);
    s.setProperty('--ink', t.ink); s.setProperty('--muted', t.muted); s.setProperty('--line', t.line);
    s.setProperty('--accent', t.accent); s.setProperty('--accent-ink', t.accentInk); s.setProperty('--glass', rgba(t.bg, 0.78));
    s.setProperty('--app-font', curFont().stack);
    document.documentElement.setAttribute('data-font', PREFS.font);
    document.documentElement.setAttribute('data-theme', PREFS.theme);
    try { Object.keys(frames).forEach(function (k) { pushTheme(byId[k], frames[k]); }); } catch (e) { /* frames not ready yet */ }
    document.documentElement.setAttribute('data-tone', t.tone);
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', t.bg);
  }
  function renderThemes() {
    var box = $('themes'); box.textContent = '';
    [{ id: 'auto', name: 'Auto', tone: 'light', bg: '#FFFFFF', panel: '#1C1C1E', accent: '#0A84FF' }].concat(THEMES).forEach(function (t) {
      var sw = el('span', { 'class': 'sw' }, [el('i', { 'class': 'a' }), el('i', { 'class': 'b' }), el('i', { 'class': 'c' })]);
      sw.style.background = t.bg;
      sw.children[0].style.background = t.panel; sw.children[1].style.background = t.accent; sw.children[2].style.background = t.accent;
      if (t.id === 'auto') { sw.style.background = 'linear-gradient(105deg,#F5F5F7 50%,#000 50%)'; sw.children[0].style.background = '#fff'; sw.children[1].style.background = '#006EDC'; sw.children[2].style.background = '#2997FF'; }
      var b = el('button', { 'class': 'theme', type: 'button', role: 'radio', 'aria-checked': String(PREFS.theme === t.id), 'data-theme-id': t.id }, [sw, el('span', { 'class': 'tn', text: t.name })]);
      b.addEventListener('click', function () { PREFS.theme = t.id; savePrefs(); applyTheme(); renderThemes(); });
      box.appendChild(b);
    });
  }
  function renderFonts() {
    var box = $('fonts'); if (!box) return; box.textContent = '';
    FONTS.forEach(function (f) {
      var a = el('span', { 'class': 'fa', text: 'Aa' }); a.style.fontFamily = f.stack;
      var n = el('span', { 'class': 'fn', text: f.name }); n.style.fontFamily = f.stack;
      var b = el('button', { 'class': 'fontopt', type: 'button', role: 'radio', 'aria-checked': String(PREFS.font === f.id), 'data-font-id': f.id }, [a, n, el('span', { 'class': 'fk', text: f.kind })]);
      b.addEventListener('click', function () { PREFS.font = f.id; savePrefs(); applyTheme(); renderFonts(); });
      box.appendChild(b);
    });
  }
  function applyPrefs() {
    var b = document.body;
    b.setAttribute('data-layout', PREFS.layout); b.setAttribute('data-density', PREFS.density); document.documentElement.style.fontSize = (SCALES[PREFS.scale] || 1) * 100 + '%'; document.documentElement.setAttribute('data-scale', PREFS.scale || 'default'); b.setAttribute('data-desc', PREFS.desc ? 'on' : 'off');
    applyTheme();
    var segs = document.querySelectorAll('.seg');
    for (var i = 0; i < segs.length; i++) {
      var key = segs[i].getAttribute('data-pref'), btns = segs[i].querySelectorAll('button');
      for (var j = 0; j < btns.length; j++) btns[j].setAttribute('aria-pressed', String(PREFS[key] === btns[j].getAttribute('data-v')));
    }
    $('optDesc').checked = !!PREFS.desc; $('optText').checked = !!PREFS.text; $('optResume').checked = PREFS.resume !== false;
    $('layoutInfo').textContent = (LAYOUT.hidden.length ? LAYOUT.hidden.length + ' hidden. ' : '') + 'Drag tiles to put the ones you use most first. Hide the ones you do not need.';
  }
  document.querySelectorAll('.seg').forEach(function (s) {
    s.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      PREFS[s.getAttribute('data-pref')] = b.getAttribute('data-v'); savePrefs(); applyPrefs();
    });
  });
  $('optDesc').addEventListener('change', function (e) { PREFS.desc = e.target.checked; savePrefs(); applyPrefs(); });
  $('optText').addEventListener('change', function (e) { PREFS.text = e.target.checked; savePrefs(); applyPrefs(); Object.keys(frames).forEach(function (k) { applyHide(byId[k], frames[k]); }); });
  $('optResume').addEventListener('change', function (e) { PREFS.resume = e.target.checked; savePrefs(); });
  if (window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { if (PREFS.theme === 'auto') applyTheme(); });

  /* ---------- recently used ---------- */
  function recordRecent(id) {
    RECENT = RECENT.filter(function (r) { return r.id !== id; });
    RECENT.unshift({ id: id, t: Date.now() });
    RECENT = RECENT.slice(0, 12); put('heytools.recent.v1', RECENT);
  }
  function ago(ts) {
    var m = Math.round((Date.now() - ts) / 60000);
    if (m < 1) return 'Just now'; if (m < 60) return m + ' min ago';
    var h = Math.round(m / 60); if (h < 24) return h + ' h ago';
    var d = Math.round(h / 24); return d === 1 ? 'Yesterday' : d + ' days ago';
  }
  function clearRecent() { RECENT = []; put('heytools.recent.v1', RECENT); render(); toast('History cleared'); }
  function renderRecent() {
    var box = $('recent'), row = $('recentRow');
    row.textContent = '';
    var list = RECENT.filter(function (r) { return !isHidden(r.id); }).slice(0, 8);
    var show = list.length && !editing && !q.value.trim() && netFilter === 'all' && cat === 'all';
    box.hidden = !show; if (!show) return;
    list.forEach(function (r) {
      var t = byId[r.id];
      row.appendChild(el('a', linkAttrs(t, 'rcard'), [ico(t), el('span', {}, [el('span', { 'class': 'nm', text: t.name }), el('span', { 'class': 'ago', text: ago(r.t) })])]));
    });
  }
  $('clearRecent').addEventListener('click', clearRecent);

  /* ---------- pinned tools: the few you open every day, one tap from the top ---------- */
  function isPinned(id) { return (LAYOUT.pinned || []).indexOf(id) !== -1; }
  function togglePin(id) {
    LAYOUT.pinned = LAYOUT.pinned || [];
    var i = LAYOUT.pinned.indexOf(id);
    if (i === -1) {
      if (LAYOUT.pinned.length >= 8) { toast('You can pin up to 8 tools'); return; }
      LAYOUT.pinned.push(id); toast('Pinned to the top');
    } else { LAYOUT.pinned.splice(i, 1); toast('Unpinned'); }
    saveLayout(); render();
    var b = grid.querySelector('[data-id="' + id + '"] .pin'); if (b) b.focus();
  }
  function renderPinned() {
    var box = $('pinned'), row = $('pinnedRow');
    row.textContent = '';
    var list = (LAYOUT.pinned || []).filter(function (id) { return !isHidden(id); }).map(function (id) { return byId[id]; });
    var show = list.length && !editing && !q.value.trim() && netFilter === 'all' && cat === 'all';
    box.hidden = !show; if (!show) return;
    list.forEach(function (t) {
      row.appendChild(el('a', linkAttrs(t, 'rcard'), [ico(t), el('span', {}, [el('span', { 'class': 'nm', text: t.name })])]));
    });
  }
  $('sheetClearRecent').addEventListener('click', function () { clearRecent(); });

  /* ---------- offline "saved" status ---------- */
  var saved = {};
  function checkSaved() {
    if (NATIVE.isNative) { TOOLS.forEach(function (t) { saved[t.id] = true; }); paintSaved(); return; }
    if (!('caches' in window)) return;
    caches.keys().then(function (keys) {
      var names = keys.filter(function (k) { return k.indexOf('heytools-app-') === 0; }).sort();
      if (!names.length) return;
      return caches.open(names.pop()).then(function (c) {
        return Promise.all(TOOLS.filter(function (t) { return !t.external; }).map(function (t) {
          return c.match('../' + t.id + '/', { ignoreSearch: true }).then(function (r) { saved[t.id] = !!r; });
        }));
      });
    }).then(paintSaved).catch(function () {});
  }
  function paintSaved() {
    var nodes = document.querySelectorAll('[data-saved]');
    for (var i = 0; i < nodes.length; i++) {
      var id = nodes[i].getAttribute('data-saved'), t = byId[id];
      if (t.net === 'online') { nodes[i].textContent = 'Always needs internet'; nodes[i].className = 'saved'; }
      else if (saved[id]) { nodes[i].textContent = NATIVE.isNative ? '✓ Built into the app' : '✓ Saved on this device'; nodes[i].className = 'saved ok'; }
      else { nodes[i].textContent = 'First time needs internet'; nodes[i].className = 'saved'; }
    }
  }

  /* ---------- filtering ---------- */
  function visibleTools() { return LAYOUT.order.filter(function (id) { return !isHidden(id); }).map(function (id) { return byId[id]; }); }
  function matches(t) {
    if (netFilter !== 'all' && t.net !== netFilter) return false;
    if (cat !== 'all' && t.cat !== cat) return false;
    var term = q.value.trim().toLowerCase();
    if (!term) return true;
    return window.HeySearch ? window.HeySearch.score(t, term) > 0 : (t.name + ' ' + t.desc).toLowerCase().indexOf(term) !== -1;
  }
  function linkAttrs(t, cls) {
    return t.external ? { 'class': cls, href: t.external, target: '_blank', rel: 'noopener noreferrer' } : { 'class': cls, href: '#/' + t.id };
  }

  /* ---------- rendering ---------- */
  function render() {
    renderCats(); renderNav(); renderGrid(); renderPinned(); renderRecent(); renderTray(); paintSaved();
    var hidden = LAYOUT.hidden.length;
    $('homeSub').textContent = visibleTools().length + ' tools' + (hidden ? ' · ' + hidden + ' hidden' : '') + ' · Version ' + (window.HEY_VERSION || '1.0');
    var active = netFilter !== 'all' ? 1 : 0;
    $('filterCount').hidden = !active; $('filterCount').textContent = active;
  }
  function renderCats() {
    var box = $('cats'); box.textContent = '';
    $('bar').hidden = editing;
    if (editing) return;
    var present = {}; visibleTools().forEach(function (t) { present[t.cat] = 1; });
    if (cat !== 'all' && !present[cat]) cat = 'all';
    [{ id: 'all', label: 'All' }].concat(CATS.filter(function (c) { return present[c.id]; })).forEach(function (c) {
      var b = el('button', { 'class': 'chip-btn', type: 'button', role: 'tab', 'aria-selected': String(cat === c.id), text: c.label });
      b.addEventListener('click', function () { cat = c.id; render(); });
      box.appendChild(b);
    });
  }
  function renderNav() {
    nav.textContent = '';
    visibleTools().forEach(function (t) {
      var a = el('a', linkAttrs(t, 'nav-item'), [ico(t), el('span', { 'class': 'nm', text: t.name }), el('span', { 'class': 'dot ' + t.net, title: NET[t.net] })]);
      if (t.id === current) a.setAttribute('aria-current', 'page');
      nav.appendChild(a);
    });
  }
  function card(t) {
    var nameEl = el('span', { 'class': 'name', text: t.name });
    var main = el('a', linkAttrs(t, 'tool-main'), [ico(t), el('span', { 'class': 'meta' }, [nameEl, el('span', { 'class': 'desc', text: t.desc })])]);
    var status = el('div', { 'class': 'status' }, [el('span', { 'class': 'st ' + t.net }, [el('i', { 'class': 'dot ' + t.net }), document.createTextNode(NET[t.net])])]);
    if (t.external) { status.appendChild(el('span', { 'class': 'sep', text: '·' })); status.appendChild(el('span', { 'class': 'saved', text: 'Opens its own site' })); }
    else if (t.net !== 'online') { status.appendChild(el('span', { 'class': 'sep', text: '·' })); status.appendChild(el('span', { 'class': 'saved', 'data-saved': t.id })); }
    var extra = t.netNote || (t.perm ? PERM_LABEL[t.perm] : '');
    var a = el('article', { 'class': 'tool', 'data-id': t.id }, [main, extra ? el('div', { 'class': 'note-line', text: extra }) : null, status]);
    var h = el('button', { 'class': 'handle', type: 'button', 'aria-label': 'Drag to reorder ' + t.name + '. With the keyboard, use arrow keys.', title: 'Drag to reorder' }); h.textContent = '⠿';
    var e = el('button', { 'class': 'eye', type: 'button', 'aria-label': 'Hide ' + t.name, title: 'Hide' }); e.textContent = 'Hide';
    a.appendChild(h); a.appendChild(e);
    var pn = el('button', { 'class': 'pin', type: 'button', 'aria-pressed': String(isPinned(t.id)), 'aria-label': (isPinned(t.id) ? 'Unpin ' : 'Pin ') + t.name, title: isPinned(t.id) ? 'Unpin' : 'Pin to the top' });
    pn.textContent = isPinned(t.id) ? '★' : '☆';
    pn.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); togglePin(t.id); });
    a.appendChild(pn);
    return a;
  }
  function renderGrid() {
    grid.textContent = '';
    var list = editing ? visibleTools() : visibleTools().filter(matches);
    var term = q.value.trim();
    if (!editing && term && window.HeySearch) {
      var sc = {}; list.forEach(function (t, i) { sc[t.id] = [window.HeySearch.score(t, term), i]; });
      list = list.slice().sort(function (a, b) { return sc[b.id][0] - sc[a.id][0] || sc[a.id][1] - sc[b.id][1]; });
    }
    list.forEach(function (t) { grid.appendChild(card(t)); });
    var empty = $('empty');
    empty.hidden = list.length > 0;
    if (!list.length) empty.textContent = visibleTools().length ? 'No tools match. Clear the search or filter.' : 'Every tool is hidden. Tap Customize to bring some back.';
    document.body.classList.toggle('editing', editing);
  }
  function renderTray() {
    var tray = $('tray'), box = $('trayList');
    box.textContent = '';
    var hid = LAYOUT.hidden.map(function (id) { return byId[id]; });
    tray.hidden = !(editing && hid.length);
    hid.forEach(function (t) {
      var b = el('button', { 'class': 'tray-item', type: 'button', 'aria-label': 'Show ' + t.name }, [ico(t), el('span', { text: t.name + '  +' })]);
      b.addEventListener('click', function () { setHidden(t.id, false); });
      box.appendChild(b);
    });
  }
  function setHidden(id, hide) {
    var i = LAYOUT.hidden.indexOf(id);
    if (hide && i === -1) LAYOUT.hidden.push(id);
    if (!hide && i !== -1) LAYOUT.hidden.splice(i, 1);
    saveLayout(); applyPrefs(); render();
  }

  /* ---------- customize mode: drag to reorder, hide / unhide ---------- */
  function setEditing(on) {
    editing = on;
    if (on) { q.value = ''; netFilter = 'all'; cat = 'all'; $('filterPanel').hidden = true; $('filterBtn').setAttribute('aria-expanded', 'false'); if (current) location.hash = '#/'; }
    $('editBar').hidden = !on; $('firstNoteBox').hidden = on || !!get('heytools.note.closed.v1', false); document.querySelector('.searchbox').hidden = on;
    render();
  }
  function persistOrderFromDom() {
    var ids = [].map.call(grid.querySelectorAll('.tool'), function (n) { return n.getAttribute('data-id'); });
    LAYOUT.order = ids.concat(LAYOUT.order.filter(function (id) { return ids.indexOf(id) === -1; }));
    saveLayout();
  }
  var drag = null, raf = 0;
  grid.addEventListener('pointerdown', function (e) {
    if (!editing) return;
    var eye = e.target.closest('.eye');
    if (eye) { setHidden(eye.closest('.tool').getAttribute('data-id'), true); return; }
    var h = e.target.closest('.handle'); if (!h) return;
    e.preventDefault();
    var cardEl = h.closest('.tool'), r = cardEl.getBoundingClientRect();
    drag = { card: cardEl, gx: e.clientX - r.left, gy: e.clientY - r.top, x: e.clientX, y: e.clientY, id: e.pointerId };
    cardEl.classList.add('dragging');
    try { h.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    moveDrag(); raf = requestAnimationFrame(loop);
  });
  grid.addEventListener('pointermove', function (e) { if (drag && e.pointerId === drag.id) { drag.x = e.clientX; drag.y = e.clientY; moveDrag(); } });
  function endDrag(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    cancelAnimationFrame(raf);
    drag.card.classList.remove('dragging'); drag.card.style.transform = '';
    drag = null; persistOrderFromDom();
  }
  grid.addEventListener('pointerup', endDrag);
  grid.addEventListener('pointercancel', endDrag);
  function moveDrag() {
    if (!drag) return;
    var c = drag.card;
    c.style.transform = '';
    var cards = [].slice.call(grid.querySelectorAll('.tool')).filter(function (n) { return n !== c; });
    for (var i = 0; i < cards.length; i++) {
      var b = cards[i].getBoundingClientRect();
      if (drag.x >= b.left && drag.x <= b.right && drag.y >= b.top && drag.y <= b.bottom) {
        var targetIsBefore = !!(c.compareDocumentPosition(cards[i]) & Node.DOCUMENT_POSITION_PRECEDING);
        grid.insertBefore(c, targetIsBefore ? cards[i] : cards[i].nextSibling);
        break;
      }
    }
    var n = c.getBoundingClientRect();
    c.style.transform = 'translate(' + (drag.x - drag.gx - n.left) + 'px,' + (drag.y - drag.gy - n.top) + 'px)';
  }
  function loop() {                                   // scroll the page while dragging near an edge
    if (!drag) return;
    var home = $('home'), r = home.getBoundingClientRect(), edge = 80, speed = 0;
    if (drag.y < r.top + edge) speed = -Math.ceil((r.top + edge - drag.y) / 5);
    else if (drag.y > r.bottom - edge) speed = Math.ceil((drag.y - (r.bottom - edge)) / 5);
    if (speed) { home.scrollTop += speed; moveDrag(); }
    raf = requestAnimationFrame(loop);
  }
  grid.addEventListener('keydown', function (e) {       // keyboard reordering
    var h = e.target.closest && e.target.closest('.handle'); if (!editing || !h) return;
    var c = h.closest('.tool'), prev = e.key === 'ArrowLeft' || e.key === 'ArrowUp', next = e.key === 'ArrowRight' || e.key === 'ArrowDown';
    if (!prev && !next) return;
    e.preventDefault();
    if (prev && c.previousElementSibling) grid.insertBefore(c, c.previousElementSibling);
    if (next && c.nextElementSibling) grid.insertBefore(c, c.nextElementSibling.nextSibling);
    persistOrderFromDom(); h.focus();
  });
  grid.addEventListener('click', function (e) {
    var eye = editing && e.detail === 0 && e.target.closest('.eye');   // keyboard activation
    if (eye) setHidden(eye.closest('.tool').getAttribute('data-id'), true);
  });
  $('customizeBtn').addEventListener('click', function () { setEditing(true); });
  $('doneEdit').addEventListener('click', function () { setEditing(false); });
  $('resetLayout').addEventListener('click', function () {
    if (!confirm('Reset to the default order and show all tools?')) return;
    LAYOUT = { order: TOOLS.map(function (t) { return t.id; }), hidden: [], pinned: LAYOUT.pinned || [] }; normalizeLayout(); saveLayout(); applyPrefs(); render();
  });
  $('sheetReset').addEventListener('click', function () { $('resetLayout').click(); });

  /* ---------- filter + search ---------- */
  $('filterBtn').addEventListener('click', function () {
    var p = $('filterPanel'); p.hidden = !p.hidden;
    $('filterBtn').setAttribute('aria-expanded', String(!p.hidden));
  });
  document.querySelectorAll('[data-net]').forEach(function (b) {
    b.addEventListener('click', function () { netFilter = b.getAttribute('data-net'); syncFilterButtons(); render(); });
  });
  function syncFilterButtons() {
    document.querySelectorAll('[data-net]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-net') === netFilter)); });
  }
  q.addEventListener('input', function () { render(); });
  q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var f = grid.querySelector('.tool-main'); if (f) f.click(); } });

  /* ---------- settings sheet ---------- */
  function sheetOpen() { return !$('sheetWrap').hidden; }
  function openSheet() { applyPrefs(); renderThemes(); renderFonts(); if (window.paintSettingsExtras) window.paintSettingsExtras(); $('sheetWrap').hidden = false; $('closeSheet').focus(); }
  function closeSheet() { $('sheetWrap').hidden = true; }
  $('openSettings').addEventListener('click', openSheet);
  $('topSettings').addEventListener('click', openSheet);
  $('closeSheet').addEventListener('click', closeSheet);
  $('sheetScrim').addEventListener('click', closeSheet);
  $('sheetCustomize').addEventListener('click', function () { closeSheet(); showHome(); setEditing(true); });

  /* ---------- permission gate ---------- */
  var PKEY = 'heytools.perm.';
  function permDone(id) { try { return localStorage.getItem(PKEY + id) === '1'; } catch (e) { return false; } }
  function setPermDone(id) { try { localStorage.setItem(PKEY + id, '1'); } catch (e) { /* ignore */ } }
  var pendingFiles = null;
  var GATE = {
    video:  { title: 'Allow access to your videos', web: 'Pick the folder where your videos live (for example Movies or DCIM). HeyTools lists every video inside it. Files are never uploaded.', nat: 'HeyTools will find every video on this phone so you can play them. Files are never uploaded.', ok: 'Allow access' },
    audio:  { title: 'Allow access to your music', web: 'Pick your Music folder. HeyTools adds every song inside it to the player. Files are never uploaded.', nat: 'HeyTools will find every song on this phone so you can play them. Files are never uploaded.', ok: 'Allow access' },
    camera: { title: 'Allow the camera', web: 'The scanner reads codes from your camera on this device. Nothing is recorded or uploaded.', nat: 'The scanner reads codes from your camera on this device. Nothing is recorded or uploaded.', ok: 'Allow camera' },
    mic:    { title: 'Allow microphone and camera', web: 'The recorder needs these to capture voice and video. Recordings stay on your device.', nat: 'The recorder needs these to capture voice and video. Recordings stay on your device.', ok: 'Allow access' },
    torch:  { title: 'Allow the camera for the torch', web: 'Phones switch the flashlight through the camera. Nothing is recorded or saved.', nat: 'Phones switch the flashlight through the camera. Nothing is recorded or saved.', ok: 'Allow camera' },
    geo:    { title: 'Allow camera and location', web: 'Geo Camera puts the place, time and weather on each photo. It needs the camera and your location. Photos stay on your device.', nat: 'Geo Camera puts the place, time and weather on each photo. It needs the camera and your location. Photos stay on your device.', ok: 'Allow access' },
    motion: { title: 'Allow motion sensors', web: 'This tool reads your phone sensors to find direction and tilt. Nothing leaves your device.', nat: 'This tool reads your phone sensors to find direction and tilt. Nothing leaves your device.', ok: 'Allow sensors' }
  };
  var MEDIA_AUDIO = /\.(mp3|m4a|aac|wav|flac|ogg|oga|opus|weba)$/i;
  function idbPut(handle) {
    return new Promise(function (res) {
      try {
        var r = indexedDB.open('vp3', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('d', { keyPath: 'name' }); };
        r.onsuccess = function () {
          var tx = r.result.transaction('d', 'readwrite');
          tx.objectStore('d').put({ name: handle.name, handle: handle });
          tx.oncomplete = function () { res(true); }; tx.onerror = tx.onabort = function () { res(false); };
        };
        r.onerror = function () { res(false); };
      } catch (e) { res(false); }
    });
  }
  async function walkAudio(dir, out) {
    for await (var entry of dir.entries()) {
      if (out.length > 5000) return;
      var n = entry[0], h = entry[1];
      if (h.kind === 'directory') { if (n.charAt(0) !== '.') await walkAudio(h, out); }
      else if (MEDIA_AUDIO.test(n)) { try { out.push(await h.getFile()); } catch (e) { /* skip */ } }
    }
  }
  function pickFilesFallback(accept) {
    return new Promise(function (res) {
      var i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.accept = accept;
      i.onchange = function () { res([].slice.call(i.files)); }; i.oncancel = function () { res([]); }; i.click();
    });
  }
  function stopTracks(st) { st.getTracks().forEach(function (x) { x.stop(); }); }
  function askPermission(t, msg) {
    var kind = t.perm;
    if (NATIVE.hasMedia && (kind === 'video' || kind === 'audio')) {
      return NATIVE.ensure(kind).then(function (ok) { if (!ok) throw new Error('denied'); });
    }
    if (kind === 'video') {
      if (window.showDirectoryPicker) {
        return showDirectoryPicker({ id: 'vp-media', mode: 'read', startIn: 'videos' })
          .catch(function (e) { if (e.name === 'TypeError') return showDirectoryPicker({ mode: 'read' }); throw e; })
          .then(function (h) { return idbPut(h); });
      }
      msg.textContent = 'This browser cannot open folders. Use Import in the player to select videos.';
      return Promise.resolve();
    }
    if (kind === 'audio') {
      if (window.showDirectoryPicker) {
        return showDirectoryPicker({ id: 'mp-media', mode: 'read', startIn: 'music' })
          .catch(function (e) { if (e.name === 'TypeError') return showDirectoryPicker({ mode: 'read' }); throw e; })
          .then(function (h) { var out = []; msg.textContent = 'Reading your music…'; return walkAudio(h, out).then(function () { pendingFiles = out; }); });
      }
      return pickFilesFallback('audio/*').then(function (f) { pendingFiles = f; });
    }
    if (kind === 'camera' || kind === 'mic' || kind === 'torch') {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.resolve();
      return navigator.mediaDevices.getUserMedia(kind === 'mic' ? { audio: true, video: true } : { video: { facingMode: 'environment' } })
        .then(stopTracks)
        .catch(function (e) {
          if (kind === 'mic') return navigator.mediaDevices.getUserMedia({ audio: true }).then(stopTracks);
          throw e;
        });
    }
    if (kind === 'geo') {
      var cam = (navigator.mediaDevices && navigator.mediaDevices.getUserMedia)
        ? navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(stopTracks) : Promise.resolve();
      return cam.then(function () {                      // a refused location does not block the camera
        return new Promise(function (res) {
          if (!navigator.geolocation) return res();
          navigator.geolocation.getCurrentPosition(function () { res(); }, function () { res(); }, { timeout: 8000 });
        });
      });
    }
    if (kind === 'motion') {
      var D = window.DeviceOrientationEvent;
      if (D && typeof D.requestPermission === 'function') return D.requestPermission().then(function (r) { if (r !== 'granted') throw new Error('denied'); });
    }
    return Promise.resolve();
  }
  function showGate(t) {
    var g = GATE[t.perm], box = $('gate');
    box.textContent = '';
    var msg = el('p', { 'class': 'gate-msg', role: 'status', 'aria-live': 'polite' });
    var ok = el('button', { 'class': 'btn primary', type: 'button', text: g.ok });
    var later = el('button', { 'class': 'btn', type: 'button', text: 'Not now' });
    ok.addEventListener('click', function () {
      ok.disabled = true;
      Promise.resolve(askPermission(t, msg)).then(function () { setPermDone(t.id); hideGate(); loadTool(t); }).catch(function (e) {
        ok.disabled = false;
        msg.textContent = (e && e.name === 'AbortError') ? 'No folder chosen. Try again or tap Not now.' : 'Permission was not granted. You can allow it in your phone settings, or tap Not now.';
      });
    });
    later.addEventListener('click', function () { hideGate(); loadTool(t); });
    box.appendChild(el('div', { 'class': 'gate-card', role: 'dialog', 'aria-label': g.title }, [ico(t), el('h2', { text: g.title }), el('p', { text: NATIVE.hasMedia ? g.nat : g.web }), el('div', { 'class': 'row' }, [ok, later]), msg]));
    box.hidden = false; loading.classList.add('done'); ok.focus();
  }
  function hideGate() { $('gate').hidden = true; }

  /* ---------- opening tools ---------- */
  /* ---------- one frame per tool ----------
     Leaving a tool that is playing music or video keeps its frame alive (hidden), so the sound does not stop.
     Every other tool is unloaded when you leave it, which keeps the phone fast. */
  var frames = {}, framesBox = $('frames'), svcOn = false, pendingMediaAction = null;
  function makeFrame(t) {
    var f = document.createElement('iframe');
    f.className = 'tool-frame'; f.title = t.name; f.setAttribute('data-id', t.id); f.setAttribute('allow', framesBox.getAttribute('data-allow') || ''); f.setAttribute('allowfullscreen', '');
    f.addEventListener('load', function () { onFrameLoad(t, f); });
    framesBox.appendChild(f); frames[t.id] = f; return f;
  }
  function showFrame(id) { Object.keys(frames).forEach(function (k) { frames[k].hidden = (k !== id); }); }
  function dropFrame(id) { var f = frames[id]; if (!f) return; try { f.src = 'about:blank'; } catch (e) { /* ignore */ } f.remove(); delete frames[id]; }
  function activeFrame() { return current ? frames[current] : null; }
  function mediaAvailable(f) {
    try {
      var d = f.contentDocument; if (!d) return false;
      if (d.body && d.body.classList.contains('playing')) return true;
      return d.body && d.body.dataset.mediaReady === 'true';
    } catch (e) { return false; }
  }
  function mediaPlaying(f) {
    try {
      var d = f.contentDocument; if (!d) return false;
      if (d.body && d.body.classList.contains('playing')) return true;
      var els = mediaEls(f);
      for (var i = 0; i < els.length; i++) if (!els[i].paused && !els[i].ended && els[i].readyState > 2) return true;
    } catch (e) { /* ignore */ }
    return false;
  }
  function leave(id) {
    var t = byId[id], f = frames[id]; if (!f) return;
    if (t && t.media && mediaAvailable(f)) { f.hidden = true; syncPlayback(); }
    else if (t && t.keep && keepBusy(f)) { f.hidden = true; syncPlayback(); }      // a long job (compressing, removing a background...) carries on out of sight
    else { dropFrame(id); syncPlayback(); }
  }
  /* the Android foreground service keeps the app alive while something plays; the bar lets you get back to it */
  function playingFrames() { return Object.keys(frames).filter(function (k) { return byId[k] && byId[k].media && mediaAvailable(frames[k]); }); }
  var hiddenAt = 0, appHidden = false;
  /* Background and lock screen: when the app is hidden while a song or video plays, Android's own foreground player takes over the sound
     (it does not depend on the web page staying alive). When you come back, the page gets the position back and carries on. */
  var handoff = null;
  var plogBuf = null, plogTimer = 0;
  function plog(msg) {
    try {
      if (!plogBuf) plogBuf = JSON.parse(localStorage.getItem('heytools.playlog') || '[]');
      var t = new Date();
      plogBuf.push(('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2) + ':' + ('0' + t.getSeconds()).slice(-2) + ' ' + String(msg).slice(0, 170));
      if (plogBuf.length > 60) plogBuf = plogBuf.slice(-60);
      if (!plogTimer) plogTimer = setTimeout(function () { plogTimer = 0; try { localStorage.setItem('heytools.playlog', JSON.stringify(plogBuf)); } catch (e) { /* ignore */ } }, 1500);
    } catch (e) { /* ignore */ }
  }

  /* ---------- error log: the last 30 errors, kept on this device only, so a bug report can say what broke ---------- */
  var errBuf = null, errTimer = 0;
  function errLoad() { if (!errBuf) { try { errBuf = JSON.parse(localStorage.getItem('heytools.errlog') || '[]'); } catch (e) { errBuf = []; } } return errBuf; }
  function errAdd(where, e) {
    try {
      var buf = errLoad(), msg = String((e && (e.message || e.reason && (e.reason.message || e.reason))) || e || 'error').replace(/^Uncaught (\w+: )?/, '').replace(/\s+/g, ' ').slice(0, 140);
      var src = e && e.filename ? ' @' + String(e.filename).split('/').slice(-2).join('/').split('?')[0] + ':' + (e.lineno || 0) : '';
      var last = buf[buf.length - 1], line = new Date().toISOString().slice(0, 19).replace('T', ' ') + ' [' + where + '] ' + msg + src;
      if (last && last.slice(20) === line.slice(20)) return;      /* the same error repeating is one line */
      buf.push(line); if (buf.length > 30) errBuf = buf.slice(-30);
      if (!errTimer) errTimer = setTimeout(function () { errTimer = 0; try { localStorage.setItem('heytools.errlog', JSON.stringify(errBuf || buf)); } catch (x) { /* ignore */ } }, 800);
    } catch (x) { /* the logger must never throw */ }
  }
  window.addEventListener('error', function (e) { errAdd('app', e); });
  window.addEventListener('unhandledrejection', function (e) { errAdd('app', e); });
  function errWatchFrame(t, d) {
    try {
      if (!d || d.__heyErr || !d.defaultView) return; d.__heyErr = 1;
      d.defaultView.addEventListener('error', function (e) { errAdd(t.id, e); });
      d.defaultView.addEventListener('unhandledrejection', function (e) { errAdd(t.id, e); });
    } catch (x) { /* cross-origin */ }
  }
  function diagText() {
    var info = NATIVE.appInfo ? NATIVE.appInfo().catch(function () { return null; }) : Promise.resolve(null);
    return info.then(function (i) {
      return 'HeyTools diagnostics\n' + (i ? 'Build ' + i.build + ' (v' + i.version + ')\n' : 'Web app\n') + navigator.userAgent + '\nTheme ' + PREFS.theme + ', font ' + PREFS.font + '\n\n' + (errLoad().join('\n') || 'No errors recorded.');
    });
  }
  function mediaEls(f) {
    var list = [];
    try { list = Array.prototype.slice.call(f.contentDocument.querySelectorAll('video,audio')); } catch (e) { /* ignore */ }
    try { (f.contentWindow.__heyMedia || []).forEach(function (e) { if (list.indexOf(e) < 0) list.push(e); }); } catch (e) { /* ignore */ }
    return list;
  }
  function playingElement(f) {
    try {
      var els = mediaEls(f), i;
      for (i = 0; i < els.length; i++) if (!els[i].paused && !els[i].ended && els[i].readyState > 2) return els[i];
      /* the page says it is playing but the element already stopped (the phone paused it as the screen went off): still hand it over */
      if (f.contentDocument.body.classList.contains('playing'))
        for (i = 0; i < els.length; i++) if (!els[i].ended && (els[i].currentSrc || els[i].src) && els[i].currentTime > 0) return els[i];
      plog('no playing audio (' + (f.contentDocument.body.dataset.mkind || 'nothing loaded') + '): ' + els.map(function (e) { return (e.paused ? 'paused' : 'playing') + '/rs' + e.readyState + '/' + String(e.currentSrc || e.src || 'no-src').slice(0, 12); }).join(', '));
    } catch (e) { /* ignore */ }
    return null;
  }
  /* A song picked on the phone lives in the page as a blob that Android's own player cannot open, so it is copied once into app storage. */
  var prepared = {};
  window.__heyLog = plog;
  window.__heyPrepare = function (blobUrl, blob) {
    try {
      if (!NATIVE.isNative || !NATIVE.cacheAudio || !blob || prepared[blobUrl] || blob.size > 400 * 1024 * 1024) return;
      var rec = prepared[blobUrl] = { ready: false, path: '' }, key = 'a' + blob.size + '_' + Date.now().toString(36), pos = 0, STEP = 384 * 1024;
      plog('copying song for background play (' + Math.round(blob.size / 1048576 * 10) / 10 + ' MB)');
      (function next() {
        if (pos >= blob.size && pos > 0) { rec.ready = true; plog('song copy ready'); return; }
        var r = new FileReader();
        r.onload = function () {
          var b64 = String(r.result).split(',')[1] || '';
          NATIVE.cacheAudio(key, b64, pos === 0).then(function (res) { rec.path = res && res.path; pos += STEP; if (pos >= blob.size) { rec.ready = true; plog('song copy ready'); } else setTimeout(next, 0); })
            .catch(function (e) { delete prepared[blobUrl]; plog('song copy failed: ' + ((e && e.message) || e)); });
        };
        r.onerror = function () { delete prepared[blobUrl]; plog('song copy failed: cannot read file'); };
        r.readAsDataURL(blob.slice(pos, pos + STEP));
      })();
    } catch (e) { plog('song copy error: ' + e); }
  };
  function nativeSource(src) {
    if (!src) return '';
    if (src.indexOf('blob:') === 0) { var p = prepared[src]; return p && p.ready && p.path ? 'file://' + p.path : ''; }
    var base = location.origin + '/_capacitor_file_';
    if (src.indexOf(base) === 0) { try { return 'file://' + decodeURIComponent(src.slice(base.length)); } catch (e) { return ''; } }
    if (/^https?:\/\//.test(src) && src.indexOf(location.origin) !== 0) return src;
    return '';                                                   // blob and embedded players cannot be handed over
  }
  function startHandoff(force) {
    if (handoff || !NATIVE.isNative || !NATIVE.startNativeAudio || (!force && !document.hidden)) return;
    var ids = playingFrames(); if (!ids.length) { if (Object.keys(frames).some(function (k) { return byId[k] && byId[k].media; })) plog('a player is open but not ready to hand over'); return; }
    var id = ids[0], f = frames[id], el = f && playingElement(f); if (!el) return;
    var src = nativeSource(el.currentSrc || el.src); if (!src) { plog(id + ': cannot hand over ' + String(el.currentSrc || el.src).slice(0, 14) + ((el.currentSrc || el.src || '').indexOf('blob:') === 0 ? ' (song copy not ready yet)' : '')); return; }
    plog('handing ' + id + ' to Android: ' + src.slice(-40));
    var d = null; try { d = f.contentDocument; } catch (e) { /* ignore */ }
    var tn = d && d.getElementById(id === 'music-player' ? 'nTitle' : 'tt'), ta = d && d.getElementById(id === 'music-player' ? 'nArtist' : 'mt');
    handoff = { id: id, el: el };
    f.__ctlAt = Date.now();
    /* stop the page's own sound first, then read where it stopped, so the song does not repeat the last second */
    var pos = el.currentTime || 0;
    try { f.__ctlAt = Date.now(); el.pause(); pos = el.currentTime || pos; } catch (e) { /* ignore */ }
    var p = NATIVE.startNativeAudio(src, (tn && tn.textContent.trim()) || byId[id].name, (ta && ta.textContent.trim()) || byId[id].name, Math.round(pos * 1000));
    Promise.resolve(p).catch(function (e) { handoff = null; plog('Android refused: ' + ((e && e.message) || e)); try { f.__ctlAt = Date.now(); el.play(); } catch (x) { /* ignore */ } });
  }
  function endHandoff() {
    var h = handoff; if (!h) return; handoff = null;
    NATIVE.getNativeAudioState().then(function (s) {
      plog('back in app; Android player ' + (s && s.active ? ((s.playing ? 'was playing at ' : 'paused at ') + Math.round((s.position || 0) / 1000) + 's') : 'was not active') + (s && s.error ? ' | ' + s.error : ''));
      try { NATIVE.controlNativeAudio('stop'); } catch (e) { /* ignore */ }
      var el = h.el; if (!el || !s || !s.active) return;
      var pos = (s.position || 0) / 1000;
      var resume = function (n) {
        try { if (pos > 0 && Math.abs(el.currentTime - pos) > 1.5) el.currentTime = pos; } catch (e) { plog('could not seek the page player: ' + e); }
        if (!s.playing) { plog('Android player was paused, page left paused at ' + Math.round(pos) + 's'); return; }
        var pr; try { pr = el.play(); } catch (e) { plog('page play threw: ' + e); }
        Promise.resolve(pr).then(function () {
          setTimeout(function () {
            if (el.paused && n < 3) { plog('page paused again right after resuming, retry ' + n); resume(n + 1); }
            else plog('page ' + (el.paused ? 'still paused' : 'playing again') + ' at ' + Math.round(el.currentTime) + 's');
          }, 900);
        }, function (err) { plog('page could not resume: ' + ((err && err.name) || err)); if (n < 3) setTimeout(function () { resume(n + 1); }, 600); });
      };
      resume(1);
    }).catch(function () { /* ignore */ });
  }
  function forwardMedia(action) {
    window.dispatchEvent(new CustomEvent('heytools:media-action', { detail: { action: action } }));
    if (document.hidden) setTimeout(startHandoff, 1800);        // the next song is a new file: hand that one over too
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { appHidden = true; hiddenAt = Date.now(); startHandoff(); } else { appHidden = false; endHandoff(); }
  });
  if (NATIVE.isNative) {
    if (NATIVE.onNativeAudioEnded) NATIVE.onNativeAudioEnded(function () { handoff = null; forwardMedia('next'); });
    if (NATIVE.onNativeMediaAction) NATIVE.onNativeMediaAction(function (ev) {
      var a = ev && ev.action; if (!a) return;
      handoff = null; try { NATIVE.controlNativeAudio('stop'); } catch (e) { /* ignore */ }
      forwardMedia(a);
    });
  }
  function guardMedia(f) {
    if (!f || f.__guard) return;
    var d; try { d = f.contentDocument; } catch (e) { return; }
    if (!d) return; f.__guard = true; f.__userAt = 0; f.__ctlAt = 0;
    ['pointerdown', 'touchstart', 'keydown', 'click'].forEach(function (n) { d.addEventListener(n, function () { f.__userAt = Date.now(); }, true); });
    var tries = 0;
    d.addEventListener('pause', function (e) {
      var m = e.target, now = Date.now();
      if (!m || m.ended || !hiddenAt || now - hiddenAt > 4000) { tries = 0; return; }     // only the pause that Android causes when the app is hidden
      if (now - f.__userAt < 1500 || now - f.__ctlAt < 2500) return;                       // the person (or the notification buttons) paused it
      if (tries++ > 3) return;
      setTimeout(function () { try { var p = m.play(); if (p && p.catch) p.catch(function () {}); } catch (err) { /* ignore */ } }, 200);
    }, true);
    d.addEventListener('playing', function () { tries = 0; }, true);
  }
  var currentMediaControlId = null;
  /* tools that run long jobs set <body data-busy="true"> while they work */
  function keepBusy(f) { try { return !!(f && f.contentDocument && f.contentDocument.body && f.contentDocument.body.dataset.busy === 'true'); } catch (e) { return false; } }
  var workOn = false;
  function syncWork() {
    var busy = Object.keys(frames).filter(function (k) { return byId[k] && byId[k].keep && keepBusy(frames[k]); });
    Object.keys(frames).forEach(function (k) { if (k !== current && byId[k] && byId[k].keep && busy.indexOf(k) === -1) dropFrame(k); });
    if (!NATIVE.isNative || !NATIVE.startWork) return;
    if (busy.length && !workOn) { workOn = true; NATIVE.startWork(byId[busy[0]].name + ' is working…', 'Keeps going if you switch to another app'); }
    else if (!busy.length && workOn) { workOn = false; NATIVE.stopWork(); }
  }
  function syncPlayback() {
    syncWork();
    var live = playingFrames();
    currentMediaControlId = live.length ? live[0] : null;
    if (currentMediaControlId) put('heytools.media.active', currentMediaControlId);
    Object.keys(frames).forEach(function (k) { if (k !== current && byId[k] && byId[k].media && live.indexOf(k) === -1) dropFrame(k); });   // paused and out of sight: free the memory
    var other = live.filter(function (k) { return k !== current; });
    var bar = $('nowp');
    if (other.length) {
      var t = byId[other[0]], tf = frames[t.id], td = null; try { td = tf && tf.contentDocument; } catch (e) { /* ignore */ }
      var tn = td && td.getElementById(t.id === 'music-player' ? 'nTitle' : 'tt'), ta = td && td.getElementById(t.id === 'music-player' ? 'nArtist' : 'mt');
      var isPlay = tf ? mediaPlaying(tf) : false;
      $('nowpName').textContent = (tn && tn.textContent.trim()) || t.name;
      $('nowpSub').textContent = ((ta && ta.textContent.trim()) ? ta.textContent.trim() + ' · ' : '') + t.name + (isPlay ? '' : ' · paused');
      $('nowpIco').textContent = t.icon; bar.setAttribute('data-id', t.id);
      var tg = $('nowpToggle'); tg.textContent = isPlay ? '⏸' : '▶'; tg.setAttribute('aria-label', isPlay ? 'Pause' : 'Play');
      bar.hidden = false;
    } else bar.hidden = true;
    live.forEach(function (k) { guardMedia(frames[k]); });
    if (live.length) {
      var mediaId = live[0], mediaFrame = frames[mediaId], mediaDoc = null;
      try { mediaDoc = mediaFrame && mediaFrame.contentDocument; } catch (e) {}
      var titleNode = mediaDoc && mediaDoc.getElementById(mediaId === 'music-player' ? 'nTitle' : 'tt');
      var artistNode = mediaDoc && mediaDoc.getElementById(mediaId === 'music-player' ? 'nArtist' : 'mt');
      var mediaTitle = titleNode ? titleNode.textContent : byId[mediaId].name;
      var mediaArtist = artistNode ? artistNode.textContent : 'Now playing';
      var mediaVideo = mediaDoc && mediaDoc.querySelector('video');
      var mediaIsPlaying = !!(mediaDoc && mediaDoc.body && mediaDoc.body.classList.contains('playing')) || !!(mediaVideo && !mediaVideo.paused && !mediaVideo.ended);
      if (!svcOn) { svcOn = true; NATIVE.startPlayback && NATIVE.startPlayback(mediaTitle, mediaArtist, mediaIsPlaying); }
      else { NATIVE.updatePlayback && NATIVE.updatePlayback(mediaTitle, mediaArtist, mediaIsPlaying); }
    }
    if (!live.length && svcOn) { svcOn = false; NATIVE.stopPlayback && NATIVE.stopPlayback(); }
  }
  if (window.HeyNotify) HeyNotify.on('action', function (action, n) {
    var group = n && n.extra && n.extra.group;
    var targets = { habit: 'habit-tracker', 'habit-snooze': 'habit-tracker', focus: 'focus-timer',
      todo: 'notes-to-do-list', 'todo-snooze': 'notes-to-do-list', timers: 'countdown-timers', 'alarm-snooze': 'alarm-clock',
      water: 'water-tracker', 'water-snooze': 'water-tracker' };
    var target = targets[group]; if (!target) return;
    var payload = { tool: target, group: group, action: action, notification: n, createdAt: Date.now() };
    var f = frames[target];
    if (f && f.contentWindow && f.dataset.ready === '1') {
      f.contentWindow.postMessage({ type: 'heytools:notification-action', payload: payload }, location.origin);
      if (current !== target) location.hash = '#/' + target;
    } else {
      put('heytools.pending.notification', payload);
      location.hash = '#/' + target;
    }
  });
  window.addEventListener('heytools:media-action', function (e) {
    if (!e.detail) return;
    var target = currentMediaControlId || get('heytools.media.active', 'music-player');
    var f = frames[target];
    if (!f || !f.contentWindow || f.dataset.ready !== '1') {
      pendingMediaAction = { target: target, action: e.detail.action };
      if (current !== target) location.hash = '#/' + target;
      return;
    }
    f.__ctlAt = Date.now();
    f.contentWindow.postMessage({ type: 'heytools:media-action', action: e.detail.action }, location.origin);
  });
  /* a screen recording that ends while Recorder is not on screen (for example, stopped from the notification) is handed to Recorder */
  if (NATIVE.isNative && NATIVE.onScreenFinished) {
    NATIVE.onScreenFinished(function (r) {
      put('heytools.screen.pending', r);
      var f = frames.recorder;
      if (f && f.contentWindow) { try { f.contentWindow.postMessage({ type: 'heytools:screen-finished' }, location.origin); } catch (e) { /* ignore */ } }
      toast('Screen recording finished. Open Recorder to find it.');
    });
  }
  /* called by the Android activity itself as it pauses / resumes, which is earlier and more reliable than the page's own hidden event */
  /* Android finished a song it was playing: tell the player so it moves on, and keep going if the app is still in the background */
  if (NATIVE.onNativeAudioEnded) NATIVE.onNativeAudioEnded(function () {
    plog('Android finished the song');
    var target = (handoff && handoff.id) || currentMediaControlId || get('heytools.media.active', 'music-player');
    handoff = null;
    var f = frames[target];
    try { if (f && f.contentWindow) f.contentWindow.postMessage({ type: 'heytools:native-ended' }, location.origin); } catch (e) { /* ignore */ }
    setTimeout(function () { if (appHidden) startHandoff(true); }, 1800);
  });
  window.__heyPause = function () { appHidden = true; hiddenAt = Date.now(); var before = handoff; startHandoff(true); return (handoff && handoff !== before) ? 'handed ' + handoff.id + ' to Android' : (handoff ? 'already with Android' : 'nothing handed over'); };
  window.__heyResume = function () { appHidden = false; var had = !!handoff; endHandoff(); return had ? 'took playback back' : 'no handoff to take back'; };
  window.__HEYTOOLS_READY = true;
  setInterval(syncPlayback, 1500);
  $('nowpToggle').addEventListener('click', function () {
    var id = $('nowp').getAttribute('data-id'), f = id && frames[id]; if (!f || !f.contentWindow) return;
    f.__ctlAt = Date.now();
    try { f.contentWindow.postMessage({ type: 'heytools:media-action', action: 'toggle' }, location.origin); } catch (e) { /* ignore */ }
    setTimeout(syncPlayback, 350);
  });
  $('nowpOpen').addEventListener('click', function () { var id = $('nowp').getAttribute('data-id'); if (id) location.hash = '#/' + id; });
  $('nowpStop').addEventListener('click', function () { var id = $('nowp').getAttribute('data-id'); if (id) dropFrame(id); syncPlayback(); });

  /* ---------- opening tools ---------- */
  function loadTool(t) {
    loading.classList.remove('done');
    var f = makeFrame(t); showFrame(t.id);
    f.src = toolPath(t); $('newTab').href = toolPath(t); watchFrame(t, f);
  }
  /* true-fullscreen tools (camera-like): no tool bar, only a small floating back button (body.fs-tool) */
  var FULLSCREEN_TOOLS = ['geo-camera', 'qr-scanner', 'document-scanner', 'flashlight'];
  function setChrome() {
    var inTool = !!current;
    var fs = inTool && FULLSCREEN_TOOLS.indexOf(current) >= 0;
    document.body.classList.toggle('fs-tool', fs);
    $('backBtn').hidden = !inTool || fs;
    $('topMenu').hidden = !inTool || fs;
    $('topSettings').hidden = inTool;
    $('topBrand').querySelector('img').hidden = inTool;
    $('actions').hidden = !inTool;
    $('newTab').hidden = !!NATIVE.isNative;
    document.body.classList.toggle('in-tool', inTool);
    flClose(); if (inTool) flShow();
  }
  function openTool(t) {
    var prev = current; if (prev && prev !== t.id) leave(prev);
    current = t.id;
    $('home').hidden = true; $('frameWrap').hidden = false;
    $('title').textContent = t.name; document.title = t.name + ' | HeyTools';
    editing = false; document.body.classList.remove('editing');
    recordRecent(t.id); rememberLast(t.id); setChrome(); renderNav();
    if (frames[t.id]) { hideGate(); showFrame(t.id); loading.classList.add('done'); }          // still running: just show it again
    else { showFrame(null); if (t.perm && !permDone(t.id)) showGate(t); else { hideGate(); loadTool(t); } }
    syncPlayback();
  }
  function showHome() {
    var prev = current; current = null;
    if (prev) leave(prev);
    showFrame(null); $('frameWrap').hidden = true; hideGate();
    $('home').hidden = false; $('title').textContent = 'HeyTools';
    document.title = 'HeyTools | All your private tools in one app';
    rememberLast(null); setChrome(); render(); syncPlayback();
  }
  function route() {
    var id = decodeURIComponent((location.hash || '').replace(/^#\/?/, '')).replace(/\/$/, '');
    var t = byId[id];
    if (t && !t.external) openTool(t); else showHome();
  }

  /* hide the page text (guides, FAQs, footers) so only the tool shows */
  /* tools that share the HeyTools design follow the theme chosen in the app */
  /* tools whose page carries its own full UI (players) are not forced through the shared in-app layer */
  var OWN_UI = { 'video-player': 1, 'music-player': 1 };
  function markApp(t, d) {
    try {
      var h = d.documentElement; if (!t || OWN_UI[t.id] || !h) return;
      if (h.getAttribute('data-hey-app') !== '1') h.setAttribute('data-hey-app', '1');
      /* the app Settings theme governs: a tool's own saved theme (data-theme) is forced to the app tone, also when the tool sets it later */
      var sync = function () { var tone = resolveTheme().tone; if (h.getAttribute('data-theme') !== tone) h.setAttribute('data-theme', tone); };
      sync();
      if (!d.__heyMO && window.MutationObserver) { d.__heyMO = new MutationObserver(sync); d.__heyMO.observe(h, { attributes: true, attributeFilter: ['data-theme'] }); }
    } catch (e) { /* ignore */ }
  }
  function pushTheme(t, f) {
    try {
      if (!t || !f) return;
      var th = resolveTheme();
      f.style.colorScheme = th.tone;
      var d = f.contentDocument; if (!d || !d.documentElement) return;
      markApp(t, d);
      var r = d.documentElement.style;
      r.setProperty('--hs-bg', th.bg); r.setProperty('--hs-surface', th.panel); r.setProperty('--hs-ink', th.ink);
      r.setProperty('--hs-muted', th.muted); r.setProperty('--hs-line', th.line); r.setProperty('--hs-accent', th.accent); r.setProperty('--hs-accent-ink', th.accentInk);
      r.setProperty('color-scheme', th.tone);
      { var zz = SCALES[PREFS.scale] || 1; if (zz !== 1 && !OWN_UI[t.id]) r.setProperty('zoom', String(zz)); else r.removeProperty('zoom'); }
      r.setProperty('--hs-font', curFont().stack); r.setProperty('--app-font', curFont().stack);
      if (!d.getElementById('hey-fonts') && d.head) { var lk = d.createElement('link'); lk.id = 'hey-fonts'; lk.rel = 'stylesheet'; lk.href = BASE + 'fonts/fonts.css'; d.head.appendChild(lk); }
      if (!t.themed) return;
      r.setProperty('--bg', th.bg); r.setProperty('--panel', th.panel); r.setProperty('--panel2', th.panel2);
      r.setProperty('--ink', th.ink); r.setProperty('--muted', th.muted); r.setProperty('--line', th.line);
      r.setProperty('--accent', th.accent); r.setProperty('--accent-ink', th.accentInk);
    } catch (e) { /* ignore */ }
  }
  var revealed = Object.create(null);   /* tools whose page text the user opened this session */
  function hideSel(t) { return ((t.hide || 'footer') + ',.hey-related').split(',').map(function (x) { return x.trim(); }).filter(Boolean); }
  function applyHide(t, f) {
    try {
      var d = f && f.contentDocument; if (!d || !d.documentElement || !t) return;
      markApp(t, d);
      var old = d.getElementById('hey-hide');
      if (PREFS.text || revealed[t.id]) { if (old) old.remove(); return; }
      if (old) return;
      var st = d.createElement('style'); st.id = 'hey-hide';
      st.textContent = hideSel(t).map(function (x) { return x + '{display:none!important}'; }).join('\n');
      (d.head || d.documentElement).appendChild(st);
    } catch (e) { /* cross-origin */ }
  }
  function hasHiddenText(t, f) {
    try { var d = f.contentDocument; return !!(d && hideSel(t).some(function (s) { try { return d.querySelector(s); } catch (e) { return false; } })); } catch (e) { return false; }
  }
  /* hide the page text and theme the tool as soon as its document exists, before it paints (not only on load) */
  function watchFrame(t, f) {
    var n = 0, iv = setInterval(function () {
      if (frames[t.id] !== f || ++n > 500) { clearInterval(iv); return; }
      try {
        var d = f.contentDocument;
        if (!d || !d.documentElement || d.location.href === 'about:blank' || d.__heyPrep) return;
        d.__heyPrep = 1; applyHide(t, f); pushTheme(t, f); errWatchFrame(t, d);
        d.addEventListener('DOMContentLoaded', function () { applyHide(t, f); pushTheme(t, f); });
      } catch (e) { /* not ready */ }
    }, 15);
  }

  /* hand phone media to the players (Android app) */
  function pushNativeMedia(t, f) {
    if (!NATIVE.hasMedia || (t.perm !== 'video' && t.perm !== 'audio')) return;
    var kind = t.perm;
    NATIVE.has(kind).then(function (ok) {
      if (!ok) return;
      return NATIVE.scan(kind).then(function (items) {
        var w = f.contentWindow, msg = { type: 'heytools:native-' + kind, items: items };
        var send = function () { try { if (frames[t.id] === f) w.postMessage(msg, location.origin); } catch (e) { /* ignore */ } };
        send(); setTimeout(send, 1500); setTimeout(send, 4000);     // players finish loading their own library at different speeds; repeats are ignored
      });
    }).catch(function () {});
  }

  var BASE = new URL('../', location.href).pathname;
  function interceptLinks(doc) {
    doc.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a || (a.target && a.target !== '_self')) return;
      var u; try { u = new URL(a.getAttribute('href'), a.ownerDocument.baseURI); } catch (err) { return; }
      if (u.origin !== location.origin) return;
      var rel = u.pathname.indexOf(BASE) === 0 ? u.pathname.slice(BASE.length) : u.pathname.replace(/^\//, '');
      var seg = rel.split('/')[0];
      if (seg === 'app' || a.getAttribute('href').charAt(0) === '#' || seg === current) return;
      if (seg === '' || seg === 'index.html') { e.preventDefault(); location.hash = '#/'; }
      else if (byId[seg] && !byId[seg].external) { e.preventDefault(); location.hash = '#/' + seg; }
    }, true);
  }
  function onFrameLoad(t, f) {
    if (f.getAttribute('src') === 'about:blank') return;
    f.dataset.ready = '1';
    applyHide(t, f); pushTheme(t, f);
    try { interceptLinks(f.contentDocument); wakeOnCorner(f.contentDocument); } catch (err) { /* ignore */ }
    if (NATIVE.hasSave) injectSaveBridge(f);
    if (pendingMediaAction && t.id === pendingMediaAction.target) {
      try { f.contentWindow.postMessage({ type: 'heytools:media-action', action: pendingMediaAction.action }, location.origin); pendingMediaAction = null; } catch (e) {}
    }
    var pendingAction = get('heytools.pending.notification', null);
    if (pendingAction && pendingAction.tool === t.id && Date.now() - pendingAction.createdAt < 86400000) {
      try {
        localStorage.removeItem('heytools.pending.notification');
        f.contentWindow.postMessage({ type: 'heytools:notification-action', payload: pendingAction }, location.origin);
      } catch (e) {}
    }
    if (current === t.id && $('gate').hidden) loading.classList.add('done');
    if (pendingFiles && pendingFiles.length && t.id === 'music-player') {
      try { f.contentWindow.postMessage({ type: 'heytools:files', files: pendingFiles }, location.origin); } catch (err) { /* ignore */ }
      pendingFiles = null;
    }
    pushNativeMedia(t, f);
  }

  /* ---------- "download" buttons inside tools -> real files on the phone (Android app) ----------
     A web view cannot save blob downloads by itself. This script is added to each tool; it catches those downloads
     and sends the file in small pieces to the app, which writes it to Downloads / Pictures / Movies / Music. */
  var SAVE_SCRIPT = '(function(){if(window.__heySave)return;window.__heySave=1;var CH=1200000;' +
    'function b64(blob){return new Promise(function(r){var fr=new FileReader();fr.onload=function(){r(String(fr.result).split(",")[1]||"")};fr.readAsDataURL(blob)})}' +
    'function send(a){var href=a.href,name=a.getAttribute("download")||"file",id=String(Date.now())+Math.random();' +
    'fetch(href).then(function(r){return r.blob()}).then(function(blob){if(window.__heyFlowCapture)try{window.__heyFlowCapture(blob,name)}catch(e){}var n=Math.max(1,Math.ceil(blob.size/CH)),i=0;' +
    '(function next(){b64(blob.slice(i*CH,(i+1)*CH)).then(function(d){parent.postMessage({type:"heytools:save",id:id,name:name,mime:blob.type||"",seq:i,last:i===n-1,data:d},location.origin);i++;if(i<n)setTimeout(next,0)})})()}).catch(function(){})}' +
    'function isFile(a){return a&&a.hasAttribute&&a.hasAttribute("download")&&/^(blob:|data:)/.test(a.href)}' +
    'document.addEventListener("click",function(e){var a=e.target&&e.target.closest&&e.target.closest("a[download]");if(isFile(a)){e.preventDefault();e.stopPropagation();send(a)}},true);' +
    'var oc=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(isFile(this)){send(this);return}return oc.apply(this,arguments)};' +
    'var od=HTMLAnchorElement.prototype.dispatchEvent;HTMLAnchorElement.prototype.dispatchEvent=function(ev){if(ev&&ev.type==="click"&&isFile(this)){send(this);return true}return od.apply(this,arguments)};})();';
  function injectSaveBridge(f) {
    try { var d = f.contentDocument, sc = d.createElement('script'); sc.textContent = SAVE_SCRIPT; (d.head || d.documentElement).appendChild(sc); } catch (e) { /* ignore */ }
  }
  var saves = Object.create(null);
  function isToolFrameSource(source) {
    return Object.keys(frames).some(function (id) {
      try { return !!frames[id] && frames[id].contentWindow === source; } catch (e) { return false; }
    });
  }
  window.addEventListener('message', function (e) {
    // Only accept save requests from this site's own registered tool frames.
    // Embedded third-party players and unrelated windows must never reach the native file-writing bridge.
    if (e.origin !== location.origin || !isToolFrameSource(e.source)) return;
    var d = e.data;
    if (!d || d.type !== 'heytools:save' || !NATIVE.hasSave) return;
    if (typeof d.id !== 'string' || !/^[A-Za-z0-9._-]{1,80}$/.test(d.id) ||
        !Number.isSafeInteger(d.seq) || d.seq < 0 || d.seq > 500 ||
        typeof d.name !== 'string' || d.name.length > 180 || /[\x00-\x1f]/.test(d.name) ||
        typeof d.mime !== 'string' || d.mime.length > 120 ||
        typeof d.data !== 'string' || d.data.length > 1600000 || !/^[A-Za-z0-9+/]*={0,2}$/.test(d.data) ||
        typeof d.last !== 'boolean') return;
    var sv = saves[d.id];
    if (!sv) {
      if (d.seq !== 0) return;
      if (Object.keys(saves).length >= 3) { toast('Finish the current file save before starting another'); return; }
      sv = saves[d.id] = { chain: Promise.resolve(), nid: null, nextSeq: 0, bytes: 0, failed: false };
    }
    if (d.seq !== sv.nextSeq) {
      sv.failed = true;
      sv.chain = sv.chain.catch(function () {}).then(function () {
        if (sv.nid && NATIVE.saveAbort) return NATIVE.saveAbort(sv.nid);
      }).catch(function () {}).then(function () { if (saves[d.id] === sv) delete saves[d.id]; });
      return;
    }
    sv.nextSeq++;
    sv.bytes += Math.floor(d.data.length * 3 / 4);
    if (sv.bytes > 536870912) {
      sv.failed = true;
      sv.chain = sv.chain.catch(function () {}).then(function () {
        if (sv.nid && NATIVE.saveAbort) return NATIVE.saveAbort(sv.nid);
      }).catch(function () {}).then(function () { if (saves[d.id] === sv) delete saves[d.id]; });
      toast('File is too large to save'); return;
    }
    sv.chain = sv.chain.then(function () {
      if (sv.failed) return;
      if (d.seq === 0) return NATIVE.saveStart(d.name, d.mime).then(function (r) { sv.nid = r.id; });
    }).then(function () {
      if (sv.failed) return;
      if (d.data) return NATIVE.saveChunk(sv.nid, d.data);
    }).then(function () {
      if (sv.failed) return;
      if (d.last) return NATIVE.saveFinish(sv.nid).then(function (r) { toast('Saved to ' + ((r && r.where) || 'your phone')); delete saves[d.id]; });
    }).catch(function () {
      sv.failed = true;
      return (sv.nid && NATIVE.saveAbort ? NATIVE.saveAbort(sv.nid).catch(function () {}) : Promise.resolve()).then(function () {
        toast('Could not save the file');
        if (saves[d.id] === sv) delete saves[d.id];
      });
    });
  });

  /* ---------- toolbar + Back button ---------- */
  function reloadTool() {
    var fr = activeFrame(); if (!fr) return; loading.classList.remove('done');
    try { fr.contentWindow.location.reload(); } catch (e) { fr.src = fr.src; }
    if (byId[current]) watchFrame(byId[current], fr);
  }
  $('reload').addEventListener('click', reloadTool);

  /* ---------- floating back + menu (tools use the whole screen) ---------- */
  var flTimer = 0, flBackBtn = $('flBack'), flMenuBtn = $('topMenu'), flPop = $('flPop');
  function flFaded() { return flBackBtn.classList.contains('faded'); }
  function flShow() {
    flBackBtn.classList.remove('faded');
    clearTimeout(flTimer);
    if (document.body.classList.contains('fs-tool')) flTimer = setTimeout(function () { flBackBtn.classList.add('faded'); }, 3000);
  }
  function flClose() { flPop.hidden = true; flMenuBtn.setAttribute('aria-expanded', 'false'); }
  function flOpenMenu() {
    var t = byId[current], f = activeFrame(); if (!t || !f) return;
    var about = $('flAbout'), show = hasHiddenText(t, f) && !PREFS.text;
    about.hidden = !show; about.querySelector('span').textContent = revealed[t.id] ? 'Hide page text' : 'About this tool';
    $('flOpen').hidden = !!NATIVE.isNative;
    flPop.hidden = false; flMenuBtn.setAttribute('aria-expanded', 'true'); clearTimeout(flTimer);
    var first = flPop.querySelector('button:not([hidden])'); if (first) first.focus();
  }
  flBackBtn.addEventListener('click', function () { if (flFaded()) { flShow(); return; } handleBack(); });
  flMenuBtn.addEventListener('click', function () { if (flPop.hidden) flOpenMenu(); else { flClose(); flShow(); } });
  flPop.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; flClose(); flShow();
    if (b.id === 'flReload') reloadTool();
    else if (b.id === 'flOpen') window.open($('newTab').href, '_blank', 'noopener');
    else if (b.id === 'flSettings') openSheet();
    else if (b.id === 'flAbout') {
      var t = byId[current], f = activeFrame(); if (!t || !f) return;
      revealed[t.id] = !revealed[t.id]; applyHide(t, f);
      if (revealed[t.id]) { try { var d = f.contentDocument, first = null; hideSel(t).some(function (s) { try { first = d.querySelector(s); } catch (x) { first = null; } return first; }); if (first && first.scrollIntoView) first.scrollIntoView({ block: 'start' }); } catch (x) { /* ignore */ } }
    }
  });
  document.addEventListener('pointerdown', function (e) { if (!flPop.hidden && !flPop.contains(e.target) && e.target !== flMenuBtn && !flMenuBtn.contains(e.target)) { flClose(); flShow(); } }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !flPop.hidden) { flClose(); flMenuBtn.focus(); flShow(); } });
  /* a tap or mouse move near the top corners brings the buttons back */
  function wakeOnCorner(d) {
    var wake = function (e) {
      if (!current) return; var w = d.defaultView.innerWidth;
      if (e.clientY < 72 && (e.clientX < 72 || e.clientX > w - 72)) flShow();
    };
    d.addEventListener('pointermove', wake, { passive: true }); d.addEventListener('pointerdown', wake, { passive: true });
  }
  window.addEventListener('pointermove', function (e) { if (current && e.clientY < 72 && (e.clientX < 72 || e.clientX > innerWidth - 72)) flShow(); }, { passive: true });
  $('full').addEventListener('click', function () {
    var fr = activeFrame(); if (!fr) return;
    var f = fr.requestFullscreen || fr.webkitRequestFullscreen;
    if (f) { try { f.call(fr); } catch (e) { /* ignore */ } } else if (!NATIVE.isNative) { window.open($('newTab').href, '_blank', 'noopener'); }
  });
  /* Back always steps back one screen: settings -> customize -> tool -> tool list. On the tool list a second press exits. */
  var lastBack = 0;
  /* Back inside a tool closes what is open in the tool first (a preview, a sheet, a dialog, an earlier step) and only
     leaves the tool when nothing is left to close. Tools can define window.heyBack() (return true when it handled Back). */
  function toolBack() {
    var f = activeFrame(), w, d;
    try { w = f && f.contentWindow; d = w && w.document; } catch (e) { return false; }
    if (!w || !d) return false;
    try {
      if (typeof w.heyBack === 'function' && w.heyBack() === true) return true;
      if (d.fullscreenElement) { d.exitFullscreen(); return true; }
      var dlg = d.querySelector('dialog[open]');
      if (dlg) { dlg.close(); return true; }
      var cand = d.querySelectorAll('[role=dialog],[aria-modal=true],.modal,.sheet,.overlay,.lightbox,.viewer,.hf-bar');
      for (var i = cand.length - 1; i >= 0; i--) {
        var el = cand[i], cs = w.getComputedStyle(el);
        if (el.hidden || el.getAttribute('aria-hidden') === 'true' || cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0 || !el.getClientRects().length) continue;
        if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
        var x = el.querySelector('[data-close],[data-dismiss],.close,.gc-x,.hf-x,button[aria-label*="lose" i],button[aria-label*="ack" i],button[aria-label*="ismiss" i]');
        if (x) { x.click(); return true; }
      }
    } catch (e) { /* fall through to leaving the tool */ }
    return false;
  }
  function handleBack() {
    if (sheetOpen()) { closeSheet(); return; }
    if (current && toolBack()) return;
    if (editing) { setEditing(false); return; }
    if (document.fullscreenElement) { try { document.exitFullscreen(); } catch (e) { /* ignore */ } return; }
    if (current) { location.hash = '#/'; return; }
    if (q.value) { q.value = ''; render(); return; }
    if (NATIVE.isNative) {
      if (Date.now() - lastBack < 2000) {
        /* music or a video is open: leave the app in the background (like Home) instead of closing it, so the sound goes on */
        var busy = Object.keys(frames).some(function (k) { return byId[k] && byId[k].media && mediaAvailable(frames[k]); });
        if (busy && NATIVE.minimize && NATIVE.minimize()) { plog('back pressed: app minimised so media keeps playing'); return; }
        NATIVE.exit(); return;
      }
      lastBack = Date.now(); toast('Press back again to exit');
    }
  }
  $('backBtn').addEventListener('click', handleBack);
  NATIVE.onBack && NATIVE.onBack(handleBack);
  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName) || '';
    if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && !current) { e.preventDefault(); q.focus(); }
    if (e.key === 'Escape') { if (sheetOpen()) closeSheet(); }
  });

  /* ---------- install, online note, service worker ---------- */
  var deferred = null, installBtns = document.querySelectorAll('.install-btn');
  function showInstall(on) { installBtns.forEach(function (b) { b.hidden = !on; }); }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; showInstall(true); });
  installBtns.forEach(function (b) { b.addEventListener('click', function () { if (!deferred) return; deferred.prompt(); deferred.userChoice.finally(function () { deferred = null; showInstall(false); }); }); });
  window.addEventListener('appinstalled', function () { showInstall(false); });
  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (isIOS && !standalone && !NATIVE.isNative) document.querySelectorAll('.ios-hint').forEach(function (n) { n.hidden = false; });
  if (NATIVE.isNative) $('firstNote').innerHTML = '<strong>Everything is built into this app.</strong> Tools marked <em>Works offline</em> run without a connection. Tools marked <em>Needs internet</em> or <em>Partly offline</em> use the network for some features.';
  /* the tip can be closed for good */
  if (get('heytools.note.closed.v1', false)) $('firstNoteBox').hidden = true;
  $('noteClose').addEventListener('click', function () { put('heytools.note.closed.v1', true); $('firstNoteBox').hidden = true; });
  function net() {
    var txt = navigator.onLine ? 'Private by design. Tools run on your device.' : 'You are offline. Tools marked Works offline still run.';
    document.querySelectorAll('.net-state').forEach(function (n) { n.textContent = txt; });
  }
  window.addEventListener('online', net); window.addEventListener('offline', net); net();
  if (!NATIVE.isNative && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('../heytools-sw.js', { scope: '../' }).catch(function () {});
      /* once the app is up, save every tool for offline use in the background (not on Data Saver) */
      navigator.serviceWorker.ready.then(function (reg) {
        var saver = navigator.connection && navigator.connection.saveData;
        if (reg.active && !saver) setTimeout(function () { try { reg.active.postMessage('precache-tools'); setTimeout(checkSaved, 15000); } catch (e) { /* ignore */ } }, 4000);
      });
    });
  }

  /* ---------- back up and restore ----------
     Saves the things you made (notes, to-dos, habits, expenses, alarms, settings) to an encrypted file, so a new install or a new phone can pick up where you stopped.
     The file format, checks, merge/replace and rollback live in ../backup.js (HeyBackup); this part is the screens and the storage adapter.
     Never included: login tokens, install ids and notification plumbing (HeyBackup.SKIP). */
  var HB = window.HeyBackup;
  function collectBackup() {
    var data = {};
    for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (HB.KEY_OK.test(k) && !HB.SKIP.test(k)) data[k] = localStorage.getItem(k); }
    /* private records are stored encrypted on the device; the backup file is encrypted again with the backup password */
    return window.HeySecure.exportAll().then(function (r) {
      Object.keys(r.data).forEach(function (k) { data[k] = r.data[k]; });
      return data;
    });
  }
  /* The same storage the old restore wrote to: private records through HeySecure, everything else in localStorage. */
  var backupStore = {
    read: function (k) {
      if (window.HeySecure.isSecureKey(k)) return window.HeySecure.getJSON(k, undefined).then(function (v) { return v === undefined ? undefined : JSON.stringify(v); });
      var v = localStorage.getItem(k); return Promise.resolve(v === null ? undefined : v);
    },
    write: function (k, text) {
      if (window.HeySecure.isSecureKey(k)) { var v; try { v = JSON.parse(text); } catch (e) { return Promise.reject(new Error('bad value')); } return window.HeySecure.setJSON(k, v); }
      localStorage.setItem(k, text); return Promise.resolve();
    },
    remove: function (k) {
      localStorage.removeItem(k);
      return window.HeySecure.isSecureKey(k) ? window.HeySecure.remove(k) : Promise.resolve();
    }
  };
  /* used by the first-run screen: restore everything from a backup file on a fresh install */
  window.__heyRestoreFresh = function (text, pw) {
    return HB.open(text, pw).then(function (o) {
      var ids = HB.preview(o).groups.map(function (g) { return g.id; });
      return HB.restore(o, backupStore, { mode: 'replace', groups: ids });
    });
  };
  function saveTextFile(name, text, mime) {
    mime = mime || 'application/json';
    var b64 = btoa(unescape(encodeURIComponent(text)));
    if (NATIVE.hasSave) {
      NATIVE.saveStart(name, mime).then(function (r) { return NATIVE.saveChunk(r.id, b64).then(function () { return NATIVE.saveFinish(r.id); }); })
        .then(function (r) { toast('Saved to ' + ((r && r.where) || 'your phone')); }).catch(function () { toast('Could not save the backup'); });
      return;
    }
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: mime })); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); toast('Saving ' + name);
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var BK_INPUT = 'width:100%;box-sizing:border-box;margin-top:8px;padding:11px 12px;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font:inherit';
  var BK_FORGOT = '<p class="hint" style="margin-top:10px"><b>Forgot your backup password?</b> A backup cannot be opened without its password. Nobody, including HeyTools, can recover it or reset it, because the file is locked on your device and we never see the password. Keep it somewhere safe.</p>';
  /* One small dialog for both flows. Returns { body, foot, close } */
  function bkSheet(title) {
    var wrap = document.createElement('div'); wrap.className = 'sheet-wrap'; wrap.id = 'bkWrap';
    wrap.innerHTML = '<div class="sheet-scrim"></div><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="bkTitle"><div class="sheet-head"><h2 id="bkTitle"></h2></div><div class="sheet-body"><div class="set" id="bkBody"></div></div></div>';
    wrap.querySelector('#bkTitle').textContent = title;
    document.body.appendChild(wrap);
    var busy = false;
    var api = { body: wrap.querySelector('#bkBody'), busy: function (b) { busy = b; }, close: function () { wrap.remove(); } };
    wrap.querySelector('.sheet-scrim').addEventListener('click', function () { if (!busy) api.close(); });
    return api;
  }
  function bkGroups(counts) {
    var rows = HB.GROUPS.filter(function (g) { return counts[g.id]; }).map(function (g) {
      return '<div class="mini-row"><label for="bkg-' + g.id + '">' + esc(g.label) + '<small>' + counts[g.id] + (counts[g.id] === 1 ? ' item' : ' items') + '</small></label><input class="switch bk-g" type="checkbox" id="bkg-' + g.id + '" value="' + g.id + '" checked></div>';
    });
    return rows.join('');
  }
  function bkChosen(root) { return [].slice.call(root.querySelectorAll('.bk-g')).filter(function (c) { return c.checked; }).map(function (c) { return c.value; }); }
  function bkCounts(data) { var c = {}; Object.keys(data).forEach(function (k) { var g = HB.groupOf(k); c[g] = (c[g] || 0) + 1; }); return c; }
  var STAGES = { collect: 'Collecting your data', hash: 'Checking your data', encrypt: 'Encrypting', verify: 'Verifying the backup', done: 'Done', write: 'Restoring' };

  function startBackup() {
    var s = bkSheet('Back up my data'), box = s.body;
    box.innerHTML = '<p class="set-s">Reading your data…</p>';
    collectBackup().then(function (data) {
      Object.keys(data).forEach(function (k) { if (typeof data[k] !== 'string') delete data[k]; });
      var counts = bkCounts(data);
      /* step 1: what to include, and the password */
      box.innerHTML = '<span class="set-l">Step 1 of 2: choose what to include and a password</span>' + bkGroups(counts) +
        '<label class="set-l" for="bkPw" style="margin-top:14px">Backup password</label><input id="bkPw" type="password" autocomplete="new-password" placeholder="At least 12 characters" style="' + BK_INPUT + '">' +
        '<input id="bkPw2" type="password" autocomplete="new-password" placeholder="Type it again" aria-label="Confirm backup password" style="' + BK_INPUT + '">' +
        '<p class="hint" id="bkMsg" role="alert" style="margin-top:8px;color:var(--danger,#c0392b)"></p>' + BK_FORGOT +
        '<div class="row-btns"><button class="btn primary" id="bkGo" type="button">Create backup</button><button class="btn" id="bkNo" type="button">Cancel</button></div>';
      var msg = box.querySelector('#bkMsg');
      box.querySelector('#bkNo').addEventListener('click', s.close);
      box.querySelector('#bkGo').addEventListener('click', function () {
        var pw = box.querySelector('#bkPw').value, pw2 = box.querySelector('#bkPw2').value, groups = bkChosen(box);
        if (!groups.length) { msg.textContent = 'Choose at least one part to back up.'; return; }
        if (pw.length < 12) { msg.textContent = 'Use a backup password of at least 12 characters.'; return; }
        if (pw !== pw2) { msg.textContent = 'The two passwords do not match.'; return; }
        s.busy(true);
        box.innerHTML = '<span class="set-l">Step 2 of 2: making your backup</span><p class="set-s" id="bkStage" role="status">Starting…</p><progress id="bkBar" max="100" value="0" style="width:100%;margin-top:10px"></progress>';
        var stage = box.querySelector('#bkStage'), bar = box.querySelector('#bkBar');
        HB.create({ data: data, password: pw, groups: groups, build: BUILD.run || 0, onProgress: function (st, f) { stage.textContent = STAGES[st] || 'Working'; bar.value = Math.round(f * 100); } }).then(function (r) {
          pw = ''; pw2 = ''; s.busy(false);
          var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); };
          var name = 'heytools-encrypted-backup-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '.htbackup', mime = 'application/vnd.heytools.encrypted-backup+json';
          box.innerHTML = '<span class="set-l" role="status">Backup verified: ' + r.verifiedItems + (r.verifiedItems === 1 ? ' item' : ' items') + '</span>' +
            '<p class="set-s">We opened the finished file again with your password and checked every item. Save it somewhere safe, and keep the password with it.</p>' +
            '<div class="row-btns"><button class="btn primary" id="bkSave" type="button">Save to my phone</button><button class="btn" id="bkShare" type="button" hidden>Share</button><button class="btn" id="bkDone" type="button">Done</button></div>' + BK_FORGOT;
          box.querySelector('#bkSave').addEventListener('click', function () { saveTextFile(name, r.text, mime); });
          box.querySelector('#bkDone').addEventListener('click', s.close);
          var file = null; try { file = new File([r.text], name, { type: 'application/octet-stream' }); } catch (e) { /* no File constructor */ }
          if (file && navigator.canShare && navigator.share) { try { if (navigator.canShare({ files: [file] })) {
            var sh = box.querySelector('#bkShare'); sh.hidden = false;
            sh.addEventListener('click', function () { navigator.share({ files: [file], title: 'HeyTools backup' }).catch(function () { /* cancelled */ }); });
          } } catch (e) { /* sharing unavailable */ } }
        }, function (e) {
          pw = ''; pw2 = ''; s.busy(false);
          box.innerHTML = '<span class="set-l">The backup was not saved</span><p class="set-s" role="alert"></p><div class="row-btns"><button class="btn" id="bkNo2" type="button">Close</button></div>';
          box.querySelector('[role=alert]').textContent = (e && e.message) || 'Could not create the backup.';
          box.querySelector('#bkNo2').addEventListener('click', s.close);
        });
      });
    }, function () { box.innerHTML = '<p class="set-s">Could not read your data. Unlock HeyTools and try again.</p><div class="row-btns"><button class="btn" id="bkNo" type="button">Close</button></div>'; box.querySelector('#bkNo').addEventListener('click', s.close); });
  }

  function startRestore(text) {
    var s = bkSheet('Restore from backup'), box = s.body, encrypted = false;
    try { encrypted = JSON.parse(text).app === 'heytools-encrypted-backup'; } catch (e) { /* open() explains it */ }
    function fail(m) {
      box.innerHTML = '<span class="set-l">Nothing was changed</span><p class="set-s" role="alert"></p><div class="row-btns"><button class="btn" id="bkNo" type="button">Close</button></div>';
      box.querySelector('[role=alert]').textContent = m; box.querySelector('#bkNo').addEventListener('click', s.close);
    }
    function preview(opened) {
      var pv = HB.preview(opened), counts = {}; pv.groups.forEach(function (g) { counts[g.id] = g.count; });
      var when = pv.date ? new Date(pv.date) : null, whenTxt = when && !isNaN(when) ? when.toLocaleString() : 'an earlier day';
      box.innerHTML = '<span class="set-l">Step 2 of 3: check and choose</span>' +
        '<p class="set-s">Backup from ' + esc(whenTxt) + (pv.build ? ' (app build ' + esc(pv.build) + ')' : '') + ' with ' + pv.total + ' items.</p>' +
        (opened.legacy ? '<p class="hint" style="margin-top:8px;color:var(--danger,#c0392b)">' + (opened.unencrypted ? 'This is an older, unencrypted backup: anyone who gets the file can read it. It has no integrity check, so it cannot be verified.' : 'This is an older backup without an integrity check, so it cannot be verified.') + '</p>' : '<p class="hint" style="margin-top:8px">Integrity check passed.</p>') +
        bkGroups(counts) +
        '<span class="set-l" style="margin-top:14px">How to restore</span>' +
        '<div class="mini-row"><label for="bkMerge">Merge<small>Keep what is on this device and add what is missing.</small></label><input type="radio" name="bkMode" id="bkMerge" value="merge" checked></div>' +
        '<div class="mini-row"><label for="bkReplace">Replace<small>Overwrite matching items on this device with the backup.</small></label><input type="radio" name="bkMode" id="bkReplace" value="replace"></div>' +
        '<p class="hint" style="margin-top:8px">If anything fails, your data is put back exactly as it was.</p>' +
        '<div class="row-btns"><button class="btn primary" id="bkGo" type="button">Restore</button><button class="btn" id="bkNo" type="button">Cancel</button></div>';
      box.querySelector('#bkNo').addEventListener('click', s.close);
      box.querySelector('#bkGo').addEventListener('click', function () {
        var groups = bkChosen(box), mode = box.querySelector('#bkReplace').checked ? 'replace' : 'merge';
        if (!groups.length) { toast('Choose at least one part to restore'); return; }
        if (!confirm((mode === 'replace' ? 'Replace matching data on this device with the backup' : 'Add the missing data from the backup') + '? This cannot be undone from inside the app.')) return;
        s.busy(true);
        box.innerHTML = '<span class="set-l">Step 3 of 3: restoring</span><p class="set-s" role="status">Restoring…</p><progress id="bkBar" max="100" value="0" style="width:100%;margin-top:10px"></progress>';
        var bar = box.querySelector('#bkBar');
        HB.restore(opened, backupStore, { mode: mode, groups: groups, onProgress: function (st, f) { bar.value = Math.round(f * 100); } }).then(function (r) {
          s.busy(false);
          box.innerHTML = '<span class="set-l" role="status">Backup restored</span><p class="set-s">' + r.written + (r.written === 1 ? ' item' : ' items') + ' restored' + (r.kept ? ', ' + r.kept + ' kept as they were on this device' : '') + '.</p><div class="row-btns"><button class="btn primary" id="bkDone" type="button">Done</button></div>';
          var done = function () { location.reload(); };
          box.querySelector('#bkDone').addEventListener('click', done);
        }, function (e) { s.busy(false); fail((e && e.message) || 'Restore failed. Your data was not changed.'); });
      });
    }
    function open(pw) {
      return HB.open(text, pw).then(function (o) { pw = ''; preview(o); }, function (e) {
        if (e && e.code === 'wrong-password') { var m = box.querySelector('#bkMsg'); if (m) { m.textContent = e.message; return; } }
        fail(e && e.message || 'Could not read this file.');
      });
    }
    if (!encrypted) { box.innerHTML = '<p class="set-s">Reading the file…</p>'; open(''); return; }
    box.innerHTML = '<span class="set-l">Step 1 of 3: enter the backup password</span><input id="bkPw" type="password" autocomplete="current-password" placeholder="Backup password" aria-label="Backup password" style="' + BK_INPUT + '">' +
      '<p class="hint" id="bkMsg" role="alert" style="margin-top:8px;color:var(--danger,#c0392b)"></p>' + BK_FORGOT +
      '<div class="row-btns"><button class="btn primary" id="bkGo" type="button">Continue</button><button class="btn" id="bkNo" type="button">Cancel</button></div>';
    box.querySelector('#bkNo').addEventListener('click', s.close);
    var go = box.querySelector('#bkGo'), pwEl = box.querySelector('#bkPw');
    function submit() {
      if (!pwEl.value) { box.querySelector('#bkMsg').textContent = 'Enter the backup password.'; return; }
      go.disabled = true; box.querySelector('#bkMsg').textContent = ''; var v = pwEl.value;
      open(v).then(function () { var g = box.querySelector('#bkGo'); if (g && g === go) { go.disabled = false; pwEl.focus(); } });
    }
    go.addEventListener('click', submit);
    pwEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
    pwEl.focus();
  }
  $('backupBtn').addEventListener('click', startBackup);
  $('restoreBtn').addEventListener('click', function () { $('restoreFile').click(); });
  $('restoreFile').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
    if (f.size > 32 * 1024 * 1024) { toast('That file is too large to be a HeyTools backup'); return; }
    var fr = new FileReader();
    fr.onload = function () { startRestore(String(fr.result)); };
    fr.onerror = function () { toast('Could not read that file'); };
    fr.readAsText(f);
  });

  /* ---------- remember where you stopped ---------- */
  var LASTKEY = 'heytools.last.v1';
  function rememberLast(id) { put(LASTKEY, { id: id, t: Date.now() }); }
  function resumeLast() {
    if (PREFS.resume === false || (location.hash || '').replace(/^#\/?/, '')) return;
    var l = get(LASTKEY, null);
    if (l && l.id && byId[l.id] && !byId[l.id].external) { try { history.replaceState(null, '', '#/' + l.id); } catch (e) { /* ignore */ } }
  }

  /* ---------- app version, updates, download button ---------- */
  var APK_URL = window.HEY_APK_URL || 'https://github.com/Mithunsg08/heytools/releases/download/android-latest/HeyTools.apk';
  var REL_API = 'https://api.github.com/repos/Mithunsg08/heytools/releases/tags/android-latest';
  var BUILD = { run: 0, built: 0 }, isAndroid = /android/i.test(navigator.userAgent);
  function loadBuild() {
    if (!NATIVE.isNative) return Promise.resolve();
    return fetch('build.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j) BUILD = j; }).catch(function () {});
  }
  function setVerInfo() {
    $('verInfo').textContent = NATIVE.isNative ? 'HeyTools 1.0 for Android' + (BUILD.run ? ' · build ' + BUILD.run : '') : 'HeyTools 1.0 on the web.';
    $('getAppBtn2').hidden = !(isAndroid && !NATIVE.isNative);
    $('checkUpdate').hidden = !NATIVE.isNative;
    if (!NATIVE.isNative && isAndroid && !standalone) $('getApp').hidden = false;
  }
  function showUpdate(latest, asset) {
    var id = String(latest || asset.updated_at);
    $('updateMsg').textContent = 'A new version of HeyTools is ready.';
    $('updateBar').hidden = false;
    $('updateGo').onclick = function () { if (window.HeyTrack) HeyTrack.event('update_click'); NATIVE.openUrl(APK_URL); };
    $('updateLater').onclick = function () { $('updateBar').hidden = true; };
    if (get('heytools.update.seen', '') !== id) {                   // tell the person once per new version
      put('heytools.update.seen', id);
      if (window.HeyNotify && HeyNotify.isNative) HeyNotify.requestPermission().then(function () {
        HeyNotify.schedule([{ id: 99001, title: 'HeyTools update ready', body: 'Open HeyTools to download the new version.', at: Date.now() + 1500 }]);
      });
    }
  }
  function checkUpdate(manual) {
    if (!NATIVE.isNative) return;
    put('heytools.update.checked', Date.now());
    fetch(REL_API, { headers: { Accept: 'application/vnd.github+json' } }).then(function (r) { return r.json(); }).then(function (rel) {
      var asset = (rel.assets || []).filter(function (a) { return /\.apk$/i.test(a.name); })[0];
      if (!asset) { if (manual) toast('No update found'); return; }
      var m = (rel.body || '').match(/build\D{0,3}(\d+)/i), latest = m ? +m[1] : 0;
      var newer = (latest && BUILD.run) ? latest > BUILD.run : (BUILD.built ? Date.parse(asset.updated_at) - BUILD.built > 20 * 60 * 1000 : false);
      if (newer) showUpdate(latest, asset); else if (manual) toast('You have the latest version');
    }).catch(function () { if (manual) toast('Could not check. Are you online?'); });
  }
  $('checkUpdate').addEventListener('click', function () { checkUpdate(true); });
  function maybeCheckUpdate() { if (NATIVE.isNative && PREFS.autoUpdate !== false && Date.now() - get('heytools.update.checked', 0) > 3600 * 1000) checkUpdate(false); }
  NATIVE.onResume && NATIVE.onResume(function () { maybeCheckUpdate(); syncPlayback(); });


  /* ---------- notifications, privacy and first-run (new) ---------- */
  var HN = window.HeyNotify;
  var REMINDER_TOOLS = ['alarm-clock', 'notes-to-do-list', 'water-tracker', 'habit-tracker', 'focus-timer', 'countdown-timers'];
  var GROUPS = { alarm: ['alarm'], remind: ['todo', 'water', 'habit', 'focus'], timers: ['timers'] };

  /* Tools schedule their own reminders when they load. After a setting changes, load them quietly so every reminder is rebuilt right away. */
  function restoreReminders() {
    var box = document.createElement('div');
    box.setAttribute('aria-hidden', 'true'); box.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;overflow:hidden';
    document.body.appendChild(box);
    REMINDER_TOOLS.forEach(function (id) {
      var t = byId[id]; if (!t) return;
      if (frames[id]) { try { frames[id].contentWindow.location.reload(); } catch (e) { /* ignore */ } return; }
      var f = document.createElement('iframe'); f.tabIndex = -1; f.title = ''; f.src = toolPath(t); box.appendChild(f);
    });
    setTimeout(function () { box.remove(); }, 5000);
  }
  function syncUpdateFlag() {
    if (!HN || !HN.setAutoUpdate) return;
    var p = HN.prefs(); HN.setAutoUpdate(PREFS.autoUpdate !== false && p.all && p.updates);
  }
  function setRel(id, label, state, btn) {
    var n = $(id); n.textContent = label + ': ' + (state === 'ok' ? 'Ready' : state === 'unknown' ? 'Could not check' : 'Needs attention');
    n.className = state === 'ok' ? 'ok' : state === 'bad' ? 'warn' : '';
    if (btn) $(btn).hidden = (state === 'ok');
  }
  function paintMusicLog() {
    var box = $('musicLog'); if (!box) return;
    var web = plogBuf || []; if (!plogBuf) { try { web = JSON.parse(localStorage.getItem('heytools.playlog') || '[]'); } catch (e) { /* ignore */ } }
    var show = function (native) {
      box.textContent = 'APP (web player):\n' + (web.slice(-30).join('\n') || '(nothing yet)') + '\n\nANDROID (background player):\n' + (native || '(nothing yet)');
    };
    if (NATIVE.isNative && NATIVE.getLogs) NATIVE.getLogs().then(function (l) { show((l && l.playLog || '').trim().split('\n').slice(-30).join('\n')); }).catch(function () { show('(could not read)'); });
    else show('');
  }
  function paintReliability() {
    paintMusicLog();
    if (!NATIVE.isNative || !HN) return;
    HN.permission().then(function (r) {
      setRel('relNotif', 'Notifications', r === 'granted' ? 'ok' : 'bad', 'relNotifBtn');
      if (r !== 'granted' && HN.notificationState) HN.notificationState().then(function (s) {
        if (s) $('relNotif').textContent += ' (Android says: notifications ' + (s.enabled ? 'on' : 'off') + ', permission ' + (s.runtime ? 'yes' : 'no') + ')';
      });
    });
    HN.exactPermission().then(function (r) { setRel('relExact', 'Exact alarms', 'ok', 'relExactBtn'); });
    if (HN.diagnose) HN.diagnose().then(function (d) {
      var n = $('relPend');
      n.textContent = 'Scheduled reminders: ' + (d.pending >= 0 ? d.pending : 'unknown') + (d.lastError ? ' (last problem: ' + String(d.lastError).slice(0, 80) + ')' : '');
      n.className = d.lastError ? 'warn' : '';
    });
    if (NATIVE.appInfo) NATIVE.appInfo().then(function (i) { $('relBuild').textContent = 'Build: ' + (i ? i.build + ' (v' + i.version + ')' : 'unknown'); }).catch(function () { $('relBuild').textContent = 'Build: unknown'; });
    HN.batteryState().then(function (r) { setRel('relBatt', 'Battery', r === 'ok' ? 'ok' : (r === 'unknown' ? 'unknown' : 'bad'), 'relBattBtn'); });
  }
  function paintNotif() {
    var box = $('notifSet');
    if (!HN) { box.hidden = true; return; }
    var p = HN.prefs();
    $('nAll').checked = p.all; $('nAlarm').checked = p.alarm; $('nRemind').checked = p.remind; $('nTimers').checked = p.timers; $('nUpdates').checked = p.updates; $('nQuiet').checked = p.quiet;
    $('nFrom').value = p.qFrom; $('nTo').value = p.qTo;
    $('nTypes').classList.toggle('off', !p.all); $('quietTimes').hidden = !(p.quiet && p.all);
    $('relBox').hidden = !NATIVE.isNative;
    paintReliability();
  }
  function paintPrivacy() {
    var tracking = !!window.HEY_TRACK_URL;
    $('optTrack').closest('.mini-row').hidden = !tracking;
    $('optTrack').checked = localStorage.getItem('heytools.track.consent') === 'yes';
    $('autoUpdRow').hidden = !NATIVE.isNative; $('optAutoUpd').checked = PREFS.autoUpdate !== false;
    $('privLink').setAttribute('href', NATIVE.isNative ? '../privacy/index.html' : '../privacy/');
    $('licLink').setAttribute('href', NATIVE.isNative ? '../licenses/index.html' : '../licenses/');
  }
  window.paintSettingsExtras = function () { paintNotif(); paintPrivacy(); $('nMsg').textContent = ''; };

  /* turning one type off cancels what is already scheduled; turning it on (or changing quiet hours) rebuilds the reminders */
  function notifChanged(patch, turnedOff) {
    if (!HN) return;
    var before = HN.prefs(), after = HN.setPrefs(patch);
    if (!after.all) { HN.cancelAll(); }
    else Object.keys(GROUPS).forEach(function (k) { if (before[k] && !after[k]) GROUPS[k].forEach(function (g) { HN.cancelGroup(g); }); });
    var gotOn = (!before.all && after.all) || ['alarm', 'remind', 'timers'].some(function (k) { return !before[k] && after[k]; }) ||
      before.quiet !== after.quiet || before.qFrom !== after.qFrom || before.qTo !== after.qTo;
    if (gotOn && after.all) {
      var go = function () { restoreReminders(); toast('Reminders updated'); };
      if (!before.all) HN.requestPermission().then(go); else go();
    }
    syncUpdateFlag(); paintNotif();
  }
  $('nAll').addEventListener('change', function (e) {
    if (!e.target.checked && !confirm('Turn off ALL notifications? Alarms will not ring and reminders will not appear until you turn this back on.')) { e.target.checked = true; return; }
    notifChanged({ all: e.target.checked });
  });
  $('nAlarm').addEventListener('change', function (e) { notifChanged({ alarm: e.target.checked }); });
  $('nRemind').addEventListener('change', function (e) { notifChanged({ remind: e.target.checked }); });
  $('nTimers').addEventListener('change', function (e) { notifChanged({ timers: e.target.checked }); });
  $('nUpdates').addEventListener('change', function (e) { notifChanged({ updates: e.target.checked }); });
  $('nQuiet').addEventListener('change', function (e) { notifChanged({ quiet: e.target.checked }); });
  $('nFrom').addEventListener('change', function (e) { if (e.target.value) notifChanged({ qFrom: e.target.value }); });
  $('nTo').addEventListener('change', function (e) { if (e.target.value) notifChanged({ qTo: e.target.value }); });
  $('nTest').addEventListener('click', function () {
    if (!HN) return;
    HN.sendTest().then(function (r) {
      $('nMsg').textContent = r === 'sent' ? 'Test sent. It should appear in a few seconds.' : r === 'off' ? 'Notifications are switched off above. Turn them on first.' : 'Notifications are blocked. Allow them in your phone settings, then try again.';
      if (r === 'denied' && HN.notificationState) HN.notificationState().then(function (s) { if (s) $('nMsg').textContent += ' (Android reports: notifications ' + (s.enabled ? 'on' : 'off') + ', permission ' + (s.runtime ? 'yes' : 'no') + ', Android ' + s.sdk + ')'; });
      paintReliability();
    });
  });
  $('relNotifBtn').addEventListener('click', function () {
    /* Android only shows its permission dialog twice. After that the switch lives in the phone's settings, so open that page. */
    HN.requestPermission().then(function (r) { if (r !== 'granted') HN.openNotificationSettings(); paintReliability(); });
  });
  $('relExactBtn').addEventListener('click', function () { HN.requestExactPermission().then(paintReliability); });

  document.querySelector('.sheet-head .jump').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var g = $(b.getAttribute('data-g')); if (g) g.scrollIntoView({ block: 'start', behavior: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  $('diagCopy').addEventListener('click', function () {
    diagText().then(function (txt) {
      var done = function (ok) { $('diagMsg').textContent = ok ? 'Copied. Paste it into your bug report.' : 'Could not copy. Select and copy it from the box below.'; if (!ok) { var b = $('diagBox'); b.hidden = false; b.value = txt; b.select(); } };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { done(false); }); else done(false);
    });
  });
  $('diagClear').addEventListener('click', function () { errBuf = []; try { localStorage.removeItem('heytools.errlog'); } catch (e) { /* ignore */ } $('diagBox').hidden = true; $('diagMsg').textContent = 'Error log cleared.'; });
  $('relBattBtn').addEventListener('click', function () { HN.openBatterySettings(); });
  if ($('musicLogCopy')) $('musicLogCopy').addEventListener('click', function () {
    var t = $('musicLog').textContent; var done = function () { toast('Music log copied'); };
    try { navigator.clipboard.writeText(t).then(done, done); } catch (e) { done(); }
  });
  if ($('musicLogClear')) $('musicLogClear').addEventListener('click', function () {
    plogBuf = []; try { localStorage.removeItem('heytools.playlog'); } catch (e) { /* ignore */ }
    if (NATIVE.clearLogs) NATIVE.clearLogs().then(paintMusicLog, paintMusicLog); else paintMusicLog();
  });
  if ($('relAutoBtn')) $('relAutoBtn').addEventListener('click', function () { if (HN.openAutostartSettings) HN.openAutostartSettings(); });
  $('relTest').addEventListener('click', function () {
    HN.testAlarm().then(function (r) {
      $('nMsg').textContent = r === 'scheduled' ? 'A test alarm will ring in 1 minute. Lock your phone and wait for it.' : r === 'unsupported' ? 'Alarm tests need the Android app.' : String(r);
    });
  });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && sheetOpen()) paintReliability(); });
  /* coming back from the phone's own settings does not always count as "visible": listen to the app resume too, and re-check while the sheet is open */
  if (NATIVE.onResume) NATIVE.onResume(function () { if (sheetOpen()) paintReliability(); });
  window.addEventListener('focus', function () { if (sheetOpen()) paintReliability(); });
  setInterval(function () { if (!document.hidden && sheetOpen()) paintReliability(); }, 2000);
  $('optTrack').addEventListener('change', function (e) { try { localStorage.setItem('heytools.track.consent', e.target.checked ? 'yes' : 'no'); } catch (err) { /* ignore */ } });
  $('optAutoUpd').addEventListener('change', function (e) { PREFS.autoUpdate = e.target.checked; savePrefs(); syncUpdateFlag(); });
  syncUpdateFlag();

  /* delete everything HeyTools keeps on this device */
  $('wipeBtn').addEventListener('click', function () {
    if (!confirm('Delete ALL HeyTools data on this device? This removes notes, to-dos, habits, expenses, alarms, saved recordings, photos kept inside HeyTools, and every setting. It cannot be undone.')) return;
    if (!confirm('Last check: really delete everything?')) return;
    var jobs = [];
    Object.keys(frames).forEach(function (k) { dropFrame(k); });
    if (HN) jobs.push(HN.cancelAll());
    if (NATIVE.isNative && NATIVE.stopPlayback) NATIVE.stopPlayback();
    try { window.HeySecure.lock(); localStorage.clear(); sessionStorage.clear(); } catch (e) { /* ignore */ }
    if (window.indexedDB && indexedDB.databases) {
      jobs.push(indexedDB.databases().then(function (list) {
        return Promise.all(list.map(function (d) {
          return new Promise(function (res) { var r = indexedDB.deleteDatabase(d.name); r.onsuccess = r.onerror = r.onblocked = function () { res(); }; });
        }));
      }).catch(function () {}));
    }
    if (window.caches) jobs.push(caches.keys().then(function (ks) { return Promise.all(ks.map(function (n) { return caches.delete(n); })); }).catch(function () {}));
    if (!NATIVE.isNative && navigator.serviceWorker) jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); }).catch(function () {}));
    Promise.all(jobs).then(function () { location.replace(location.pathname); });
  });

  /* first-run welcome lives in onboarding.js (3 short screens, skippable, shown once) */
  if (window.HeyOnboarding) HeyOnboarding.start({ arrange: arrangeFor, skipIf: !!(location.hash || '').replace(/^#\/?/, ''), openSettings: openSheet });

  window.addEventListener('hashchange', route);
  applyPrefs(); syncFilterButtons(); checkSaved(); resumeLast(); route();
  loadBuild().then(function () { setVerInfo(); maybeCheckUpdate(); });
  /* ask once for permission to show notifications (alarms, reminders and update alerts need it) */
  if (NATIVE.isNative && window.HeyNotify && !get('heytools.notif.asked', false) && get('heytools.onboarded.v1', false) && HeyNotify.prefs().all) {
    setTimeout(function () { put('heytools.notif.asked', true); HeyNotify.requestPermission(); }, 4000);
  }
  /* reminders that were set to ring a few times a day are renewed on every launch, so they keep going */
  if (window.HeyRemind && window.HeyNotify) { try { HeyRemind.rearmAll(); } catch (e) {} }
  { var hh = new Date().getHours(), hl = $('homeHello'); if (hl) hl.textContent = hh < 5 ? 'Still up?' : hh < 12 ? 'Good morning' : hh < 17 ? 'Good afternoon' : hh < 21 ? 'Good evening' : 'Good night'; }
  setVerInfo();
  if (window.HeyTrack && (NATIVE.isNative || standalone)) { try { if (!sessionStorage.getItem('hey.open')) { sessionStorage.setItem('hey.open', '1'); HeyTrack.event('app_open'); } } catch (e) { HeyTrack.event('app_open'); } }

  /* ---------- password lock ---------- */
  window.HeySecure.ensureUnlocked().catch(function () {});
  if ($('lockBtn')) $('lockBtn').addEventListener('click', function () { location.reload(); });
  if ($('pwBtn')) $('pwBtn').addEventListener('click', function () {
    var o = prompt('Enter your current password.'); if (o === null) return;
    var n = prompt('Enter a new password (at least ' + window.HeySecure.MIN_PASSWORD + ' characters). If you forget it, your data cannot be recovered.'); if (n === null) return;
    if (n !== prompt('Enter the new password again.')) { toast('Passwords do not match. Nothing changed.'); return; }
    window.HeySecure.changePassword(o, n).then(function () { toast('Password changed'); }, function (e) { toast(e && e.message || 'Could not change the password'); });
  });
  /* choose how the private data opens: password (+ optional fingerprint) or no password (still encrypted, key kept on this device) */
  function modeUI() {
    var HS = window.HeySecure, m = HS.mode(), pw = $('pwBtn'), mb = $('modeBtn'), qr = $('quickRow'), qb = $('optQuick');
    if (pw) pw.hidden = m !== 'password';
    if (mb) { mb.hidden = false; mb.textContent = !m ? 'Turn on encryption' : m === 'device' ? 'Set a password' : 'Use no password'; }
    if (qr && HS.canQuick && HS.canQuick()) { qr.hidden = m !== 'password'; if (qb) qb.checked = HS.quickReady(); }
  }
  if ($('modeBtn')) $('modeBtn').addEventListener('click', function () {
    var HS = window.HeySecure;
    HS.ensureUnlocked().then(function () {
      if (!HS.mode()) { modeUI(); return; }
      if (HS.mode() === 'device') {
        var n = prompt('Choose a password (at least ' + HS.MIN_PASSWORD + ' characters). If you forget it, your data cannot be recovered.'); if (n === null) return;
        if (n !== prompt('Enter the password again.')) { toast('Passwords do not match. Nothing changed.'); return; }
        return HS.switchToPassword(n).then(function () { toast('Password set. Your data stays encrypted.'); modeUI(); }, function (e) { toast(e && e.message || 'Could not set the password'); });
      }
      if (!confirm('Use no password? Your data stays encrypted, but the key is kept on this device and opens automatically. Anyone using your unlocked phone and this app can see it. Fingerprint unlock for data will be turned off.')) return;
      var o = prompt('Enter your current password to confirm.'); if (o === null) return;
      return HS.switchToDevice(o).then(function () { toast('No password. Your data stays encrypted on this device.'); modeUI(); }, function (e) { toast(e && e.message || 'Could not switch'); });
    });
  });
  window.HeySecure.ensureUnlocked().then(modeUI, function () {});
  modeUI();

  /* ---------- app lock: the phone's own screen lock (fingerprint, face, PIN, pattern) ---------- */
  (function () {
    var AL = null;
    try { var C = window.Capacitor; if (C && C.isNativePlatform && C.isNativePlatform()) AL = C.registerPlugin ? C.registerPlugin('AppLock') : C.Plugins.AppLock; } catch (e) { AL = null; }
    var row = $('lockRow'), box = $('optLock');
    if (!AL || !AL.authenticate) return;
    if (row) row.hidden = false;
    var KEY = 'heytools.applock', GRACE = 15000, authing = false, locked = false, hiddenAt = 0, el = null;
    function enabled() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
    function setEnabled(v) { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) { /* ignore */ } }
    if (box) box.checked = enabled();
    function ask(title, sub) {
      authing = true;
      return AL.authenticate({ title: title, subtitle: sub }).then(function (r) { authing = false; return !!(r && r.ok); }, function (e) { authing = false; return e && e.message === 'no_lock' ? 'no_lock' : false; });
    }
    function show() {
      if (el) return;
      el = document.createElement('div');
      el.style.cssText = 'position:fixed;inset:0;z-index:2147483646;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;color:#f3f1ff;font-family:system-ui,sans-serif;background:radial-gradient(120% 90% at 50% 0%,#2a1f4d 0%,#0e1020 60%,#070810 100%)';
      el.innerHTML = '<div style="width:72px;height:72px;border-radius:22px;display:flex;align-items:center;justify-content:center;font-size:36px;background:linear-gradient(135deg,#8b7bff,#ff7bd0)">🔒</div><div style="font-size:22px;font-weight:700">HeyTools is locked</div><div style="color:#c9c5e6;font-size:14px">Use your fingerprint, face or phone lock to open it.</div><button type="button" id="alGo" style="margin-top:8px;padding:14px 28px;border:0;border-radius:14px;font-size:16px;font-weight:700;color:#fff;background:linear-gradient(135deg,#7c6bff,#ff6bc8)">Unlock</button>';
      document.body.appendChild(el);
      el.querySelector('#alGo').onclick = tryUnlock;
    }
    function tryUnlock() {
      if (authing) return;
      ask('HeyTools', 'Unlock to open the app').then(function (ok) {
        if (ok === true || ok === 'no_lock') { locked = false; if (el) { el.remove(); el = null; } }   // no phone lock set anymore: do not trap the person out
      });
    }
    function lock() { if (locked) return; locked = true; show(); tryUnlock(); }
    if (enabled()) lock();
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { hiddenAt = authing ? 0 : Date.now(); return; }
      var away = hiddenAt ? Date.now() - hiddenAt : 0; hiddenAt = 0;
      if (enabled() && !authing && !locked && away > GRACE) lock();
    });
    if (box) box.addEventListener('change', function () {
      var want = box.checked;
      AL.isAvailable().then(function (r) {
        if (want && !(r && r.available)) { box.checked = false; alert('Set a screen lock first (fingerprint, face, PIN or pattern) in Android Settings, then try again.'); return; }
        /* turning it on or off needs the phone lock, so nobody else can switch it off */
        ask('HeyTools', want ? 'Confirm to turn on app lock' : 'Confirm to turn off app lock').then(function (ok) {
          if (ok === true) setEnabled(want); else box.checked = !want;
        });
      }, function () { box.checked = !want; });
    });
  })();

  /* ---------- quick unlock for the private-data password ---------- */
  (function () {
    var HS = window.HeySecure, row = $('quickRow'), box = $('optQuick');
    if (!HS || !HS.canQuick || !HS.canQuick() || !row || !box) return;
    row.hidden = HS.mode() !== 'password'; box.checked = HS.quickReady();
    box.addEventListener('change', function () {
      var want = box.checked;
      HS.ensureUnlocked().then(function () {
        if (want) {
          var pw = prompt('Enter your data password once to turn this on.');
          if (pw === null) { box.checked = false; return; }
          return HS.enableQuick(pw).then(function () { toast('Fingerprint unlock is on'); }, function (e) { box.checked = false; toast(e && e.message || 'Could not turn it on'); });
        }
        return HS.disableQuick().then(function () { toast('Fingerprint unlock is off'); });
      });
    });
  })();
})();
