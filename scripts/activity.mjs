#!/usr/bin/env node
// Builds _data/activity.json from local git history.
// Run before deploying: node scripts/activity.mjs
//
// Privacy rules:
//  - every repo under config.root counts towards the totals and heatmap;
//  - only repos listed in config.named are ever named;
//  - private named repos show commit counts, never commit messages;
//  - repos whose origin remote matches config.all_authors_remotes (or named with all_authors: true)
//    count every author's commits, not only config.author's.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const DAY = 86400000;
const RECENT_MAX = 10;

// Local calendar date of the commit's author time, as written in the ISO string (keeps the author's own day).
const dayOf = iso => iso.slice(0, 10);

function originOf(dir) {
  try {
    return execFileSync('git', ['-C', dir, 'remote', 'get-url', 'origin'],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch { return ''; }
}

// author null = every author.
function repoCommits(dir, author, since) {
  let out;
  try {
    // No --since: git stops walking at the first commit older than the cutoff, which
    // skips newer commits behind it when dates are out of order. Filter here instead.
    out = execFileSync('git', ['-C', dir, 'log', '--all', ...(author ? [`--author=${author}`] : []),
      '--format=%H%x1f%aI%x1f%s'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch { return []; }
  const seen = new Set();
  return out.split('\n').filter(Boolean).map(l => l.split('\x1f'))
    .filter(([h]) => !seen.has(h) && seen.add(h))
    .map(([, date, subject]) => ({ date, subject }))
    .filter(c => new Date(c.date) >= since);
}

export function collect(config, now = new Date()) {
  const root = config.root.replace(/^~(?=$|\/)/, homedir());
  const since = new Date(now.getTime() - 365 * DAY);
  const since30 = now.getTime() - 30 * DAY;
  const named = new Map((config.named || []).map(n => [n.dir, n]));

  const daily = {};
  const repos = [];
  const recent = [];
  let last = null;

  const dirs = existsSync(root)
    ? readdirSync(root).filter(d => { const p = join(root, d); return statSync(p).isDirectory() && existsSync(join(p, '.git')); })
    : [];

  const orgRemotes = config.all_authors_remotes || [];
  for (const d of dirs) {
    const meta = named.get(d);
    const allAuthors = meta?.all_authors || (orgRemotes.length && orgRemotes.some(r => originOf(join(root, d)).includes(r)));
    const commits = repoCommits(join(root, d), allAuthors ? null : config.author, since);
    for (const c of commits) {
      const k = dayOf(c.date);
      daily[k] = (daily[k] || 0) + 1;
      if (!last || new Date(c.date) > new Date(last)) last = c.date;
    }
    if (!meta) continue;
    repos.push({ name: meta.name, org: meta.org, commits_30d: commits.filter(c => new Date(c.date).getTime() >= since30).length });
    if (meta.public) {
      for (const c of commits) recent.push({ date: dayOf(c.date), repo: meta.name, text: c.subject, t: c.date });
    } else {
      const byDay = {};
      for (const c of commits) {
        const k = dayOf(c.date);
        byDay[k] = byDay[k] || { n: 0, t: c.date };
        byDay[k].n++;
        if (c.date > byDay[k].t) byDay[k].t = c.date;
      }
      for (const [k, v] of Object.entries(byDay))
        recent.push({ date: k, repo: meta.name, text: `${v.n} commit${v.n === 1 ? '' : 's'}`, t: v.t });
    }
  }

  // Keep config order for repos.
  const order = [...named.values()].map(n => n.name);
  repos.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
  recent.sort((a, b) => new Date(b.t) - new Date(a.t));

  const counts = Object.values(daily);
  return {
    generated_at: now.toISOString(),
    last_commit: last,
    totals: {
      commits: counts.reduce((a, b) => a + b, 0),
      ship_days: counts.length,
      peak_day: counts.length ? Math.max(...counts) : 0,
    },
    daily: Object.fromEntries(Object.entries(daily).sort()),
    repos,
    recent: recent.slice(0, RECENT_MAX).map(({ date, repo, text }) => ({ date, repo, text })),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const here = dirname(fileURLToPath(import.meta.url));
  const config = JSON.parse(readFileSync(join(here, 'activity.config.json'), 'utf8'));
  const data = collect(config);
  const out = join(here, '..', '_data', 'activity.json');
  writeFileSync(out, JSON.stringify(data, null, 2) + '\n');
  console.log(`wrote ${out}: ${data.totals.commits} commits over ${data.totals.ship_days} days, last ${data.last_commit}`);
}
