/* HeyTools first-run welcome. Three short screens, skippable, shown once.
   The "done" flag is heytools.onboarded.v1 (listed in storage-policy.json, class preferences, unencrypted).
   No permission is requested here: each tool asks only when you use a feature that needs it. */
(function () {
  'use strict';
  var KEY = 'heytools.onboarded.v1';

  function done() { try { return JSON.parse(localStorage.getItem(KEY)) === true; } catch (e) { return false; } }
  function mark() { try { localStorage.setItem(KEY, 'true'); } catch (e) { /* private mode: it may show again, nothing breaks */ } }

  /* what each answer puts first on the home screen */
  var Q1 = [
    { id: 'plan', label: '📝 Stay organised', tools: ['notes-to-do-list', 'habit-tracker', 'focus-timer', 'countdown-timers'] },
    { id: 'money', label: '💸 Money', tools: ['expense-tracker', 'split-bills', 'calculator'] },
    { id: 'media', label: '🎵 Music and video', tools: ['music-player', 'video-player', 'recorder'] },
    { id: 'photo', label: '📷 Photos and documents', tools: ['document-scanner', 'image-resizer', 'geo-camera', 'qr-scanner'] },
    { id: 'safe', label: '🔒 Privacy and security', tools: ['privacy-dashboard', 'password-generator', 'charge-guard'] },
    { id: 'tools', label: '🧰 Everyday tools', tools: ['calculator', 'unit-converter', 'flashlight', 'compass'] },
    { id: 'fun', label: '🎮 Fun and games', tools: ['spin-wheel', 'typing-test', 'dice-roller'] }
  ];
  var Q2 = [
    { id: 'alarm', label: '⏰ Wake up on time', tools: ['alarm-clock'] },
    { id: 'health', label: '💧 Health habits', tools: ['water-tracker', 'habit-tracker', 'breathing', 'sleep-calculator'] },
    { id: 'work', label: '💼 Study or work focus', tools: ['focus-timer', 'notes-to-do-list', 'word-counter'] },
    { id: 'scan', label: '📄 Scan and share', tools: ['document-scanner', 'qr-scanner', 'image-compress'] },
    { id: 'phone', label: '📱 Keep my phone safe', tools: ['charge-guard', 'storage-analyzer', 'privacy-dashboard'] }
  ];
  var SCREENS = [
    { ico: '🔒', title: 'Welcome to HeyTools', text: 'No ads. No account. Your notes, trackers and files stay on this device.', hint: 'Two quick questions to put the right tools first. You can change this any time.' },
    { ico: '🧭', title: 'What do you want to do?', text: 'Pick any that fit.', q: Q1 },
    { ico: '⭐', title: 'Which of these do you need every day?', text: 'Pick any that fit, or skip.', q: Q2 },
    { ico: '✨', title: 'You are set', text: 'Your tools are arranged. Camera, microphone and location are only requested when a tool needs one. After setup the app asks once to allow notifications, which alarms, reminders and update alerts need.', hint: 'Privacy and lock options are in Settings whenever you want them.', settings: true }
  ];

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }

  /* opts.openSettings: function that opens the Settings sheet. opts.skipIf: true to stay hidden (for example a deep link). */
  function start(opts) {
    opts = opts || {};
    if (done() || opts.skipIf) return;
    var prev = document.activeElement, step = 0, picked = {};
    var wrap = el('div', 'sheet-wrap'); wrap.id = 'onbWrap';
    var sheet = el('div', 'sheet onb'); sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-labelledby', 'onbTitle');
    var body = el('div', 'onb-body');
    var ico = el('div', 'onb-ico'); ico.setAttribute('aria-hidden', 'true');
    var title = el('h2'); title.id = 'onbTitle';
    var text = el('p'), hint = el('p', 'hint');
    var chips = el('div', 'onb-chips'); chips.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:10px 0';
    var link = el('button', 'btn', 'Open Settings'); link.type = 'button'; link.style.margin = '4px 0 8px';
    var dots = el('div', 'onb-dots'); dots.setAttribute('aria-hidden', 'true');
    SCREENS.forEach(function () { dots.appendChild(document.createElement('i')); });
    var actions = el('div', 'onb-actions');
    var skip = el('button', 'btn', 'Skip'); skip.type = 'button';
    var next = el('button', 'btn primary', 'Next'); next.type = 'button';
    actions.appendChild(skip); actions.appendChild(next);
    [ico, title, text, chips, hint, link, dots, actions].forEach(function (n) { body.appendChild(n); });
    sheet.appendChild(body); wrap.appendChild(el('div', 'sheet-scrim')); wrap.appendChild(sheet);

    function render() {
      var s = SCREENS[step];
      ico.textContent = s.ico; title.textContent = s.title; text.textContent = s.text; hint.textContent = s.hint;
      chips.textContent = ''; chips.hidden = !s.q;
      if (s.q) s.q.forEach(function (o) {
        var b = el('button', 'btn', o.label); b.type = 'button'; b.setAttribute('aria-pressed', String(!!picked[o.id]));
        if (picked[o.id]) b.className = 'btn primary';
        b.onclick = function () { picked[o.id] = !picked[o.id]; render(); };
        chips.appendChild(b);
      });
      link.hidden = !(s.settings && typeof opts.openSettings === 'function');
      for (var i = 0; i < dots.children.length; i++) dots.children[i].className = i === step ? 'on' : '';
      next.textContent = step === SCREENS.length - 1 ? 'Get started' : 'Next';
      skip.hidden = step === SCREENS.length - 1;
      if (SCREENS[step].q) next.textContent = 'Next';
    }
    function arrange() {
      var ids = [];
      Q2.concat(Q1).forEach(function (o) { if (picked[o.id]) o.tools.forEach(function (t) { if (ids.indexOf(t) < 0) ids.push(t); }); });
      if (ids.length && typeof opts.arrange === 'function') opts.arrange(ids);
    }
    function finish(after) {
      arrange(); mark(); document.removeEventListener('keydown', onKey, true); wrap.remove();
      if (typeof after === 'function') after(); else if (prev && prev.focus) { try { prev.focus(); } catch (e) { /* ignore */ } }
    }
    function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); finish(); } }
    next.onclick = function () { if (step < SCREENS.length - 1) { step++; render(); } else finish(); };
    skip.onclick = function () { finish(); };
    link.onclick = function () { finish(opts.openSettings); };
    document.addEventListener('keydown', onKey, true);
    document.body.appendChild(wrap); render(); next.focus();
  }

  window.HeyOnboarding = { start: start, done: done, KEY: KEY };
})();
