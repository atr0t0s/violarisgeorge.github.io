// Top-bar chrome: Nicosia clock, last-commit age, mobile menu, layout check hook.
(function () {
  'use strict';

  var clock = document.querySelector('[data-clock]');
  if (clock) {
    var fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Nicosia', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    var tick = function () { clock.textContent = 'NIC ' + fmt.format(new Date()); };
    tick();
    setInterval(tick, 1000);
  }

  var lc = document.querySelector('[data-last-commit]');
  if (lc) {
    var t = new Date(lc.getAttribute('data-last-commit'));
    if (!isNaN(t)) {
      var age = function () {
        var m = Math.max(0, Math.round((Date.now() - t) / 60000));
        var s = m < 60 ? m + 'm' : m < 1440 ? Math.round(m / 60) + 'h' : Math.round(m / 1440) + 'd';
        lc.querySelector('.lbl').textContent = 'last commit ' + s + ' ago';
      };
      age();
      setInterval(age, 60000);
    }
  }

  // Thousands separators for server-rendered counters.
  document.querySelectorAll('[data-count]').forEach(function (el) {
    var n = parseInt(el.getAttribute('data-count'), 10);
    if (!isNaN(n)) el.textContent = n.toLocaleString('en');
  });

  var bar = document.getElementById('bar');
  var menu = document.querySelector('[data-menu]');
  if (bar && menu) {
    menu.addEventListener('click', function () {
      var open = bar.classList.toggle('open');
      menu.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // Used by scripts/check-layout.mjs: record horizontal overflow on <html>.
  if (/[?&]layoutcheck\b/.test(location.search)) {
    window.addEventListener('load', function () {
      setTimeout(function () {
        document.documentElement.setAttribute('data-overflow',
          String(document.documentElement.scrollWidth - window.innerWidth));
      }, 300);
    });
  }
})();
