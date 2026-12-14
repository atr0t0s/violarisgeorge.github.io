// Commit heatmap: pure builder (tested in scripts/test/heatmap.test.mjs) + DOM render.
(function (root) {
  'use strict';

  var MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

  function levelOf(n) {
    return n >= 40 ? 4 : n >= 15 ? 3 : n >= 5 ? 2 : n > 0 ? 1 : 0;
  }

  function key(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  // Column-major grid: one column per week (Sunday first), `weeks` full weeks plus the week of `end`.
  function buildHeatmap(daily, end, weeks) {
    daily = daily || {};
    weeks = weeks || 52;
    var last = new Date(end.getFullYear(), end.getMonth(), end.getDate(), 12);
    var start = new Date(last);
    start.setDate(start.getDate() - last.getDay() - weeks * 7);

    var cells = [], months = [], totals = { commits: 0, ship_days: 0, peak_day: 0 };
    var prevMonth = -1;
    for (var d = new Date(start); d <= last; d.setDate(d.getDate() + 1)) {
      var k = key(d), n = +daily[k] || 0;
      if (d.getDay() === 0) {
        months.push(d.getMonth() !== prevMonth ? MONTHS[d.getMonth()] : '');
        prevMonth = d.getMonth();
      }
      cells.push({ date: k, n: n, level: levelOf(n) });
      if (n > 0) {
        totals.commits += n;
        totals.ship_days += 1;
        if (n > totals.peak_day) totals.peak_day = n;
      }
    }
    return { cells: cells, months: months, totals: totals };
  }

  function render(el, daily) {
    var data = buildHeatmap(daily, new Date());
    var grid = document.createElement('div');
    grid.className = 'heat';
    grid.setAttribute('role', 'img');
    grid.setAttribute('aria-label', data.totals.commits + ' commits on ' + data.totals.ship_days + ' days in the last 12 months');
    data.cells.forEach(function (c) {
      var i = document.createElement('i');
      if (c.level) i.className = 'l' + c.level;
      i.title = c.date + ': ' + c.n + (c.n === 1 ? ' commit' : ' commits');
      grid.appendChild(i);
    });
    var m = document.createElement('div');
    m.className = 'heat-months';
    m.setAttribute('aria-hidden', 'true');
    var lastLabel = -9;
    data.months.forEach(function (label, col) {
      var s = document.createElement('span');
      // Skip a label that would collide with the previous one (needs ~4 columns of room).
      if (label && col - lastLabel >= 4) { s.textContent = label; lastLabel = col; }
      m.appendChild(s);
    });
    el.textContent = '';
    el.appendChild(grid);
    el.appendChild(m);
  }

  var api = { buildHeatmap: buildHeatmap, levelOf: levelOf, render: render };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Heatmap = api;

  if (typeof document !== 'undefined') {
    var init = function () {
      var src = document.getElementById('activity-daily');
      if (!src) return;
      var daily;
      try { daily = JSON.parse(src.textContent); } catch (e) { return; }
      document.querySelectorAll('[data-heatmap]').forEach(function (el) { render(el, daily); });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : this);
