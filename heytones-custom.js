/* Your own alarm tones (heytones-custom.js). Load AFTER tones.js.
   A tone you add is kept on this device (IndexedDB "heytools-alarm-tones"), plays through HeyTones.play(id) like a built-in one,
   and in the Android app a copy is saved in the app's private files so the alarm rings with it even when the app is closed.
   Nothing is uploaded. Tone ids look like "custom_1a2b3c4d". */
(function () {
  'use strict';
  var T = window.HeyTones; if (!T || T.custom) return;
  var DB = 'heytools-alarm-tones', ST = 'tones', MAX_BYTES = 8 * 1024 * 1024, MAX_TONES = 20;
  var tones = {}, db = null, active = null;
  function openDb() {
    return new Promise(function (res) {
      try {
        var r = indexedDB.open('heytools-alarm-tones', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore(ST, { keyPath: 'id' }); };
        r.onsuccess = function () { res(r.result); };
        r.onerror = function () { res(null); };
      } catch (e) { res(null); }
    });
  }
  function tx(mode, fn) {
    return new Promise(function (res, rej) {
      if (!db) return rej(new Error('Storage is not available here'));
      var t = db.transaction(ST, mode), q = fn(t.objectStore(ST));
      t.oncomplete = function () { res(q && q.result); }; t.onerror = function () { rej(t.error); };
    });
  }
  function native() { try { var n = window.parent && window.parent !== window ? window.parent.HeyNative : window.HeyNative; return n || window.HeyNative || null; } catch (e) { return window.HeyNative || null; } }
  var ready = openDb().then(function (d) {
    db = d; if (!d) return;
    return tx('readonly', function (s) { return s.getAll(); }).then(function (rows) {
      (rows || []).forEach(function (r) { tones[r.id] = { id: r.id, name: r.name, blob: r.blob, url: URL.createObjectURL(r.blob) }; });
      syncNative();
    });
  }).catch(function () {});
  /* copy any tone the app does not have yet, so a restored or older tone still rings when the app is closed */
  function syncNative() {
    var N = native(); if (!N || !N.hasToneFiles) return;
    Object.keys(tones).forEach(function (id) { N.saveAlarmTone(id, tones[id].blob).catch(function () {}); });
  }
  function cleanName(n) { return String(n || 'My tone').replace(/\.[a-z0-9]{1,5}$/i, '').replace(/[_-]+/g, ' ').trim().slice(0, 40) || 'My tone'; }
  function check(blob) {
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(blob), a = new Audio(), done = false;
      function fin(err) { if (done) return; done = true; clearTimeout(t); a.removeAttribute('src'); URL.revokeObjectURL(u); err ? rej(err) : res(a.duration); }
      var t = setTimeout(function () { fin(new Error('That file took too long to open')); }, 8000);
      a.preload = 'metadata'; a.onloadedmetadata = function () { fin(null); }; a.onerror = function () { fin(new Error('That file is not a sound this device can play')); }; a.src = u;
    });
  }
  T.custom = {
    ready: function () { return ready; },
    supported: function () { return !!db; },
    list: function () { return Object.keys(tones).map(function (k) { return { id: k, name: tones[k].name }; }); },
    isCustom: function (id) { return /^custom_[a-z0-9]+$/.test(id || ''); },
    name: function (id) { return tones[id] ? tones[id].name : null; },
    has: function (id) { return !!tones[id]; },
    maxBytes: MAX_BYTES,
    add: function (file) {
      return ready.then(function () {
        if (!db) throw new Error('Saving tones is not available in this browser');
        if (!file) throw new Error('No file chosen');
        if (Object.keys(tones).length >= MAX_TONES) throw new Error('You can keep up to ' + MAX_TONES + ' tones. Remove one first.');
        if (file.size > MAX_BYTES) throw new Error('That file is larger than ' + Math.round(MAX_BYTES / 1048576) + ' MB');
        if (file.type && file.type.indexOf('audio') !== 0 && file.type.indexOf('video/mp4') !== 0 && file.type !== 'application/ogg') throw new Error('Choose an audio file (MP3, M4A, WAV, OGG)');
        return check(file).then(function (dur) {
          if (dur && isFinite(dur) && dur > 600) throw new Error('Choose a sound shorter than 10 minutes');
          var id = 'custom_' + Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(4)), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
          var rec = { id: id, name: cleanName(file.name), blob: file, added: Date.now() };
          return tx('readwrite', function (s) { return s.put(rec); }).then(function () {
            tones[id] = { id: id, name: rec.name, blob: file, url: URL.createObjectURL(file) };
            var N = native(), saved = null;
            if (N && N.hasToneFiles) saved = N.saveAlarmTone(id, file).then(function () { return true; }, function () { return false; });
            return Promise.resolve(saved).then(function (ok) { return { id: id, name: rec.name, nativeSaved: ok }; });
          });
        });
      });
    },
    remove: function (id) {
      return ready.then(function () {
        if (!tones[id]) return;
        try { URL.revokeObjectURL(tones[id].url); } catch (e) {} delete tones[id];
        var N = native(); if (N && N.hasToneFiles) N.deleteAlarmTone(id).catch(function () {});
        return tx('readwrite', function (s) { return s.delete(id); });
      });
    }
  };
  var builtIn = T.play;
  /* play(id, {loop, volume, seconds}) returns stop(), same as the built-in tones */
  T.play = function (id, opts) {
    if (!tones[id]) return builtIn.call(T, id, opts);
    opts = opts || {}; if (active) active();
    var a = new Audio(tones[id].url), timer = 0, stopped = false;
    a.loop = !!opts.loop; a.volume = opts.volume == null ? 0.9 : Math.max(0, Math.min(1, opts.volume));
    var p = a.play(); if (p && p.catch) p.catch(function () {});
    function s() { if (stopped) return; stopped = true; clearTimeout(timer); try { a.pause(); a.removeAttribute('src'); a.load(); } catch (e) {} if (active === s) active = null; }
    if (!opts.loop) timer = setTimeout(s, (opts.seconds || 6) * 1000);
    active = s; return s;
  };
  var builtInStop = T.stop;
  T.stop = function () { if (active) active(); if (builtInStop) builtInStop.call(T); };
})();
