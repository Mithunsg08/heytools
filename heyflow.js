/* HeyFlow: carry a file from one HeyTools tool to the next without saving and choosing it again.
   After a tool saves an image, PDF, video or audio file, a "Next step" bar offers the tools that make sense for it
   (compress, resize or change format, make a PDF, remove background...). The file travels through this device's own
   browser storage, so nothing is uploaded. The receiving tool loads it into its normal file picker automatically. */
(function () {
  'use strict';
  if (window.HeyFlow) return;
  var DB = 'heytools-flow', ST = 'handoff', TTL = 6 * 3600 * 1000, MAXB = 250 * 1024 * 1024;

  /* which tools can take which kind of file, in the order they are offered */
  var NEXT = [
    { id: 'image-compress', label: 'Compress', hint: 'Make it smaller', kinds: ['image', 'video'] },
    { id: 'image-resizer', label: 'Resize or change format', hint: 'JPG, PNG, WebP', kinds: ['image'] },
    { id: 'image-to-pdf-converter', label: 'Convert or make a PDF', hint: 'Any file to any format', kinds: ['image', 'pdf', 'video', 'audio'] },
    { id: 'document-scanner', label: 'Scan as a document', hint: 'Crop and tidy a page', kinds: ['image'] },
    { id: 'background-removal', label: 'Remove background', hint: 'Cut out the subject', kinds: ['image'] },
    { id: 'qr-scanner', label: 'Read a QR or barcode', hint: 'From this picture', kinds: ['image'] },
    { id: 'video-loop', label: 'Loop the video', hint: 'Repeat a short clip', kinds: ['video'] }
  ];
  var NAMES = { 'image-compress': 'Image Compress', 'image-resizer': 'Image Resizer', 'image-to-pdf-converter': 'Universal Converter', 'document-scanner': 'Document Scanner', 'background-removal': 'Background Removal', 'qr-scanner': 'QR Scanner', 'video-loop': 'Video Loop', 'geo-camera': 'Geo Camera', 'recorder': 'Recorder', 'barcode-generate': 'Barcode Generate', 'emulsion': 'Emulsion Studio' };

  function kindOf(type, name) {
    type = String(type || ''); name = String(name || '').toLowerCase();
    if (/^image\//.test(type) || /\.(jpe?g|png|webp|gif|bmp|heic|avif)$/.test(name)) return 'image';
    if (type === 'application/pdf' || /\.pdf$/.test(name)) return 'pdf';
    if (/^video\//.test(type) || /\.(mp4|mov|m4v|webm|mkv)$/.test(name)) return 'video';
    if (/^audio\//.test(type) || /\.(mp3|m4a|wav|ogg|aac|flac)$/.test(name)) return 'audio';
    return 'other';
  }
  function selfId() {
    var p = String(location.pathname).split('/').filter(function (x) { return x && x !== 'index.html'; });
    return p.length ? p[p.length - 1] : '';
  }

  function open() {
    return new Promise(function (res, rej) {
      if (!window.indexedDB) { rej(new Error('no storage')); return; }
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(ST, { keyPath: 'id' }); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function all(db) {
    return new Promise(function (res) {
      var q = db.transaction(ST).objectStore(ST).getAll();
      q.onsuccess = function () { res(q.result || []); };
      q.onerror = function () { res([]); };
    });
  }
  function put(rec) {
    return open().then(function (db) {
      return new Promise(function (res, rej) {
        var t = db.transaction(ST, 'readwrite'); t.objectStore(ST).put(rec);
        t.oncomplete = function () { res(); }; t.onerror = function () { rej(t.error); }; t.onabort = t.onerror;
      });
    });
  }
  function del(db, id) { try { db.transaction(ST, 'readwrite').objectStore(ST).delete(id); } catch (e) { /* ignore */ } }

  /* ---------- sending ---------- */
  function go(toolId) {
    try {
      if (window.parent !== window && window.parent.document.getElementById('frames')) { window.parent.location.hash = '#/' + toolId; return; }
    } catch (e) { /* not in the app shell */ }
    location.href = '../' + toolId + '/';
  }
  function send(toolId, files) {
    var rec = { id: String(Date.now()) + Math.random().toString(36).slice(2), to: toolId, from: selfId(), created: Date.now(),
      files: files.map(function (f) { return { name: f.name, type: f.blob.type || '', blob: f.blob }; }) };
    return put(rec).then(function () { go(toolId); });
  }

  /* ---------- the "Next step" bar ---------- */
  var barEl = null, barTimer = 0, attached = false;
  function css() {
    if (document.getElementById('heyflow-css')) return;
    var s = document.createElement('style'); s.id = 'heyflow-css';
    s.textContent = '.hf-bar{position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));z-index:2147483000;max-width:560px;margin:0 auto;' +
      'background:var(--panel,#fff);color:var(--ink,#16181d);border:1px solid var(--line,#d8dce3);border-radius:18px;box-shadow:0 14px 40px rgba(0,0,0,.28);padding:12px 12px 10px;font:500 14px/1.35 system-ui,sans-serif}' +
      '.hf-bar h2{margin:0 36px 2px 2px;font-size:15px;font-weight:700}.hf-bar p{margin:0 36px 8px 2px;font-size:12.5px;opacity:.75;word-break:break-all}' +
      '.hf-row{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 4px;scrollbar-width:none}' +
      '.hf-row button,.hf-x{flex:0 0 auto;min-height:44px;border-radius:99px;border:1px solid var(--line,#cfd4dc);background:var(--panel2,#f1f3f6);color:var(--ink,#16181d);padding:0 16px;font:600 14px system-ui,sans-serif;cursor:pointer}' +
      '.hf-row button:first-child{background:var(--accent,#2b6fe6);border-color:transparent;color:#fff}' +
      '.hf-x{position:absolute;top:6px;right:6px;width:44px;padding:0;border:0;background:transparent;font-size:22px}' +
      '.hf-toast{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:2147483000;background:#1b1f27;color:#fff;border-radius:99px;padding:10px 18px;font:600 13px system-ui,sans-serif;max-width:90vw}';
    (document.head || document.documentElement).appendChild(s);
  }
  function mk(tag, attrs, text) {
    var e = document.createElement(tag); if (text) e.textContent = text;
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    return e;
  }
  function hide() { if (barEl && barEl.parentNode) barEl.parentNode.removeChild(barEl); barEl = null; clearTimeout(barTimer); }
  function tools(files) {
    var k = kindOf(files[0].blob.type, files[0].name), me = selfId();
    for (var i = 1; i < files.length; i++) if (kindOf(files[i].blob.type, files[i].name) !== k) return [];
    return NEXT.filter(function (n) { return n.id !== me && n.kinds.indexOf(k) >= 0; });
  }
  function bar(files, sticky) {
    var list = tools(files);
    if (!list.length) { toast('No other tool takes this kind of file. You can still save it.'); return; }
    css(); hide();
    barEl = mk('section', { 'class': 'hf-bar', role: 'region', 'aria-label': 'Next step' });
    var n = files.length, total = 0; files.forEach(function (f) { total += f.blob.size; });
    barEl.appendChild(mk('h2', {}, 'What do you want to do next?'));
    barEl.appendChild(mk('p', {}, n === 1 ? files[0].name : n + ' files'));
    var x = mk('button', { type: 'button', 'class': 'hf-x hs-keep', 'aria-label': 'Close' }, '×'); x.onclick = hide; barEl.appendChild(x);
    var row = mk('div', { 'class': 'hf-row' });
    list.forEach(function (t) {
      var b = mk('button', { type: 'button', 'class': 'hs-keep', title: t.hint }, t.label);
      b.onclick = function () { b.disabled = true; send(t.id, files).catch(function () { b.disabled = false; toast('Could not pass the file on. Open ' + NAMES[t.id] + ' and choose it there.'); }); };
      row.appendChild(b);
    });
    barEl.appendChild(row);
    (document.body || document.documentElement).appendChild(barEl);
    if (!sticky) barTimer = setTimeout(hide, 25000);
  }
  function toast(t) {
    css(); var e = mk('div', { 'class': 'hf-toast', role: 'status' }, t);
    (document.body || document.documentElement).appendChild(e); setTimeout(function () { if (e.parentNode) e.parentNode.removeChild(e); }, 4500);
  }

  /* ---------- catching files a tool saves ---------- */
  function captured(blob, name) {
    try {
      if (attached) return;   /* tools with a Next step button on their result screen do not need the after-save bar */
      if (!blob || !blob.size || blob.size > MAXB) return;
      if (kindOf(blob.type, name) === 'other') return;
      bar([{ blob: blob, name: String(name || 'file') }]);
    } catch (e) { /* never break the tool */ }
  }
  window.__heyFlowCapture = captured;   /* the Android app's save bridge calls this too */
  var oc = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    var a = this;
    try {
      if (a.hasAttribute('download') && /^blob:/.test(a.href)) {
        var nm = a.getAttribute('download') || 'file';
        fetch(a.href).then(function (r) { return r.blob(); }).then(function (b) { captured(b, nm); }, function () {});
      }
    } catch (e) { /* ignore */ }
    return oc.apply(this, arguments);
  };


  /* A "Next step" button on a tool's result screen, beside Download, so the choice comes BEFORE saving.
     get: function returning (a promise of) [{blob,name}], or an array of {label,get} when there are several versions
     (for example "As images" and "As PDF"). opts.after: element to place the button after; opts.mirror: element whose
     hidden state the button should follow. */
  function attach(after, get, opts) {
    opts = opts || {}; attached = true; css();
    if (typeof after === 'string') after = document.querySelector(after); if (!after || !after.parentNode) return null;
    var b = mk('button', { type: 'button', 'class': (after.className || 'btn') + ' hs-keep hf-next', id: 'hfNext' + Math.random().toString(36).slice(2, 6) }, (opts.label || 'Next step ›'));
    b.className = (opts.cls || String(after.className || '').replace(/\b(primary|danger)\b/g, '').trim()) + ' hs-keep hf-next';
    if (opts.style) b.style.cssText = opts.style;
    b.setAttribute('aria-label', 'Next step: use this result in another tool without saving it');
    after.parentNode.insertBefore(b, after.nextSibling);
    var m = opts.mirror && (typeof opts.mirror === 'string' ? document.querySelector(opts.mirror) : opts.mirror);
    if (m) { var sync = function () { b.hidden = m.hidden; }; sync(); new MutationObserver(sync).observe(m, { attributes: true, attributeFilter: ['hidden', 'class'] }); }
    var formats = Array.isArray(get) ? get : [{ label: '', get: get }];
    function run(fmt) {
      b.disabled = true; b.textContent = 'Preparing…';
      Promise.resolve().then(fmt.get).then(function (files) {
        files = (files || []).filter(function (f) { return f && f.blob && f.blob.size; });
        if (!files.length) throw new Error('empty');
        bar(files, true);
      }).catch(function () { toast('Nothing ready to pass on yet.'); }).then(function () { b.disabled = false; b.textContent = (opts.label || 'Next step ›'); });
    }
    b.onclick = function () {
      if (formats.length === 1) { run(formats[0]); return; }
      css(); hide();
      barEl = mk('section', { 'class': 'hf-bar', role: 'region', 'aria-label': 'Choose a version' });
      barEl.appendChild(mk('h2', {}, 'Which version do you want to continue with?'));
      var x = mk('button', { type: 'button', 'class': 'hf-x hs-keep', 'aria-label': 'Close' }, '×'); x.onclick = hide; barEl.appendChild(x);
      var row = mk('div', { 'class': 'hf-row' });
      formats.forEach(function (f) { var c = mk('button', { type: 'button', 'class': 'hs-keep' }, f.label); c.onclick = function () { hide(); run(f); }; row.appendChild(c); });
      barEl.appendChild(row); (document.body || document.documentElement).appendChild(barEl);
    };
    return b;
  }

  /* ---------- receiving ---------- */
  function accepts(inp, f) {
    var acc = String(inp.getAttribute('accept') || '').toLowerCase().trim(); if (!acc) return true;
    var type = String(f.type || '').toLowerCase(), nm = String(f.name || '').toLowerCase();
    return acc.split(',').some(function (t) {
      t = t.trim(); if (!t) return false;
      if (t.charAt(0) === '.') return nm.slice(-t.length) === t;
      if (t.slice(-2) === '/*') return type.indexOf(t.slice(0, -1)) === 0;
      return type === t;
    });
  }
  function feed(rec) {
    var inputs = Array.prototype.slice.call(document.querySelectorAll('input[type=file]'))
      .sort(function (a, b) { return (a.hasAttribute('capture') ? 1 : 0) - (b.hasAttribute('capture') ? 1 : 0); });
    var files = rec.files.map(function (f) { return new File([f.blob], f.name, { type: f.type }); });
    for (var i = 0; i < inputs.length; i++) {
      var inp = inputs[i], ok = files.filter(function (f) { return accepts(inp, f); });
      if (!ok.length) continue;
      try {
        var dt = new DataTransfer(); (inp.multiple ? ok : ok.slice(0, 1)).forEach(function (f) { dt.items.add(f); });
        inp.files = dt.files;
        inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true }));
        toast('Loaded ' + (ok.length === 1 ? ok[0].name : ok.length + ' files') + (rec.from && NAMES[rec.from] ? ' from ' + NAMES[rec.from] : ''));
        return true;
      } catch (e) { /* try the next input */ }
    }
    return false;
  }
  function receive() {
    var me = selfId(); if (!me) return;
    open().then(function (db) {
      return all(db).then(function (recs) {
        var now = Date.now(), mine = null;
        recs.forEach(function (r) {
          if (now - r.created > TTL) { del(db, r.id); return; }
          if (r.to === me && now - r.created < 120000 && (!mine || r.created > mine.created)) mine = r;
        });
        if (!mine) return;
        var tries = 0;
        (function attempt() {
          if (feed(mine)) { del(db, mine.id); return; }
          if (++tries < 12) setTimeout(attempt, 400); else del(db, mine.id);
        })();
      });
    }).catch(function () { /* storage unavailable: the tool still works normally */ });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', receive); else receive();

  window.HeyFlow = { choose: function (files) { bar(files, true); }, attach: attach, offer: function (blob, name) { captured(blob, name); }, send: send, kindOf: kindOf, tools: NEXT };
})();
