/* HeyBackup: encrypted backup and restore logic for HeyTools (no DOM, no storage of its own; the app passes in the data and a storage adapter).
   File = JSON envelope (AES-256-GCM, key from the backup password with PBKDF2-SHA-256). Inside: { app, v, saved, build, manifest, data }.
   Manifest: format, app, build, created, per-group counts, item total and the SHA-256 of the data. Older backups (no manifest) still restore. */
(function (root) {
  'use strict';
  var FORMAT = 3;                                   /* newest payload format this build understands */
  var ENV_APP = 'heytools-encrypted-backup', AAD = 'heytools-backup-v1', AAD_KC = 'heytools-backup-kc-v1';
  var KEY_OK = /^[A-Za-z0-9_.:\-]{1,120}$/, MAX_VALUE = 1500000, MAX_TOTAL = 6000000, MAX_KEYS = 600;
  /* Never written to a backup file or restored from one: login tokens, install ids and notification plumbing. */
  var SKIP = /^(hs1:|hs2|heytools\.(update|notif|perm|iid|last|pending|track|onboarded)|mp_sp|mp_sp_cid|mp_ver|__probe)/;
  var GROUPS = [
    { id: 'notes', label: 'Notes, to-dos and text', re: /^(notes-and-todo:|heytools\.markdown|md-|wc-)/ },
    { id: 'money', label: 'Expenses and split bills', re: /^heytools\.(expenses|split)/ },
    { id: 'habits', label: 'Habits, water, focus and breathing', re: /^heytools\.(habits|water|focus|breath)/ },
    { id: 'timers', label: 'Timers, counters and wheel', re: /^heytools\.(timers|tally|wheel|countdown)/ },
    { id: 'alarms', label: 'Alarms and reminders', re: /alarm|remind/i },
    { id: 'games', label: 'Games', re: /^(CYBER_RUSH|cyber)/i },
    { id: 'settings', label: 'Settings and everything else', re: /./ }
  ];
  function groupOf(key) {
    for (var i = 0; i < GROUPS.length; i++) if (GROUPS[i].re.test(key)) return GROUPS[i].id;
    return 'settings';
  }
  function err(code, msg) { var e = new Error(msg); e.code = code; return e; }
  function subtle() { var c = root.crypto; if (!c || !c.subtle || !c.getRandomValues) throw err('nocrypto', 'Secure encryption is not available on this device. Update Android System WebView or use a supported browser.'); return c.subtle; }
  function te() { return new TextEncoder(); }
  function b64(bytes) { var s = '', step = 0x8000; for (var i = 0; i < bytes.length; i += step) s += String.fromCharCode.apply(null, bytes.subarray(i, i + step)); return btoa(s); }
  function unb64(v) { if (typeof v !== 'string') throw new Error('b64'); var r = atob(v), o = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) o[i] = r.charCodeAt(i); return o; }
  function hex(buf) { var b = new Uint8Array(buf), s = ''; for (var i = 0; i < b.length; i++) s += (b[i] < 16 ? '0' : '') + b[i].toString(16); return s; }
  function sha256(text) { return Promise.resolve().then(function () { return subtle().digest('SHA-256', te().encode(text)); }).then(hex); }
  function canonical(data) { return JSON.stringify(Object.keys(data).sort().map(function (k) { return [k, data[k]]; })); }
  function deriveKey(pw, salt, iter) {
    return Promise.resolve().then(function () { return subtle().importKey('raw', te().encode(pw), 'PBKDF2', false, ['deriveKey']); }).then(function (base) {
      return subtle().deriveKey({ name: 'PBKDF2', salt: salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
  }
  function progress(cb, stage, frac) { try { if (cb) cb(stage, frac); } catch (e) { /* ignore */ } }

  function countsOf(data) {
    var counts = {}, n = 0;
    Object.keys(data).forEach(function (k) { var g = groupOf(k); counts[g] = (counts[g] || 0) + 1; n++; });
    return { counts: counts, items: n };
  }
  function buildManifest(data, sum, meta) {
    var c = countsOf(data);
    return { format: FORMAT, app: 'heytools', build: meta.build || 0, created: meta.created, counts: c.counts, items: c.items, sha256: sum };
  }
  function filterGroups(data, groups) {
    if (!groups) return data;
    var out = {};
    Object.keys(data).forEach(function (k) { if (groups.indexOf(groupOf(k)) >= 0) out[k] = data[k]; });
    return out;
  }

  /* Builds the encrypted file, then decrypts it again in memory with the same password and checks it before returning.
     opts: { data:{key:text}, password, groups?:[ids], build?, now?:Date, iterations?, onProgress?(stage, 0..1) } */
  function create(opts) {
    var onP = opts.onProgress, pw = opts.password, iter = opts.iterations || 310000, built = {};
    return Promise.resolve().then(function () {
      if (typeof pw !== 'string' || pw.length < 12) throw err('weak', 'Use a backup password of at least 12 characters');
      progress(onP, 'collect', 0.05);
      var data = {}, src = opts.data || {};
      Object.keys(src).forEach(function (k) { if (KEY_OK.test(k) && !SKIP.test(k) && typeof src[k] === 'string') data[k] = src[k]; });
      data = filterGroups(data, opts.groups);
      var n = Object.keys(data).length, total = 0;
      Object.keys(data).forEach(function (k) { total += data[k].length; });
      if (!n) throw err('empty', 'There is nothing to back up in the parts you chose');
      if (n > MAX_KEYS || total > MAX_TOTAL * 2) throw err('toobig', 'That is more data than one backup can hold. Choose fewer parts.');
      progress(onP, 'hash', 0.15);
      return sha256(canonical(data)).then(function (sum) {
        var created = (opts.now || new Date()).toISOString();
        var manifest = buildManifest(data, sum, { build: opts.build, created: created });
        built.manifest = manifest;
        var payload = { app: 'heytools', v: FORMAT, saved: created, build: manifest.build, manifest: manifest, data: data };
        var salt = root.crypto.getRandomValues(new Uint8Array(16)), iv = root.crypto.getRandomValues(new Uint8Array(12)), kiv = root.crypto.getRandomValues(new Uint8Array(12));
        progress(onP, 'encrypt', 0.3);
        return deriveKey(pw, salt, iter).then(function (key) {
          progress(onP, 'encrypt', 0.55);
          return Promise.all([
            subtle().encrypt({ name: 'AES-GCM', iv: iv, additionalData: te().encode(AAD) }, key, te().encode(JSON.stringify(payload))),
            subtle().encrypt({ name: 'AES-GCM', iv: kiv, additionalData: te().encode(AAD_KC) }, key, te().encode('ok'))
          ]);
        }).then(function (r) {
          return JSON.stringify({ app: ENV_APP, v: 1, cipher: 'AES-256-GCM', kdf: 'PBKDF2-SHA-256', iterations: iter,
            salt: b64(salt), iv: b64(iv), kcIv: b64(kiv), kc: b64(new Uint8Array(r[1])), ciphertext: b64(new Uint8Array(r[0])) });
        });
      });
    }).then(function (text) {
      progress(onP, 'verify', 0.65);
      return open(text, pw).then(function (o) {
        if (!o.manifest || o.manifest.sha256 !== built.manifest.sha256 || o.manifest.items !== built.manifest.items) throw err('verify', 'The backup did not pass its own check. Nothing was saved. Please try again.');
        progress(onP, 'done', 1);
        return { text: text, manifest: built.manifest, verifiedItems: o.items };
      }, function () { throw err('verify', 'The backup did not pass its own check. Nothing was saved. Please try again.'); });
    });
  }

  function decryptEnvelope(env, pw) {
    var salt, iv, data, kiv = null, kc = null;
    try { salt = unb64(env.salt); iv = unb64(env.iv); data = unb64(env.ciphertext); if (env.kc) { kiv = unb64(env.kcIv); kc = unb64(env.kc); } }
    catch (e) { throw err('damaged', 'This backup file is damaged and cannot be read.'); }
    if (salt.length !== 16 || iv.length !== 12 || data.length < 16 || data.length > 24 * 1024 * 1024) throw err('damaged', 'This backup file is damaged and cannot be read.');
    return deriveKey(pw, salt, env.iterations).then(function (key) {
      var checkKc = kc ? subtle().decrypt({ name: 'AES-GCM', iv: kiv, additionalData: te().encode(AAD_KC) }, key, kc).then(function () { return true; }, function () { return false; }) : Promise.resolve(null);
      return checkKc.then(function (kcOk) {
        if (kcOk === false) throw err('wrong-password', 'Wrong password. Check it and try again.');
        return subtle().decrypt({ name: 'AES-GCM', iv: iv, additionalData: te().encode(AAD) }, key, data).then(null, function () {
          throw kcOk ? err('damaged', 'The password is right, but this backup file is damaged and cannot be restored.')
                     : err('wrong-password', 'Could not open this backup. Either the password is wrong or the file is damaged.');
        });
      });
    });
  }

  /* Reads a backup file's text. Resolves { payload, manifest|null, legacy, data (valid items only), items, date, build } or rejects with err.code:
     not-backup | damaged | wrong-password | newer | nocrypto. Old files (encrypted v2 payloads, plain v1/v2) have no manifest and are marked legacy. */
  function open(text, password) {
    var j;
    try { j = JSON.parse(text); }
    catch (e) {
      return Promise.reject(/^\s*\{\s*"app"\s*:\s*"heytools(-encrypted-backup)?"/.test(String(text).slice(0, 80))
        ? err('damaged', 'This backup file is cut short or damaged and cannot be read.') : err('not-backup', 'This is not a HeyTools backup file.'));
    }
    if (!j || typeof j !== 'object' || Array.isArray(j)) return Promise.reject(err('not-backup', 'This is not a HeyTools backup file.'));
    var step;
    if (j.app === ENV_APP) {
      if (typeof j.v === 'number' && j.v > 1) return Promise.reject(err('newer', 'This backup was made by a newer HeyTools. Update the app, then try again. Nothing was changed.'));
      if (j.v !== 1 || j.cipher !== 'AES-256-GCM' || j.kdf !== 'PBKDF2-SHA-256' || !Number.isInteger(j.iterations) || j.iterations < 200000 || j.iterations > 1000000)
        return Promise.reject(err('damaged', 'This backup file is damaged or uses settings HeyTools does not recognise.'));
      step = Promise.resolve().then(function () { return decryptEnvelope(j, password || ''); }).then(function (plain) {
        try { return JSON.parse(new TextDecoder().decode(plain)); } catch (e) { throw err('damaged', 'This backup file is damaged and cannot be read.'); }
      });
    } else if (j.app === 'heytools') {
      step = Promise.resolve(j);
    } else return Promise.reject(err('not-backup', 'This is not a HeyTools backup file.'));
    var plainFile = j.app === 'heytools';
    return step.then(function (p) {
      if (!p || p.app !== 'heytools' || !p.data || typeof p.data !== 'object' || Array.isArray(p.data)) throw err('not-backup', 'This is not a HeyTools backup file.');
      var fmt = p.manifest && typeof p.manifest.format === 'number' ? p.manifest.format : p.v;
      if (typeof fmt === 'number' && fmt > FORMAT) throw err('newer', 'This backup was made by a newer HeyTools (format ' + fmt + '; this version reads up to ' + FORMAT + '). Update the app, then try again. Nothing was changed.');
      var data = {}, all = Object.keys(p.data);
      var legacy = !p.manifest;
      if (!legacy) {
        var m = p.manifest;
        if (typeof m !== 'object' || typeof m.sha256 !== 'string') throw err('damaged', 'This backup\'s manifest is damaged.');
        for (var i = 0; i < all.length; i++) if (typeof p.data[all[i]] !== 'string') throw err('damaged', 'This backup\'s contents are damaged.');
        var c = countsOf(p.data);
        if (m.items !== c.items || JSON.stringify(Object.keys(m.counts || {}).sort().map(function (g) { return [g, m.counts[g]]; })) !== JSON.stringify(Object.keys(c.counts).sort().map(function (g) { return [g, c.counts[g]]; })))
          throw err('damaged', 'This backup\'s manifest does not match its contents, so it was not restored.');
        return sha256(canonical(p.data)).then(function (sum) {
          if (sum !== m.sha256) throw err('damaged', 'This backup failed its checksum: it is damaged or was changed. Nothing was restored.');
          return finish(p, legacy, plainFile);
        });
      }
      return finish(p, legacy, plainFile);
    });
    function finish(p, legacy, plain) {
      var data = {};
      Object.keys(p.data).forEach(function (k) { if (KEY_OK.test(k) && !SKIP.test(k) && typeof p.data[k] === 'string' && p.data[k].length <= MAX_VALUE) data[k] = p.data[k]; });
      var n = Object.keys(data).length, total = 0;
      Object.keys(data).forEach(function (k) { total += data[k].length; });
      if (!n) throw err('empty', 'There is nothing to restore in that file.');
      if (n > MAX_KEYS || total > MAX_TOTAL) throw err('toobig', 'That backup is larger than HeyTools allows.');
      return { payload: p, manifest: p.manifest || null, legacy: legacy, unencrypted: plain, data: data, items: n,
               date: p.manifest && p.manifest.created || p.saved || null, build: p.manifest && p.manifest.build || p.build || 0 };
    }
  }

  /* What the person sees before confirming: date and item count per group. */
  function preview(opened) {
    var c = countsOf(opened.data);
    return { date: opened.date, build: opened.build, legacy: opened.legacy, total: c.items,
      groups: GROUPS.filter(function (g) { return c.counts[g.id]; }).map(function (g) { return { id: g.id, label: g.label, count: c.counts[g.id] }; }) };
  }

  /* Writes the backup through adapter { read(key)->Promise<text|undefined>, write(key,text)->Promise, remove(key)->Promise }.
     mode 'merge' keeps what exists and adds what is missing; 'replace' overwrites matching items. Nothing is written before this call,
     the previous values of every touched item are saved first, and any failure puts them all back. */
  function restore(opened, adapter, opts) {
    opts = opts || {};
    var mode = opts.mode === 'merge' ? 'merge' : 'replace';
    var data = filterGroups(opened.data, opts.groups), keys = Object.keys(data), snapshot = {}, touched = [], kept = 0;
    return Promise.all(keys.map(function (k) { return Promise.resolve(adapter.read(k)).then(function (v) { snapshot[k] = v; }); })).then(function () {
      var todo = keys.filter(function (k) { if (mode === 'merge' && snapshot[k] !== undefined && snapshot[k] !== null) { kept++; return false; } return true; });
      var i = 0;
      function next() {
        if (i >= todo.length) return Promise.resolve();
        var k = todo[i++];
        touched.push(k);
        return Promise.resolve(adapter.write(k, data[k])).then(function () { progress(opts.onProgress, 'write', i / todo.length); return next(); });
      }
      return next().then(function () { return { written: todo.length, kept: kept, mode: mode }; });
    }).then(null, function (e) {
      var failedBack = 0;
      return touched.reduce(function (p, k) {
        return p.then(function () {
          var prev = snapshot[k];
          return Promise.resolve(prev === undefined || prev === null ? adapter.remove(k) : adapter.write(k, prev));
        }).then(null, function () { failedBack++; });
      }, Promise.resolve()).then(function () {
        var out = err('rollback', failedBack ? 'Restore failed and ' + failedBack + ' items could not be put back. Restore again or contact support.' : 'Restore failed' + (e && e.message ? ' (' + String(e.message).slice(0, 120) + ')' : '') + ', so your data was put back exactly as it was.');
        out.rolledBack = !failedBack; out.cause = e; throw out;
      });
    });
  }

  var API = { FORMAT: FORMAT, GROUPS: GROUPS, KEY_OK: KEY_OK, SKIP: SKIP, groupOf: groupOf, create: create, open: open, preview: preview, restore: restore };
  root.HeyBackup = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
