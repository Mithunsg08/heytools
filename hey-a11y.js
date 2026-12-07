/* HeyTools shared accessibility layer (hey-a11y.js). Load with <script src="../hey-a11y.js" defer></script>.
   No dependencies, no network, no storage. Safe to load twice. What it does, for every tool:
   1. Dialogs: when a dialog opens (<dialog>, role=dialog, role=alertdialog, aria-modal) focus moves into it;
      for modal ones Tab/Shift+Tab stay inside and the page behind is made inert; Escape closes it when it has a
      clear close/cancel control; when it closes focus returns to the control that opened it.
   2. Skip link ("Skip to main content") to the main landmark.
   3. window.HeyA11y.announce(text, 'polite'|'assertive'): speak a message through a screen-reader live region.
   4. Gives an unnamed dialog an accessible name from its first heading.
   A tool opts a dialog out of the Escape behaviour with data-hey-noesc, and out of everything with data-hey-a11y="off". */
(function () {
  'use strict';
  if (window.HeyA11y) return;
  var DLG = 'dialog,[role="dialog"],[role="alertdialog"],[aria-modal="true"]';
  var FOCUSABLE = 'a[href],area[href],button,input:not([type="hidden"]),select,textarea,summary,iframe,[contenteditable="true"],[tabindex]';
  var CLOSE_SEL = '[data-close],[data-dismiss],[aria-label*="close" i],[aria-label*="cancel" i],[aria-label*="dismiss" i],button[id*="close" i],button[id*="cancel" i],button[id*="dismiss" i],button[id*="later" i],.close,.cancel,.x';
  var CLOSE_TEXT = /^(close|cancel|done|dismiss|not now|no thanks|later|back|ok|okay|got it|×|✕|✖|x)$/i;
  var state = new WeakMap();     // dialog element -> { open, opener, inerted }
  var stack = [];                // open dialogs, last = top
  var lastFocus = null;          // last focused element outside any dialog
  var lastTrigger = null;        // last control activated by click / Enter / Space: { el, t }
  var timer = 0;

  function visible(el) {
    if (!el || !el.isConnected) return false;
    for (var n = el; n && n.nodeType === 1; n = n.parentElement) {
      if (n.hasAttribute('hidden') || n.getAttribute('aria-hidden') === 'true' || n.inert) return false;
    }
    var s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) < 0.02) return false;
    var r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    return r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth;
  }
  function isOpen(d) { return d.tagName === 'DIALOG' ? d.open && visible(d) : visible(d); }
  function isModal(d) {
    if (d.getAttribute('aria-modal') === 'true') return true;
    try { return d.tagName === 'DIALOG' && d.matches(':modal'); } catch (e) { return false; }
  }
  function focusables(root) {
    var out = [], nodes = root.querySelectorAll(FOCUSABLE);
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.disabled || n.tabIndex < 0 || n.getAttribute('aria-hidden') === 'true') continue;
      if (n.tagName === 'INPUT' && n.type === 'radio' && !n.checked && root.querySelector('input[type="radio"][name="' + n.name + '"]:checked')) continue;
      if (visible(n)) out.push(n);
    }
    return out;
  }
  function nameDialog(d) {
    if (d.getAttribute('aria-label') || d.getAttribute('aria-labelledby')) return;
    var h = d.querySelector('h1,h2,h3,h4,[class*="title" i],[class*="heading" i]');
    var t = h && (h.textContent || '').replace(/\s+/g, ' ').trim();
    if (t) d.setAttribute('aria-label', t.slice(0, 80));
  }
  function setInert(d) {
    var list = [];
    for (var n = d; n && n !== document.body; n = n.parentElement) {
      var p = n.parentElement; if (!p) break;
      for (var i = 0; i < p.children.length; i++) {
        var sib = p.children[i];
        if (sib === n || sib.inert || /^(SCRIPT|STYLE|LINK|META|TEMPLATE)$/.test(sib.tagName)) continue;
        if (sib.matches('[aria-live],[role="status"],[role="alert"],[data-hey-keep]')) continue; // toasts must still be announced
        if (sib.querySelector && sib.querySelector('[aria-live],[role="status"],[role="alert"]') && !sib.contains(d)) continue;
        sib.inert = true; sib.__heyInert = true; list.push(sib);
      }
      if (p === document.body) break;
    }
    return list;
  }
  function onOpen(d) {
    var a0 = document.activeElement, opener = null;
    if (lastTrigger && Date.now() - lastTrigger.t < 2000 && lastTrigger.el.isConnected && !d.contains(lastTrigger.el)) opener = lastTrigger.el;
    else if (a0 && a0 !== document.body && !d.contains(a0)) opener = a0;
    else opener = lastFocus;
    var st = { open: true, opener: opener, inerted: [] };
    state.set(d, st); stack.push(d);
    nameDialog(d);
    if (d.getAttribute('role') !== 'alertdialog' && d.tagName !== 'DIALOG' && !d.hasAttribute('aria-modal') && /dialog/.test(d.getAttribute('role') || '') && d.matches('.sheet,.modal,[class*="sheet"],[class*="modal"]')) d.setAttribute('aria-modal', 'true');
    if (isModal(d) && d.tagName !== 'DIALOG') st.inerted = setInert(d);
    if (d.contains(document.activeElement) && document.activeElement !== d) return; // the tool already moved focus in
    var f = focusables(d), target = d.querySelector('[autofocus]');
    if (d.getAttribute('role') === 'alertdialog') {                                  // least destructive choice first
      for (var i = 0; i < f.length; i++) if (CLOSE_TEXT.test((f[i].textContent || '').trim()) || /cancel|close|later/i.test(f[i].id + ' ' + (f[i].getAttribute('aria-label') || ''))) { target = f[i]; break; }
    }
    target = target || f[0] || d;
    if (target === d && !d.hasAttribute('tabindex')) d.setAttribute('tabindex', '-1');
    try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); }
  }
  function onClose(d) {
    var st = state.get(d); if (!st || !st.open) return;
    st.open = false; var i = stack.indexOf(d); if (i > -1) stack.splice(i, 1);
    st.inerted.forEach(function (n) { n.inert = false; n.__heyInert = false; }); st.inerted = [];
    var back = st.opener;
    var a = document.activeElement;
    if (a === document.body || (a && d.contains(a))) {
      if (back && back.isConnected && visible(back)) { try { back.focus({ preventScroll: true }); } catch (e) { back.focus(); } }
    }
  }
  function reconcile() {
    timer = 0;
    var all = document.querySelectorAll(DLG), seen = [];
    for (var i = 0; i < all.length; i++) {
      var d = all[i]; if (d.closest('[data-hey-a11y="off"]')) continue; seen.push(d);
      var st = state.get(d), open = isOpen(d);
      if (open && !(st && st.open)) onOpen(d);
      else if (!open && st && st.open) onClose(d);
    }
    for (var j = stack.length - 1; j >= 0; j--) if (seen.indexOf(stack[j]) < 0 || !stack[j].isConnected) onClose(stack[j]); // removed from the DOM
    if (!stack.length) { // watchdog: never leave the page inert when no dialog is open
      var left = document.querySelectorAll('[inert]');
      for (var k = 0; k < left.length; k++) if (left[k].__heyInert) left[k].inert = false;
    }
  }
  function schedule() { if (!timer) timer = window.requestAnimationFrame(reconcile); window.clearTimeout(schedule.late); schedule.late = window.setTimeout(reconcile, 380); }

  function top() { return stack.length ? stack[stack.length - 1] : null; }
  function remember(e) {
    var t = e.target && e.target.closest ? e.target.closest('button,a[href],[role="button"],[role="tab"],[role="menuitem"],summary,input,select,[tabindex]') : null;
    if (t && !t.closest(DLG)) lastTrigger = { el: t, t: Date.now() };
  }
  document.addEventListener('click', remember, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') remember(e); }, true);
  document.addEventListener('focusin', function (e) {
    if (!e.target.closest || !e.target.closest(DLG)) lastFocus = e.target;
    var d = top();
    if (!d) return;
    if (isModal(d) && !d.contains(e.target)) { var f = focusables(d); (f[0] || d).focus({ preventScroll: true }); } // focus escaped a modal
  }, true);
  document.addEventListener('keydown', function (e) {
    var d = top(); if (!d) return;
    if (e.key === 'Tab' && isModal(d)) {
      var f = focusables(d); if (!f.length) { e.preventDefault(); d.focus(); return; }
      var first = f[0], last = f[f.length - 1], a = document.activeElement;
      if (!d.contains(a)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && (a === first || a === d)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
    } else if (e.key === 'Escape' && !e.defaultPrevented && !d.hasAttribute('data-hey-noesc') && !e.isComposing) {
      window.setTimeout(function () {
        if (!isOpen(d)) return;                                   // the tool already closed it
        if (d.tagName === 'DIALOG' && d.open) { d.close(); return; }
        var btn = d.querySelector(CLOSE_SEL), bs = d.querySelectorAll('button,[role="button"]');
        if (!btn) for (var i = 0; i < bs.length; i++) if (CLOSE_TEXT.test((bs[i].getAttribute('aria-label') || bs[i].textContent || '').trim())) { btn = bs[i]; break; }
        if (!btn) { var scrim = d.parentElement && d.parentElement.querySelector('.scrim,.backdrop,[class*="scrim"]'); btn = scrim; }
        if (btn) btn.click();
      }, 0);
    }
  }, false);

  function watch() {
    new MutationObserver(schedule).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'open', 'aria-hidden', 'role', 'aria-modal'] });
    ['transitionend', 'animationend', 'toggle', 'close'].forEach(function (t) { document.addEventListener(t, schedule, true); });
    schedule();
  }

  // ---- live-region announcer -------------------------------------------------------------------------------
  var regions = {};
  function region(kind) {
    if (regions[kind] && regions[kind].isConnected) return regions[kind];
    var r = document.createElement('div');
    r.className = 'hey-sr-only'; r.setAttribute('data-hey-keep', ''); r.setAttribute('aria-live', kind); r.setAttribute('aria-atomic', 'true');
    r.setAttribute('role', kind === 'assertive' ? 'alert' : 'status');
    document.body.appendChild(r); return (regions[kind] = r);
  }
  function announce(text, kind) {
    var r = region(kind === 'assertive' ? 'assertive' : 'polite');
    r.textContent = '';
    window.setTimeout(function () { r.textContent = String(text == null ? '' : text); }, 60); // re-insert so repeated text is spoken again
  }

  // ---- skip link ---------------------------------------------------------------------------------------------
  function skipLink() {
    if (document.querySelector('.hey-skip')) return;
    var main = document.querySelector('main,[role="main"]'); if (!main) return;
    if (!main.id) main.id = 'hey-main';
    if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
    var a = document.createElement('a'); a.className = 'hey-skip'; a.href = '#' + main.id; a.textContent = 'Skip to main content';
    a.addEventListener('click', function (e) { e.preventDefault(); main.focus({ preventScroll: false }); });
    document.body.insertBefore(a, document.body.firstChild);
  }


  // ---- arrow keys in tab lists (role="tablist"): Left/Right (Up/Down when vertical), Home, End ----------------------
  document.addEventListener('keydown', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[role="tab"]') : null; if (!t) return;
    var list = t.closest('[role="tablist"]'); if (!list || e.altKey || e.ctrlKey || e.metaKey) return;
    var tabs = Array.prototype.filter.call(list.querySelectorAll('[role="tab"]'), function (x) { return !x.disabled && visible(x); });
    var i = tabs.indexOf(t), vert = list.getAttribute('aria-orientation') === 'vertical', n = -1;
    if (e.key === (vert ? 'ArrowDown' : 'ArrowRight')) n = (i + 1) % tabs.length;
    else if (e.key === (vert ? 'ArrowUp' : 'ArrowLeft')) n = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') n = 0; else if (e.key === 'End') n = tabs.length - 1;
    if (n < 0 || n === i) return;
    e.preventDefault(); tabs[n].focus(); tabs[n].click();
  });

  window.HeyA11y = { announce: announce, version: 1 };
  function start() { skipLink(); watch(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
