import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { buildHeatmap, levelOf } = require('../../assets/js/console/heatmap.js');

const END = new Date('2026-12-14T12:00:00'); // a Monday

test('levels follow thresholds', () => {
  assert.deepEqual([0, 1, 4, 5, 14, 15, 39, 40, 74].map(levelOf), [0, 1, 1, 2, 2, 3, 3, 4, 4]);
});

test('grid is 52 full weeks plus the current partial week, starting on a Sunday', () => {
  const { cells } = buildHeatmap({}, END);
  const first = new Date(cells[0].date + 'T12:00:00');
  assert.equal(first.getDay(), 0);
  assert.equal(cells.at(-1).date, '2026-12-14');
  assert.equal(cells.length, 52 * 7 + END.getDay() + 1);
});

test('totals ignore dates outside the window', () => {
  const { totals, cells } = buildHeatmap({ '2026-12-10': 3, '2026-12-11': 40, '2025-01-01': 99, '2026-12-20': 5 }, END);
  assert.deepEqual(totals, { commits: 43, ship_days: 2, peak_day: 40 });
  assert.equal(cells.find(c => c.date === '2026-12-11').level, 4);
});

test('empty or undefined daily gives all-zero cells and zero totals', () => {
  for (const d of [undefined, null, {}]) {
    const { cells, totals } = buildHeatmap(d, END);
    assert.ok(cells.every(c => c.n === 0 && c.level === 0));
    assert.deepEqual(totals, { commits: 0, ship_days: 0, peak_day: 0 });
  }
});

test('months label each column where a new month starts', () => {
  const { months } = buildHeatmap({}, END);
  assert.equal(months.length, 53);
  assert.ok(months.filter(Boolean).length >= 12);
  assert.ok(months.includes('dec'));
});
