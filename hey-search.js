/* HeyTools smart search. Shared by the app (app/app.js) and the website home page.
   Forgiving on purpose: "bg remove", "remove background", "backgrnd", "cutout" and "bgr" all find Background Removal.
   How a tool is scored for a query:
   - every word you type must match something about the tool (name, keywords, description, category);
   - a word matches by: exact word, start of a word, same word-stem (remove/removal/removing), synonym group
     (bg = background, pic = photo = image), small typo (edit distance), or its letters in order inside a name
     ("cmp" finds Image Compressor);
   - the first letters of a name's words match as an acronym ("bgr", "ss"), and name matches outrank keyword matches.
   Pure functions, no network, nothing stored. */
(function (root) {
  'use strict';

  /* What people actually type for each tool (plain words, any order). */
  var KEYS = {
    'charge-guard': 'anti theft alarm snatch steal stolen phone guard security lock unplug charger protect find',
    'video-player': 'movie film mp4 mkv avi clip watch stream live tv television iptv youtube vlc player subtitle subtitles pip',
    'music-player': 'song songs audio mp3 tune tunes playlist equalizer eq radio spotify listen sleep timer queue',
    'recorder': 'record voice audio mic microphone screen recorder capture video screencast memo dictaphone voice memo',
    'geo-camera': 'gps location camera photo stamp timestamp map place address weather geotag selfie watermark',
    'emulsion': 'edit editor photo video image layers timeline filter crop trim cut montage collage photoshop',
    'video-loop': 'loop repeat clip gif long video seamless extend replay',
    'media-downloads': 'download downloader save video audio link url mp3 mp4 grab fetch',
    'image-compress': 'compress compressor shrink reduce optimize optimise photo picture size kb mb smaller jpeg jpg png webp image',
    'image-to-pdf-converter': 'pdf convert converter combine merge photos pictures images jpg png document make pdf',
    'background-removal': 'bg remover remove erase cutout cut out transparent transparency png photo picture portrait sticker magic eraser background',
    'barcode-generate': 'qr code maker generator create make barcode wifi link upi svg png',
    'expense-tracker': 'money spend spending budget finance cash cost bills salary income tracker expenses wallet rupees category monthly',
    'habit-tracker': 'habit streak routine daily goal check in checklist tracker tick',
    'focus-timer': 'pomodoro focus study work break timer concentrate productivity session',
    'alarm-clock': 'alarm wake up wakeup clock ring snooze reminder morning bell',
    'notes-to-do-list': 'notes note todo to do task tasks list reminder memo checklist jot write pinned',
    'world-clock': 'time zone timezone clock stopwatch lap world cities hours date now',
    'calculator': 'calc calculate emi loan gst tax tip fuel mileage bmi percentage percent math interest discount',
    'scientific-calculator': 'scientific calc sin cos tan log trigonometry complex numbers math engineering exponent',
    'unit-converter': 'convert converter unit length weight temperature volume data speed kg lb cm inch feet celsius fahrenheit',
    'word-counter': 'word count characters letters reading time text counter essay length sentence',
    'password-generator': 'password pass passphrase pin generator strong random secure security create',
    'qr-scanner': 'qr scan scanner barcode reader camera read code',
    'document-scanner': 'scan scanner document paper page pdf camera straighten receipt id card copy',
    'clipboard-manager': 'clipboard copy paste history pins clip copied text',
    'storage-analyzer': 'storage space disk memory big files large duplicate cleaner clean analyse analyze folder size free up',
    'privacy-dashboard': 'privacy permissions permission security data stored delete wipe encryption settings safe',
    'compass': 'compass direction north bearing heading degrees navigate qibla',
    'spirit-level': 'level bubble angle tilt inclinometer straight flat spirit',
    'internet-speed': 'speed test internet wifi download upload ping jitter bandwidth network latency',
    'earth-zipcode': 'zip zipcode pin pincode postal code postcode globe earth area address',
    'json-formatter': 'json format formatter validate validator minify prettify beautify pretty code api',
    'color-picker': 'colour color picker hex rgb hsl palette contrast shade eyedropper design',
    'flashlight': 'torch light flash lamp sos strobe screen light',
    'countdown-timers': 'timer timers countdown count down alert cooking kitchen minutes seconds',
    'water-tracker': 'water drink hydration glass intake health goal reminder',
    'sleep-calculator': 'sleep bedtime wake cycles rest nap bed time calculator',
    'breathing': 'breathe breath breathing calm relax meditation anxiety stress 4-7-8 box',
    'tally-counter': 'tally counter count click tap clicker tasbih dhikr japa beads 33 99 108',
    'split-bills': 'split bill bills share group expenses dutch trip friends who pays settle',
    'date-calculator': 'date calculator days between age birthday add subtract weeks months years',
    'encoder-hash': 'encode decode base64 url hash sha md5 uuid guid checksum encrypt',
    'markdown-editor': 'markdown md editor preview write text readme format',
    'image-resizer': 'resize resizer rotate flip convert crop scale photo picture image dimensions width height',
    'spin-wheel': 'spin wheel random pick choose winner draw lucky decide raffle roulette',
    'typing-test': 'typing type speed wpm keyboard test accuracy practice',
    'cyber-rush': 'game runner endless run cyberpunk 3d play arcade',
    'dice-roller': 'dice roll roller die random ludo board game yahtzee',
    'opsreveal': 'retail loss prevention audit store shrink inventory business ops'
  };

  /* Words that mean (nearly) the same thing, so typing one finds the others. Keep groups tight. */
  var GROUPS = [
    ['bg', 'background', 'backdrop'],
    ['remove', 'removal', 'remover', 'erase', 'eraser', 'delete', 'cutout', 'cut'],
    ['pic', 'pics', 'picture', 'pictures', 'photo', 'photos', 'image', 'images', 'img', 'imgs', 'jpg', 'jpeg'],
    ['vid', 'vids', 'video', 'videos', 'movie', 'movies', 'film', 'clip', 'clips'],
    ['song', 'songs', 'music', 'audio', 'mp3', 'tune', 'tunes'],
    ['calc', 'calculator', 'calculate', 'calculation'],
    ['pwd', 'pw', 'pass', 'password', 'passwords', 'passcode'],
    ['cam', 'camera', 'webcam'],
    ['compress', 'compressor', 'compression', 'shrink', 'reduce', 'smaller', 'optimize', 'optimise'],
    ['convert', 'converter', 'conversion', 'change', 'transform'],
    ['qr', 'qrcode', 'barcode', 'barcodes'],
    ['timer', 'timers'],
    ['alarm', 'alarms', 'wake', 'wakeup'],
    ['note', 'notes', 'memo', 'jot'],
    ['todo', 'task', 'tasks', 'checklist'],
    ['money', 'cash', 'spend', 'spending', 'expense', 'expenses', 'finance'],
    ['doc', 'docs', 'document', 'documents', 'paper'],
    ['rec', 'record', 'recorder', 'recording'],
    ['dl', 'download', 'downloader', 'downloads', 'save'],
    ['tv', 'television', 'iptv', 'live'],
    ['zip', 'zipcode', 'pincode', 'postcode', 'postal'],
    ['wifi', 'internet', 'network', 'speedtest'],
    ['edit', 'editor', 'editing'],
    ['scan', 'scanner', 'scanning'],
    ['gen', 'generate', 'generator', 'create', 'make', 'maker'],
    ['sci', 'scientific'],
    ['hr', 'hour', 'hours'],
    ['min', 'minute', 'minutes']
  ];
  var GROUP_OF = {};
  GROUPS.forEach(function (g, i) { g.forEach(function (w) { (GROUP_OF[w] = GROUP_OF[w] || []).push(i); }); });

  var STOP = { 'the': 1, 'a': 1, 'an': 1, 'to': 1, 'of': 1, 'for': 1, 'and': 1, 'in': 1, 'on': 1, 'my': 1, 'me': 1, 'i': 1, 'is': 1, 'it': 1, 'with': 1, 'your': 1, 'app': 1, 'tool': 1, 'tools': 1, 'free': 1, 'online': 1 };

  function norm(s) {
    s = String(s || '').toLowerCase();
    try { s = s.normalize('NFD').replace(/[̀-ͯ]/g, ''); } catch (e) { /* old webview */ }
    return s.replace(/&/g, ' and ').replace(/['’`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function words(s) { return norm(s).split(' ').filter(Boolean); }

  var SUF = ['ations', 'ation', 'ings', 'ing', 'ers', 'er', 'ed', 'als', 'al', 'ions', 'ion', 'ments', 'ment', 'ies', 'es', 's'];
  function stem(w) {
    if (w.length < 4) return w;
    for (var i = 0; i < SUF.length; i++) {
      var f = SUF[i];
      if (w.length - f.length >= 3 && w.slice(-f.length) === f) { w = f === 'ies' ? w.slice(0, -3) + 'y' : w.slice(0, -f.length); break; }
    }
    return w.replace(/e$/, '');
  }

  function lev(a, b, max) {
    if (a === b) return 0;
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > max) return max + 1;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= lb; j++) prev[j] = j;
    for (i = 1; i <= la; i++) {
      cur[0] = i; var best = cur[0];
      for (j = 1; j <= lb; j++) {
        var cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
        if (i > 1 && j > 1 && a.charCodeAt(i - 1) === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === b.charCodeAt(j - 1)) cur[j] = Math.min(cur[j], prev[j - 2] + 1);
        if (cur[j] < best) best = cur[j];
      }
      if (best > max) return max + 1;
      var t = prev; prev = cur; cur = t;
    }
    return prev[lb];
  }
  function subseq(q, w) { var i = 0; for (var j = 0; j < w.length && i < q.length; j++) if (w.charAt(j) === q.charAt(i)) i++; return i === q.length; }
  function shareGroup(a, b) {
    var ga = GROUP_OF[a]; if (!ga) return false;
    var gb = GROUP_OF[b]; if (!gb) return false;
    for (var i = 0; i < ga.length; i++) if (gb.indexOf(ga[i]) !== -1) return true;
    return false;
  }

  /* 0..1: how well one typed word matches one indexed word. */
  function wordScore(q, w, qs) {
    if (q === w) return 1;
    var ws = stem(w);
    if (w.indexOf(q) === 0) return q.length >= 3 ? 0.92 : (q.length === 2 ? 0.5 : 0.3);
    if (qs.length >= 3 && qs === ws) return 0.88;
    if (shareGroup(q, w) || shareGroup(qs, ws)) return 0.8;
    if (q.length >= 3 && qs.length >= 3 && (ws.indexOf(qs) === 0 || qs.indexOf(ws) === 0) && Math.min(ws.length, qs.length) >= 4 && Math.abs(ws.length - qs.length) <= 2) return 0.78;
    if (q.length >= 4) {
      var max = q.length >= 8 ? 2 : 1;
      var d = lev(q, w, max); if (d <= max) return d === 1 ? 0.7 : 0.6;
      if (w.length > q.length) { var d2 = lev(q, w.slice(0, q.length), max); if (d2 <= max) return 0.62; }
    }
    if (q.length >= 3 && w.length >= 4 && w.indexOf(q) > 0) return 0.5;
    return 0;
  }

  var cache = {};
  function indexOf(t) {
    var c = cache[t.id]; if (c && c.src === t) return c;
    var nameW = words(t.name), keyW = words((KEYS[t.id] || '') + ' ' + (t.keys || '')), descW = words(t.desc || '');
    c = {
      src: t, nameW: nameW, keyW: keyW, descW: descW,
      catW: words(t.catLabel || t.cat || ''),
      name: norm(t.name), nameCompact: norm(t.name).replace(/ /g, ''),
      initials: nameW.filter(function (w) { return !STOP[w]; }).map(function (w) { return w.charAt(0); }).join('')
    };
    return (cache[t.id] = c);
  }

  /* Best score of one typed word against a list of indexed words. */
  function best(q, qs, list) {
    var b = 0;
    for (var i = 0; i < list.length; i++) { var s = wordScore(q, list[i], qs); if (s > b) { b = s; if (b === 1) break; } }
    return b;
  }

  /* Score a tool for a query. 0 = no match; larger = better. */
  function score(tool, query) {
    var qw = words(query).filter(function (w) { return !STOP[w]; });
    if (!qw.length) return 1;
    var ix = indexOf(tool), total = 0, i;
    for (i = 0; i < qw.length; i++) {
      var q = qw[i], qs = stem(q);
      var n = best(q, qs, ix.nameW) * 10, k = best(q, qs, ix.keyW) * 7, d = best(q, qs, ix.descW) * 3, c = best(q, qs, ix.catW) * 2, s = Math.max(n, k, d, c);
      if (!s && q.length >= 3) {
        if (ix.nameCompact.indexOf(q) !== -1) s = 5;
        else if (q.length >= 3 && ix.initials.indexOf(q) === 0) s = 8;
        else if (q.length >= 3 && q.charAt(0) === ix.nameCompact.charAt(0) && subseq(q, ix.nameCompact)) s = 4;
        else if (q.length >= 3 && subseq(q, ix.nameCompact) && q.length >= Math.ceil(ix.nameCompact.length / 4)) s = 3;
      }
      if (!s) return 0;
      total += s;
    }
    var all = norm(query).replace(/ /g, '');
    if (all.length >= 2 && ix.initials === all) total += 8;
    if (ix.name === norm(query)) total += 20;
    else if (ix.name.indexOf(norm(query)) === 0) total += 8;
    return total / qw.length;
  }

  /* Filter and rank. tools: array; returns the matching tools, best first (stable for ties). */
  function search(tools, query) {
    if (!words(query).length) return tools.slice();
    var out = [];
    tools.forEach(function (t, i) { var s = score(t, query); if (s > 0) out.push({ t: t, s: s, i: i }); });
    out.sort(function (a, b) { return b.s - a.s || a.i - b.i; });
    return out.map(function (x) { return x.t; });
  }

  root.HeySearch = { score: score, search: search, norm: norm, keys: KEYS };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.HeySearch;
})(typeof window !== 'undefined' ? window : globalThis);
