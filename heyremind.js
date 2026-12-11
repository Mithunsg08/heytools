/* HeyTools reminder control, shared by Habit Tracker, Water Tracker, Breathing, Notes and To Do and the Alarm Clock.
   plan(cfg, now) turns a plain settings object into times; mount() draws the control; apply() hands the times to HeyNotify.
   "Ring like an alarm" is off by default: reminders are gentle notifications unless the person turns it on. */
(function (root) {
  'use strict';
  var MODES = [
    { id: 'once', label: 'Once', every: 0 }, { id: 'p5', label: 'Every 5 min', every: 5 }, { id: 'p10', label: 'Every 10 min', every: 10 },
    { id: 'p20', label: 'Every 20 min', every: 20 }, { id: 'p30', label: 'Every 30 min', every: 30 }, { id: 'p60', label: 'Every hour', every: 60 },
    { id: 'p120', label: 'Every 2 hours', every: 120 }, { id: 'daily', label: 'Every day', every: 0 }, { id: 'custom', label: 'Custom', every: -1 }
  ];
  var ALARM_BASE = 300000000, MAX_REPEATS = 8, MAX_GENTLE = 100, MAX_ALARM = 48, HORIZON = 36 * 3600000;
  function mins(hm) { var a = String(hm || '0:0').split(':'); return (+a[0] || 0) * 60 + (+a[1] || 0); }
  function clean(c) {
    c = c || {};
    var o = { on: !!c.on, mode: 'p60', start: c.start === 'time' ? 'time' : 'now', startTime: /^\d{1,2}:\d{2}$/.test(c.startTime) ? c.startTime : '09:00', end: /^\d{1,2}:\d{2}$/.test(c.end) ? c.end : '', alarm: !!c.alarm,
      cH: Math.max(0, Math.min(23, Math.floor(+c.cH) || 0)), cM: Math.max(0, Math.min(59, Math.floor(+c.cM) || 0)), startedAt: +c.startedAt || 0, meta: c.meta && typeof c.meta === 'object' ? c.meta : null };
    if (MODES.some(function (m) { return m.id === c.mode; })) o.mode = c.mode;
    if (o.mode === 'custom' && o.cH * 60 + o.cM < 1) o.cM = 1;
    if (o.mode === 'once' || o.mode === 'daily') o.start = 'time';
    return o;
  }
  function everyMin(c) { var m = MODES.filter(function (x) { return x.id === c.mode; })[0]; return m.every === -1 ? c.cH * 60 + c.cM : m.every; }
  function nextAtClock(hm, from) { var d = new Date(from), t = mins(hm); d.setHours(Math.floor(t / 60), t % 60, 0, 0); if (+d <= from) d.setDate(d.getDate() + 1); return +d; }
  /* what to schedule: repeats = the same clock time every day, times = exact moments */
  function plan(cfg, now) {
    var c = clean(cfg), n = everyMin(c), out = { repeats: [], times: [] };
    now = now || Date.now();
    if (!c.on) return out;
    if (c.mode === 'daily') { var d = mins(c.startTime); out.repeats.push({ hour: Math.floor(d / 60), minute: d % 60 }); return out; }
    if (c.mode === 'once') { out.times.push(nextAtClock(c.startTime, now)); return out; }
    var cap = c.alarm ? MAX_ALARM : MAX_GENTLE;
    if (c.start === 'now') {
      var t0 = c.startedAt || now, stop = c.end ? nextAtClock(c.end, t0) : t0 + 24 * 3600000;
      for (var t = t0 + n * 60000; t <= stop && out.times.length < cap; t += n * 60000) if (t > now) out.times.push(t);
      return out;
    }
    var s = mins(c.startTime), e = c.end ? mins(c.end) : 22 * 60; if (e <= s) e += 1440;
    var slots = []; for (var m = s; m <= e; m += n) slots.push(m);
    if (slots.length <= MAX_REPEATS) { slots.forEach(function (x) { x = x % 1440; out.repeats.push({ hour: Math.floor(x / 60), minute: x % 60 }); }); return out; }
    for (var day = -1; day <= 2; day++) slots.forEach(function (x) { var d2 = new Date(now); d2.setHours(0, 0, 0, 0); d2.setDate(d2.getDate() + day); var ts = +d2 + x * 60000; if (ts > now && ts <= now + HORIZON) out.times.push(ts); });
    out.times.sort(function (a, b) { return a - b; }); out.times = out.times.slice(0, cap);
    return out;
  }
  function two(x) { return (x < 10 ? '0' : '') + x; }
  /* exact moments for one alarm that rings again and again: o = { every (minutes), start: 'now'|'time', time: 'HH:MM', stop: 'HH:MM'|'', startedAt, days: [0-6, Sunday=0] (empty = every day), date: 'YYYY-MM-DD' }.
     "now" runs once from the moment it was set; "time" repeats inside a window on the chosen days. Looks 3 days ahead. */
  function series(o, now, cap) {
    var n = Math.max(1, Math.floor(+o.every) || 0), out = []; now = now || Date.now(); cap = cap || MAX_ALARM;
    if (!o.every) return out;
    if (o.start === 'now') {
      var t0 = +o.startedAt || now, stop = o.stop ? nextAtClock(o.stop, t0) : t0 + 24 * 3600000;
      for (var t = t0 + n * 60000; t <= stop && out.length < cap; t += n * 60000) if (t > now) out.push(t);
      return out;
    }
    var s = mins(o.time), e = o.stop ? mins(o.stop) : 23 * 60 + 59; if (e <= s) e += 1440;
    for (var day = 0; day <= 2 && out.length < cap; day++) {
      var d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + day);
      var ymd = d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
      if (o.date ? o.date !== ymd : (o.days && o.days.length && o.days.indexOf(d.getDay()) < 0)) continue;
      for (var m = s; m <= e && out.length < cap; m += n) { var ts = +d + m * 60000; if (ts > now) out.push(ts); }
    }
    return out;
  }

  function clock(hm) { var t = mins(hm), h = Math.floor(t / 60) % 24; return (h % 12 || 12) + ':' + two(t % 60) + ' ' + (h < 12 ? 'am' : 'pm'); }
  function every(c) { var n = everyMin(c); return n % 60 === 0 && n >= 60 ? (n === 60 ? 'every hour' : 'every ' + n / 60 + ' hours') : n >= 60 ? 'every ' + Math.floor(n / 60) + ' h ' + two(n % 60) + ' min' : 'every ' + n + ' min'; }
  function describe(cfg) {
    var c = clean(cfg); if (!c.on) return 'Reminders are off.';
    var how = c.alarm ? 'Rings like an alarm' : 'Gentle notification';
    if (c.mode === 'daily') return how + ' every day at ' + clock(c.startTime) + '.';
    if (c.mode === 'once') return how + ' once, at ' + clock(c.startTime) + '.';
    var win = c.start === 'now' ? 'starting now' + (c.end ? ' until ' + clock(c.end) : '') : 'from ' + clock(c.startTime) + ' to ' + clock(c.end || '22:00') + ' each day';
    return how + ' ' + every(c) + ', ' + win + '.';
  }
  function read() { try { var m = JSON.parse(localStorage.getItem('heytools.remind.v1') || '{}'); return m && typeof m === 'object' ? m : {}; } catch (e) { return {}; } }
  function write(m) { try { localStorage.setItem('heytools.remind.v1', JSON.stringify(m)); } catch (e) {} }
  function get(group) { return clean(read()[group]); }
  function items(group, cfg, now) {
    var c = clean(cfg), meta = c.meta || {}, P = plan(c, now), base = +meta.base || 600000, ab = +meta.alarmBase || ALARM_BASE, list = [], kind = meta.kind || '';
    var common = function (i) { return { title: meta.title || 'Reminder', body: meta.body || '', kind: kind, group: group }; };
    P.repeats.forEach(function (r, i) {
      var it = Object.assign(common(), { id: (c.alarm ? ab : base) + i, repeat: { weekdays: [1, 2, 3, 4, 5, 6, 7], hour: r.hour, minute: r.minute } });
      if (c.alarm) { it.tone = meta.tone || 'classic'; it.snooze = 5; } list.push(it);
    });
    P.times.forEach(function (t, i) {
      var it = Object.assign(common(), { id: (c.alarm ? ab : base) + 100 + i, at: t });
      if (c.alarm) { it.tone = meta.tone || 'classic'; it.snooze = 5; } list.push(it);
    });
    return list;
  }
  /* hand the plan to HeyNotify: gentle ones as notifications, alarm-style ones as native alarms; the unused kind is always cleared */
  function apply(group, cfg) {
    var N = root.HeyNotify, c = clean(cfg), list = items(group, c);
    if (!N) return Promise.resolve(0);
    var gentle = c.on && !c.alarm ? list : [], ring = c.on && c.alarm ? list : [];
    return Promise.all([N.syncGroup(group, gentle), N.syncAlarmStyle ? N.syncAlarmStyle(group, ring) : 0]).then(function () { return list.length; });
  }
  function save(group, cfg) { var m = read(); m[group] = cfg; write(m); }
  function rearmAll() {
    var m = read(), jobs = [];
    Object.keys(m).forEach(function (g) { var c = clean(m[g]); if (c.on && c.meta) jobs.push(apply(g, c)); });
    return Promise.all(jobs);
  }
  var CSS = '.hr{display:block}.hr *{box-sizing:border-box}.hr-top{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.hr-top h2{margin:0}' +
    '.hr-sw{display:inline-flex;align-items:center;gap:10px;min-height:44px;padding:0;background:none;border:0;color:inherit;font:inherit;font-weight:600;cursor:pointer}' +
    '.hr-sw i{position:relative;width:48px;height:28px;border-radius:99px;background:var(--line,#8886);flex:none;transition:background .2s}.hr-sw i:after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 1px 3px #0004;transition:transform .2s}' +
    '.hr-sw[aria-checked=true] i{background:var(--accent,#0071e3)}.hr-sw[aria-checked=true] i:after{transform:translateX(20px)}' +
    '.hr-sw:focus-visible,.hr-chip:focus-visible,.hr input:focus-visible{outline:3px solid var(--accent,#0071e3);outline-offset:2px}' +
    '.hr-body{margin-top:12px}.hr-body[hidden]{display:none}.hr fieldset{border:0;margin:14px 0 0;padding:0;min-width:0}.hr legend{font-size:.8rem;font-weight:650;color:var(--muted,inherit);opacity:.85;padding:0;margin-bottom:6px}' +
    '.hr-chips{display:flex;flex-wrap:wrap;gap:8px}.hr-chip{min-height:44px;padding:0 14px;border-radius:99px;border:1px solid var(--line,#8886);background:var(--panel2,transparent);color:var(--ink,inherit);font:inherit;font-size:.88rem;font-weight:600;cursor:pointer}' +
    '.hr-chip[aria-checked=true]{background:var(--accent,#0071e3);border-color:var(--accent,#0071e3);color:var(--accent-ink,#fff)}' +
    '.hr-row{display:flex;flex-wrap:wrap;gap:10px;align-items:end}.hr-row label{display:flex;flex-direction:column;gap:4px;font-size:.8rem;font-weight:650;margin:0;min-width:0}.hr input[type=time],.hr input[type=number]{min-height:44px;width:auto;max-width:100%;min-width:0;font:inherit;padding:0 10px;border-radius:12px;border:1px solid var(--line,#8886);background:var(--panel,transparent);color:var(--ink,inherit)}' +
    '.hr input[type=number]{width:5.5rem}.hr-help{font-size:.82rem;opacity:.75;margin:4px 0 0}.hr-msg{min-height:1.3em;margin:10px 0 0;font-size:.9rem;opacity:.85}.hr-alarm{margin-top:14px;padding-top:12px;border-top:1px solid var(--line,#8884)}';
  function el(tag, attrs, kids) { var e = document.createElement(tag); Object.keys(attrs || {}).forEach(function (k) { if (k === 'text') e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); }); (kids || []).forEach(function (x) { e.appendChild(x); }); return e; }
  var uid = 0;
  /* opts: group, title, body, kind, base, alarmBase, heading, modes (list of mode ids), defaults {mode,start,startTime,end}, migrate(): optional old settings */
  function mount(host, opts) {
    if (!host || host.getAttribute('data-hr')) return null;
    host.setAttribute('data-hr', opts.group);
    if (!document.getElementById('hr-css')) { var st = el('style', { id: 'hr-css' }); st.textContent = CSS; document.head.appendChild(st); }
    var g = opts.group, n = ++uid, saved = read()[g], cfg = clean(saved || Object.assign({}, opts.defaults || {}, opts.migrate && opts.migrate() || {}));
    var meta = { title: opts.title, body: opts.body, kind: opts.kind || '', base: opts.base, alarmBase: opts.alarmBase, tone: 'classic' };
    var modes = MODES.filter(function (m) { return !opts.modes || opts.modes.indexOf(m.id) >= 0; });
    if (!modes.some(function (m) { return m.id === cfg.mode; })) cfg.mode = modes[0].id;
    cfg = clean(cfg);
    var sw = el('button', { type: 'button', role: 'switch', class: 'hr-sw', 'aria-checked': 'false' }, [el('span', { text: 'Remind me' }), el('i', { 'aria-hidden': 'true' })]);
    var body = el('div', { class: 'hr-body' });
    var msg = el('p', { class: 'hr-msg', role: 'status', 'aria-live': 'polite' });
    var fsHow = el('fieldset'), chips = el('div', { class: 'hr-chips', role: 'radiogroup', 'aria-label': 'How often' });
    fsHow.appendChild(el('legend', { text: 'How often' })); fsHow.appendChild(chips);
    var chipEls = modes.map(function (m) { var b = el('button', { type: 'button', role: 'radio', class: 'hr-chip', 'data-m': m.id, text: m.label }); chips.appendChild(b); return b; });
    var custom = el('div', { class: 'hr-row', style: 'margin-top:10px' });
    var ch = el('input', { type: 'number', min: '0', max: '23', inputmode: 'numeric', id: 'hr-h' + n }), cm = el('input', { type: 'number', min: '0', max: '59', inputmode: 'numeric', id: 'hr-m' + n });
    custom.appendChild(el('label', { for: 'hr-h' + n }, [el('span', { text: 'Hours' }), ch])); custom.appendChild(el('label', { for: 'hr-m' + n }, [el('span', { text: 'Minutes' }), cm]));
    custom.appendChild(el('p', { class: 'hr-help', text: 'For example 1 hour and 3 minutes.', style: 'flex-basis:100%;margin:0' }));
    fsHow.appendChild(custom);
    var fsStart = el('fieldset'), sChips = el('div', { class: 'hr-chips', role: 'radiogroup', 'aria-label': 'Start' });
    var sLeg = el('legend', { text: 'Start' }); fsStart.appendChild(sLeg); fsStart.appendChild(sChips);
    var sNow = el('button', { type: 'button', role: 'radio', class: 'hr-chip', 'data-s': 'now', text: 'From now' }), sTime = el('button', { type: 'button', role: 'radio', class: 'hr-chip', 'data-s': 'time', text: 'At a set time' });
    sChips.appendChild(sNow); sChips.appendChild(sTime);
    var timeRow = el('div', { class: 'hr-row', style: 'margin-top:10px' });
    var tIn = el('input', { type: 'time', id: 'hr-t' + n }), eIn = el('input', { type: 'time', id: 'hr-e' + n });
    var tLab = el('label', { for: 'hr-t' + n }, [el('span', { text: 'Start at' }), tIn]), eLab = el('label', { for: 'hr-e' + n }, [el('span', { text: 'Stop at (optional)' }), eIn]);
    timeRow.appendChild(tLab); timeRow.appendChild(eLab); fsStart.appendChild(timeRow);
    var alarmBox = el('div', { class: 'hr-alarm' }), aSw = el('button', { type: 'button', role: 'switch', class: 'hr-sw', 'aria-checked': 'false' }, [el('span', { text: 'Ring like an alarm' }), el('i', { 'aria-hidden': 'true' })]);
    alarmBox.appendChild(aSw); alarmBox.appendChild(el('p', { class: 'hr-help', text: 'Off by default. When on, each reminder rings like the Alarm Clock, with Snooze and Stop, until you answer it. Works in the HeyTools Android app.' }));
    body.appendChild(fsHow); body.appendChild(fsStart); body.appendChild(alarmBox); body.appendChild(msg);
    var head = el('div', { class: 'hr-top' }, [el('h2', { text: opts.heading || 'Reminders', id: 'hr-h' + n + 'x' }), sw]);
    host.classList.add('hr'); host.appendChild(head); host.appendChild(body);
    var perm = null;
    function paint() {
      sw.setAttribute('aria-checked', String(cfg.on)); body.hidden = !cfg.on; aSw.setAttribute('aria-checked', String(cfg.alarm));
      chipEls.forEach(function (b) { b.setAttribute('aria-checked', String(b.getAttribute('data-m') === cfg.mode)); b.tabIndex = b.getAttribute('data-m') === cfg.mode ? 0 : -1; });
      sNow.setAttribute('aria-checked', String(cfg.start === 'now')); sTime.setAttribute('aria-checked', String(cfg.start === 'time')); sNow.tabIndex = cfg.start === 'now' ? 0 : -1; sTime.tabIndex = cfg.start === 'time' ? 0 : -1;
      var interval = cfg.mode !== 'once' && cfg.mode !== 'daily';
      custom.hidden = cfg.mode !== 'custom'; ch.value = cfg.cH; cm.value = cfg.cM;
      sChips.hidden = !interval; sLeg.textContent = interval ? 'Start' : 'Time'; eLab.hidden = !interval; tLab.hidden = !(cfg.start === 'time' || !interval);
      tLab.firstChild.textContent = interval ? 'Start at' : 'At'; tIn.value = cfg.startTime; eIn.value = cfg.end;
    }
    function commit(askPerm) {
      cfg = clean(Object.assign({}, cfg, { meta: meta })); if (cfg.on && cfg.start === 'now' && (askPerm === 'restart')) cfg.startedAt = Date.now();
      if (cfg.on && !cfg.startedAt) cfg.startedAt = Date.now();
      save(g, cfg); paint(); msg.textContent = describe(cfg);
      var N = root.HeyNotify;
      var go = function (r) { if (r === 'denied') msg.textContent = 'Notifications are blocked. Allow HeyTools in your phone settings to get reminders.'; return apply(g, cfg); };
      if (cfg.on && N && N.requestPermission) { return N.requestPermission().then(function (r) { if (cfg.alarm && N.requestExactPermission) return N.requestExactPermission().then(function () { return r; }); return r; }).then(go); }
      return go('granted');
    }
    chips.addEventListener('click', function (e) { var b = e.target.closest('[data-m]'); if (!b) return; cfg.mode = b.getAttribute('data-m'); if (cfg.mode === 'once' || cfg.mode === 'daily') cfg.start = 'time'; commit('restart'); });
    chips.addEventListener('keydown', function (e) { var k = e.key; if (k !== 'ArrowRight' && k !== 'ArrowLeft' && k !== 'ArrowDown' && k !== 'ArrowUp') return; var i = chipEls.indexOf(document.activeElement); if (i < 0) return; e.preventDefault(); i = (i + (k === 'ArrowRight' || k === 'ArrowDown' ? 1 : chipEls.length - 1)) % chipEls.length; chipEls[i].focus(); chipEls[i].click(); });
    sChips.addEventListener('click', function (e) { var b = e.target.closest('[data-s]'); if (!b) return; cfg.start = b.getAttribute('data-s'); commit('restart'); });
    sw.addEventListener('click', function () { cfg.on = !cfg.on; commit('restart'); });
    aSw.addEventListener('click', function () { cfg.alarm = !cfg.alarm; commit('restart'); });
    ch.addEventListener('change', function () { cfg.cH = +ch.value || 0; commit('restart'); }); cm.addEventListener('change', function () { cfg.cM = +cm.value || 0; commit('restart'); });
    tIn.addEventListener('change', function () { cfg.startTime = tIn.value || cfg.startTime; commit('restart'); }); eIn.addEventListener('change', function () { cfg.end = eIn.value || ''; commit('restart'); });
    paint(); msg.textContent = cfg.on ? describe(cfg) : '';
    cfg.meta = meta; if (cfg.on) { if (!cfg.startedAt) cfg.startedAt = Date.now(); save(g, cfg); apply(g, cfg); }
    return { get: function () { return cfg; } };
  }
  root.HeyRemind = { MODES: MODES, plan: plan, series: series, items: items, describe: describe, clean: clean, mount: mount, apply: apply, get: get, rearmAll: rearmAll, ALARM_BASE: ALARM_BASE };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.HeyRemind;
})(typeof window !== 'undefined' ? window : globalThis);
