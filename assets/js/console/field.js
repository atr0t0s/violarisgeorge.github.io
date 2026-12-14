// Background dot field that brightens near the cursor. One static frame under reduced motion.
(function () {
  'use strict';
  var cv = document.getElementById('field');
  if (!cv || !cv.getContext) return;
  var cx = cv.getContext('2d');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PITCH = 22, RADIUS = 220;
  var W, H, dpr, mx = -9999, my = -9999, raf = null;

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.width = Math.floor(window.innerWidth * dpr);
    H = cv.height = Math.floor(window.innerHeight * dpr);
    cv.style.width = window.innerWidth + 'px';
    cv.style.height = window.innerHeight + 'px';
  }

  function draw(t) {
    cx.clearRect(0, 0, W, H);
    var g = PITCH * dpr, R = RADIUS * dpr;
    for (var x = g / 2; x < W; x += g) {
      for (var y = g / 2; y < H; y += g) {
        var k = Math.max(0, 1 - Math.hypot(x - mx, y - my) / R);
        var w = 0.5 + 0.5 * Math.sin(x * 0.004 + y * 0.003 + t * 0.0006);
        var a = 0.05 + 0.05 * w + k * 0.55;
        cx.fillStyle = k > 0.05 ? 'rgba(182,242,58,' + a + ')' : 'rgba(255,255,255,' + a + ')';
        var s = (1 + k * 1.6) * dpr;
        cx.fillRect(x - s / 2, y - s / 2, s, s);
      }
    }
    if (!reduce && !document.hidden) raf = requestAnimationFrame(draw);
    else raf = null;
  }

  size();
  window.addEventListener('resize', function () { size(); if (!raf) draw(0); });
  if (!reduce) {
    window.addEventListener('mousemove', function (e) { mx = e.clientX * dpr; my = e.clientY * dpr; }, { passive: true });
    document.addEventListener('visibilitychange', function () { if (!document.hidden && !raf) raf = requestAnimationFrame(draw); });
  }
  draw(0);
})();
