/* HeyTools first-run welcome. Three short screens, skippable, shown once.
   The "done" flag is heytools.onboarded.v1 (listed in storage-policy.json, class preferences, unencrypted).
   No permission is requested here: each tool asks only when you use a feature that needs it. */
(function () {
  'use strict';
  var KEY = 'heytools.onboarded.v1';

  function done() { try { return JSON.parse(localStorage.getItem(KEY)) === true; } catch (e) { return false; } }
  function mark() { try { localStorage.setItem(KEY, 'true'); } catch (e) { /* private mode: it may show again, nothing breaks */ } }

  var SCREENS = [
    { ico: '🔒', title: 'Welcome to HeyTools', text: 'No ads. No account. Your notes, trackers and files stay on this device.', hint: 'Everything runs locally first. Only a few tools need the internet, and they say so.' },
    { ico: '⚙️', title: 'Your privacy, your choice', text: 'Lock options and private-data protection live in Settings. You can set them up whenever you like.', hint: 'Nothing is locked until you decide.', settings: true },
    { ico: '✨', title: 'Asked only when needed', text: 'Camera, microphone and location are requested only when a tool needs one. After setup the app asks once to allow notifications, which alarms, reminders and update alerts need.', hint: 'You can say no and keep using everything else.' }
  ];

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }

  /* opts.openSettings: function that opens the Settings sheet. opts.skipIf: true to stay hidden (for example a deep link). */
  function start(opts) {
    opts = opts || {};
    if (done() || opts.skipIf) return;
    var prev = document.activeElement, step = 0;
    var wrap = el('div', 'sheet-wrap'); wrap.id = 'onbWrap';
    var sheet = el('div', 'sheet onb'); sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-labelledby', 'onbTitle');
    var body = el('div', 'onb-body');
    var ico = el('div', 'onb-ico'); ico.setAttribute('aria-hidden', 'true');
    var title = el('h2'); title.id = 'onbTitle';
    var text = el('p'), hint = el('p', 'hint');
    var link = el('button', 'btn', 'Open Settings'); link.type = 'button'; link.style.margin = '4px 0 8px';
    var dots = el('div', 'onb-dots'); dots.setAttribute('aria-hidden', 'true');
    SCREENS.forEach(function () { dots.appendChild(document.createElement('i')); });
    var actions = el('div', 'onb-actions');
    var skip = el('button', 'btn', 'Skip'); skip.type = 'button';
    var next = el('button', 'btn primary', 'Next'); next.type = 'button';
    actions.appendChild(skip); actions.appendChild(next);
    [ico, title, text, hint, link, dots, actions].forEach(function (n) { body.appendChild(n); });
    sheet.appendChild(body); wrap.appendChild(el('div', 'sheet-scrim')); wrap.appendChild(sheet);

    function render() {
      var s = SCREENS[step];
      ico.textContent = s.ico; title.textContent = s.title; text.textContent = s.text; hint.textContent = s.hint;
      link.hidden = !(s.settings && typeof opts.openSettings === 'function');
      for (var i = 0; i < dots.children.length; i++) dots.children[i].className = i === step ? 'on' : '';
      next.textContent = step === SCREENS.length - 1 ? 'Get started' : 'Next';
      skip.hidden = step === SCREENS.length - 1;
    }
    function finish(after) {
      mark(); document.removeEventListener('keydown', onKey, true); wrap.remove();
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
