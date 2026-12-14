// Homepage motion: boot log reveal, name decode, counters, ask-bar prompts.
// All content is already in the HTML; with reduced motion nothing here animates.
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // "/" focuses the ask bar (unless typing somewhere already).
  var ask = document.querySelector('[data-ask]');
  document.addEventListener('keydown', function (e) {
    if (e.key !== '/' || !ask) return;
    var t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    e.preventDefault();
    ask.focus();
  });

  // Ask bar: cycle example questions the /ask agent already covers.
  if (ask && !reduce) {
    var qs = [
      'what is spectre.ai actually solving?',
      'how does vio differ from react?',
      'why build an AI framework in PHP?',
      'what has george built with RL?'
    ];
    var base = ask.getAttribute('placeholder');
    var qi = 0, timer = null;
    var idle = function () { return !ask.value && document.activeElement !== ask; };
    var type = function () {
      if (!idle()) { timer = setTimeout(type, 1500); return; }
      var q = qs[qi++ % qs.length], i = 0;
      var step = function () {
        if (!idle()) { ask.setAttribute('placeholder', base); timer = setTimeout(type, 1500); return; }
        ask.setAttribute('placeholder', q.slice(0, ++i));
        if (i < q.length) timer = setTimeout(step, 38);
        else timer = setTimeout(erase, 1800);
      };
      var erase = function () {
        var cur = ask.getAttribute('placeholder');
        if (!idle() || !cur) { ask.setAttribute('placeholder', base); timer = setTimeout(type, 400); return; }
        ask.setAttribute('placeholder', cur.slice(0, -1));
        timer = setTimeout(erase, 18);
      };
      step();
    };
    ask.addEventListener('focus', function () { ask.setAttribute('placeholder', base); });
    timer = setTimeout(type, 2200);
  }

  if (reduce) return;

  // Boot log: reveal lines one by one (they are visible in the HTML without JS).
  var boot = document.querySelector('[data-boot]');
  if (boot) {
    var lines = Array.prototype.slice.call(boot.children);
    lines.forEach(function (l) { l.style.visibility = 'hidden'; });
    lines.forEach(function (l, i) { setTimeout(function () { l.style.visibility = ''; }, 140 * i); });
  }

  // Name decode: scramble the existing text, settling left to right.
  var glyphs = '█▓▒░<>/\\|=+*#%01ΣΛΞΨ';
  document.querySelectorAll('[data-decode]').forEach(function (el, n) {
    var target = el.textContent, frames = 18, f = 0;
    el.setAttribute('aria-label', target);
    setTimeout(function step() {
      var done = (f / frames) * target.length;
      el.textContent = target.split('').map(function (c, i) {
        return i < done ? c : glyphs[Math.floor(Math.random() * glyphs.length)];
      }).join('');
      if (++f <= frames) setTimeout(step, 32);
      else { el.textContent = target; el.removeAttribute('aria-label'); }
    }, 450 + n * 120);
  });

  // Counters count up to the server-rendered value.
  document.querySelectorAll('[data-count]').forEach(function (el) {
    var to = parseInt(el.getAttribute('data-count'), 10);
    if (!(to > 0)) return;
    var v = 0, inc = Math.max(1, Math.ceil(to / 40));
    el.textContent = '0';
    setTimeout(function () {
      var it = setInterval(function () {
        v = Math.min(to, v + inc);
        el.textContent = v.toLocaleString('en');
        if (v >= to) clearInterval(it);
      }, 25);
    }, 600);
  });
})();
