import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { collect } from '../activity.mjs';

let root, result;
const NOW = new Date('2026-12-14T12:00:00Z');

function commit(dir, msg, date, name = 'George Violaris', email = 'george@host.local') {
  execFileSync('git', ['-C', dir, '-c', `user.name=${name}`, '-c', `user.email=${email}`,
    'commit', '--allow-empty', '-q', '-m', msg], {
    env: { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date },
  });
}
function repo(name) {
  const d = join(root, name);
  mkdirSync(d);
  execFileSync('git', ['init', '-q', d]);
  return d;
}

before(() => {
  root = mkdtempSync(join(tmpdir(), 'activity-'));
  const pub = repo('pub');
  commit(pub, 'feat: alpha', '2026-12-10T10:00:00');
  commit(pub, 'fix: beta', '2026-12-10T11:00:00');
  commit(pub, 'old: gamma', '2025-12-01T11:00:00'); // outside 365 days
  const priv = repo('priv');
  commit(priv, 'secret one', '2026-12-09T09:00:00');
  commit(priv, 'secret two', '2026-12-09T10:00:00');
  commit(priv, 'secret three', '2026-12-09T11:00:00');
  const hidden = repo('hidden');
  commit(hidden, 'hidden work', '2026-12-08T09:00:00');
  commit(hidden, 'collab work', '2026-12-08T10:00:00', 'Matt Coles', 'matt@x.y');
  commit(hidden, 'latest unlisted', '2026-12-13T08:00:00', 'George Violaris', 'other@mail');
  mkdirSync(join(root, 'not-a-repo'));
  writeFileSync(join(root, 'loose-file.txt'), 'x');
  result = collect({
    root, author: 'George Violaris',
    named: [
      { dir: 'pub', name: 'pub', org: 'open-source', public: true },
      { dir: 'priv', name: 'priv', org: 'elicon', public: false },
      { dir: 'gone', name: 'gone', org: 'elicon', public: false },
    ],
  }, NOW);
});
after(() => rmSync(root, { recursive: true, force: true }));

test('totals counts every repo\'s commits by author only', () => {
  assert.equal(result.totals.commits, 7);
  assert.equal(result.totals.ship_days, 4);
  assert.equal(result.totals.peak_day, 3);
});

test('daily keys are YYYY-MM-DD within 365 days', () => {
  assert.equal(result.daily['2026-12-10'], 2);
  assert.equal(result.daily['2025-12-01'], undefined);
  for (const k of Object.keys(result.daily)) assert.match(k, /^\d{4}-\d{2}-\d{2}$/);
});

test('public repo shows messages', () => {
  assert.ok(result.recent.some(r => r.repo === 'pub' && r.text === 'feat: alpha'));
});

test('private repo shows only a count', () => {
  assert.ok(result.recent.some(r => r.date === '2026-12-09' && r.repo === 'priv' && r.text === '3 commits'));
  assert.ok(!result.recent.some(r => r.text.includes('secret')));
});

test('unlisted repo never named', () => {
  const s = JSON.stringify(result);
  assert.ok(!s.includes('hidden'));
  assert.ok(!s.includes('unlisted'));
  assert.ok(!s.includes('Matt'));
  assert.ok(!s.includes('collab'));
});

test('recent is newest-first and capped at 10', () => {
  const dates = result.recent.map(r => r.date);
  assert.deepEqual(dates, [...dates].sort().reverse());
  assert.ok(result.recent.length <= 10);
});

test('repos lists only named repos with commits_30d', () => {
  assert.deepEqual(result.repos, [
    { name: 'pub', org: 'open-source', commits_30d: 2 },
    { name: 'priv', org: 'elicon', commits_30d: 3 },
  ]);
});

test('last_commit is the newest commit across all repos, unlisted included', () => {
  assert.equal(new Date(result.last_commit).toISOString(), new Date('2026-12-13T08:00:00').toISOString());
});

test('missing root or non-git folder is skipped without throwing', () => {
  const r = collect({ root: join(root, 'nope'), author: 'George Violaris', named: [] }, NOW);
  assert.equal(r.totals.commits, 0);
  assert.equal(r.last_commit, null);
});

test('org repos count every author; other repos stay author-only', () => {
  const r2 = mkdtempSync(join(tmpdir(), 'activity-org-'));
  try {
    const mk = (name, remote) => {
      const d = join(r2, name);
      mkdirSync(d);
      execFileSync('git', ['init', '-q', d]);
      if (remote) execFileSync('git', ['-C', d, 'remote', 'add', 'origin', remote]);
      return d;
    };
    const org = mk('orgrepo', 'https://github.com/elicondigital/orgrepo.git');
    commit(org, 'mine', '2026-12-10T10:00:00');
    commit(org, 'teammate work', '2026-12-10T11:00:00', 'Someone Else', 's@e.x');
    const flagged = mk('flagged', 'https://github.com/atr0t0s/flagged.git');
    commit(flagged, 'teammate on flagged', '2026-12-11T11:00:00', 'Someone Else', 's@e.x');
    const other = mk('other', 'https://github.com/someone/other.git');
    commit(other, 'not mine', '2026-12-10T12:00:00', 'Someone Else', 's@e.x');
    const res = collect({
      root: r2, author: 'George Violaris',
      all_authors_remotes: ['github.com/elicondigital/'],
      named: [
        { dir: 'orgrepo', name: 'orgrepo', org: 'elicon', public: true },
        { dir: 'flagged', name: 'flagged', org: 'elicon', public: false, all_authors: true },
      ],
    }, NOW);
    assert.equal(res.totals.commits, 3);
    assert.ok(res.recent.some(e => e.text === 'teammate work'));
    assert.ok(!res.recent.some(e => e.text === 'not mine'));
    assert.ok(!JSON.stringify(res).includes('Someone'));
  } finally { rmSync(r2, { recursive: true, force: true }); }
});
