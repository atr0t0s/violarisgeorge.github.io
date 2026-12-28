#!/usr/bin/env node
// Assertions against a built Jekyll site.
// Usage: node scripts/check-site.mjs [siteDir=_site] [--only group1,group2]
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const onlyIdx = argv.indexOf('--only');
const only = onlyIdx >= 0 ? argv[onlyIdx + 1].split(',') : null;
const siteDir = argv.find((a, i) => !a.startsWith('--') && (onlyIdx < 0 || i !== onlyIdx + 1)) || join(ROOT, '_site');

export function pathFor(site, urlPath) {
  let p = urlPath.replace(/^\//, '');
  if (p === '' || p.endsWith('/')) p += 'index.html';
  return join(site, p);
}
export function read(site, urlPath) {
  const f = pathFor(site, urlPath);
  if (!existsSync(f)) throw new Error(`missing page ${urlPath}`);
  return readFileSync(f, 'utf8');
}
export function htmlFiles(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const f = join(dir, name);
    if (statSync(f).isDirectory()) { if (name !== 'assets') htmlFiles(f, out); }
    else if (name.endsWith('.html')) out.push(f);
  }
  return out;
}
const count = (s, re) => (s.match(re) || []).length;

const groups = {};
const group = (name, fn) => { groups[name] = fn; };

group('baseline', site => {
  const errs = [];
  for (const p of ['/', '/now/', '/projects/', '/lab/'])
    if (!existsSync(pathFor(site, p))) errs.push(`missing ${p}`);
  return errs;
});

group('data', (site, { ROOT }) => {
  const errs = [];
  const f = join(ROOT, '_data', 'projects.yml');
  if (!existsSync(f)) return ['missing _data/projects.yml'];
  const y = readFileSync(f, 'utf8');
  const ids = [...y.matchAll(/^- id: (\S+)/gm)].map(m => m[1]);
  const orgs = [...y.matchAll(/^  org: (\S+)/gm)].map(m => m[1]);
  if (ids.join() !== 'manychords,sudobang,mindxm,viocode-dev,zeig,spectre,vio,smallwork,obsitui,viotv,viocode') errs.push(`project ids/order: ${ids}`);
  const n = o => orgs.filter(x => x === o).length;
  if (n('elicon') !== 4 || n('hatchworks') !== 2 || n('open-source') !== 5) errs.push(`org counts: ${orgs}`);
  for (const name of ['projects.yml', 'orgs.yml', 'writing.yml', 'now.yml']) {
    const p = join(ROOT, '_data', name);
    if (!existsSync(p)) { errs.push(`missing _data/${name}`); continue; }
    if (readFileSync(p, 'utf8').includes('long-tail.ai')) errs.push(`${name} mentions long-tail.ai`);
  }
  return errs;
});

// Pages whose layout is replaced in a later task (emptied as tasks land).
const CHROME_PENDING = new Set([]);

group('chrome', (site, { read, htmlFiles }) => {
  const errs = [];
  for (const f of htmlFiles(site)) {
    const rel = f.slice(site.length + 1);
    if (CHROME_PENDING.has(rel)) continue;
    const h = readFileSync(f, 'utf8');
    if (/http-equiv="refresh"/i.test(h)) continue; // redirect stubs
    const bad = [];
    if (!h.includes('class="bar')) bad.push('no .bar');
    if (!h.includes('family=Geist')) bad.push('no Geist font');
    for (const s of ['Space+Grotesk', 'family=Inter', 'JetBrains+Mono', 'theme-toggle', 'data-theme', 'explore-section', 'style.css'])
      if (h.includes(s)) bad.push(`has ${s}`);
    if (!h.includes('G-8XQYR3H72D')) bad.push('no Google tag');
    if (bad.length) errs.push(`${rel}: ${bad.join(', ')}`);
  }
  const now = read(site, '/now/');
  if (!/<a [^>]*class="cur"[^>]*>\s*<span class="k">05<\/span>/.test(now)) errs.push('/now/: nav 05 not marked cur');
  return errs;
});

group('home', (site, { read, ROOT }) => {
  const errs = [];
  const h = read(site, '/');
  const h1 = (h.match(/<h1[\s\S]*?<\/h1>/) || [''])[0];
  if (!h1.includes('George') || !h1.includes('Violaris')) errs.push('h1 lacks name');
  if (!h.includes('Shipping applied AI products, developer tools, and notes from production.')) errs.push('hero line missing');
  if (count(h, /data-project="/g) !== 11) errs.push(`project cards: ${count(h, /data-project="/g)}`);
  const orgs = [...h.matchAll(/data-org="([^"]+)"/g)].map(m => m[1]);
  if (orgs.join() !== 'hatchworks,elicon,open-source') errs.push(`org columns: ${orgs}`);
  if (!h.includes('https://spectre.ai')) errs.push('no spectre.ai link');
  if (h.includes('long-tail.ai')) errs.push('links long-tail.ai');
  if (count(h, /data-insight=/g) !== 3) errs.push(`insights: ${count(h, /data-insight=/g)}`);
  if (count(h, /data-newsletter=/g) !== 3) errs.push(`newsletter: ${count(h, /data-newsletter=/g)}`);
  for (const bad of ['glance', 'twitter-tweet', 'featured-card--has-img', 'hero-canvas'])
    if (h.includes(bad)) errs.push(`still has ${bad}`);
  const hasActivity = existsSync(join(ROOT, '_data', 'activity.json'));
  if (hasActivity !== h.includes('id="activity-daily"')) errs.push(`activity-daily present=${!hasActivity}, expected ${hasActivity}`);
  if (!hasActivity && /NaN|undefined/.test(h)) errs.push('NaN/undefined rendered without activity data');
  return errs;
});

group('now', (site, { read }) => {
  const errs = [];
  const h = read(site, '/now/');
  if (!h.includes('cat now.md')) errs.push('no "cat now.md"');
  if (!/last write\s*<b>2026-12-14<\/b>/.test(h)) errs.push('no "last write 2026-12-14" stamp');
  if (count(h, /data-org="/g) !== 3) errs.push(`org groups: ${count(h, /data-org="/g)}`);
  if (count(h, /data-project="/g) !== 11) errs.push(`project rows: ${count(h, /data-project="/g)}`);
  for (const r of ['vio', 'smallwork', 'obsitui'])
    if (!h.includes(`https://github.com/elicondigital/${r}`)) errs.push(`no elicondigital/${r} link`);
  if (h.includes('hatchworksvc/')) errs.push('still links hatchworksvc/');
  for (const t of ['The Gentleman Bastard Sequence', 'The Law', 'open slot'])
    if (!h.includes(t)) errs.push(`missing "${t}"`);
  if (count(h, /data-thread=/g) !== 3) errs.push(`threads: ${count(h, /data-thread=/g)}`);
  const first = (h.match(/data-thread="1"[\s\S]*?<\/div>/) || [''])[0];
  if (!first.includes('knowing <em>what</em> to remember')) errs.push('thread 1 wording');
  if (!h.includes('mailto:george@violaris.org')) errs.push('no mailto contact');
  if (h.includes('March 2026')) errs.push('stale "March 2026"');
  return errs;
});

group('index', (site, { read }) => {
  const errs = [];
  const pr = read(site, '/projects/');
  const orgs = [...pr.matchAll(/data-org="([^"]+)"/g)].map(m => m[1]);
  if (orgs.join() !== 'hatchworks,elicon,open-source') errs.push(`/projects org groups: ${orgs}`);
  for (const u of ['https://manychords.com', 'https://sudobang.com', 'https://mindxm.com', 'https://viocode.dev', 'https://viocode.elicon.io', 'https://spectre.ai', 'https://zeig.ai'])
    if (!pr.includes(u)) errs.push(`/projects missing ${u}`);
  for (const t of ['Hybrid storage — Postgres for structured metadata', 'Multi-model pipeline — TypeScript API layer',
                   'Unified AI gateway across OpenAI, Anthropic, and Grok', 'JSON-native component model', 'Vim modal editing — not a plugin'])
    if (!pr.includes(t)) errs.push(`/projects lost write-up text: ${t}`);
  if (count(pr, /class="wu-org"/g) !== 3) errs.push(`/projects write-up org headings: ${count(pr, /class="wu-org"/g)}`);
  if (pr.includes('featured-card')) errs.push('/projects still has featured-card');
  const b = read(site, '/blog/');
  if (count(b, /data-insight="/g) !== 3) errs.push(`/blog featured: ${count(b, /data-insight="/g)}`);
  if (b.includes('featured-card')) errs.push('/blog still has featured-card');
  if (count(read(site, '/lab/'), /class="lab-entry"/g) < 7) errs.push('/lab entries missing');
  return errs;
});

group('reading', (site, { read }) => {
  const errs = [];
  const h = read(site, '/lab/agent-memory/');
  if (!h.includes('class="article-content prose"')) errs.push('no .prose article');
  if (!h.includes('cat lab/agent-memory.md')) errs.push('no "cat lab/agent-memory.md" crumb');
  if (!/class="article-meta"[\s\S]{0,400}Feb 24, 2026[\s\S]{0,200}min read/.test(h)) errs.push('meta line lacks date/min read');
  if (!h.includes("theme: 'dark'")) errs.push('mermaid not dark');
  if (/light/.test((h.match(/mermaid\.initialize[\s\S]*?\}\);/) || [''])[0])) errs.push('mermaid has a light branch');
  if (h.includes('data-theme')) errs.push('data-theme present');
  if (count(h, /<h1/g) !== 1) errs.push(`h1 count ${count(h, /<h1/g)}`);
  if (/<h2[^>]*>Designing a Memory Layer for AI Agents<\/h2>/.test(h)) errs.push('duplicate title h2');
  if (!h.includes('id="toc-rail"')) errs.push('no toc rail');
  return errs;
});

// Purely semantic hooks, prefixes built by string concatenation in JS (l+level, ask-msg--+role), and Rouge/hljs tokens.
const CLASS_ALLOW = /^(hljs|language-|mermaid|highlight|highlighter-rouge|rouge|layout-|l$|ask-msg--$|nb$|n$|k$|s$|o$|p$|c$|m$|token)/;
group('css-coverage', (site, { ROOT }) => {
  const errs = [];
  const used = new Map();
  const add = (c, where) => { if (c && !CLASS_ALLOW.test(c) && !used.has(c)) used.set(c, where); };
  for (const f of htmlFiles(site)) {
    const h = readFileSync(f, 'utf8').replace(/<pre[\s\S]*?<\/pre>/g, '');
    for (const m of h.matchAll(/class="([^"]*)"/g)) m[1].split(/\s+/).forEach(c => add(c, f.slice(site.length + 1)));
  }
  const jsDir = join(ROOT, 'assets', 'js');
  const jsFiles = [];
  (function walk(d) { for (const n of readdirSync(d)) { const p = join(d, n); statSync(p).isDirectory() ? walk(p) : n.endsWith('.js') && jsFiles.push(p); } })(jsDir);
  for (const f of jsFiles) {
    const js = readFileSync(f, 'utf8');
    for (const m of js.matchAll(/classList\.(?:add|remove|toggle|contains)\('([\w-]+)'/g)) add(m[1], f);
    for (const m of js.matchAll(/className\s*=\s*'([\w\s-]+)'/g)) m[1].split(/\s+/).forEach(c => add(c, f));
    for (const m of js.matchAll(/class=\\?"([\w\s-]+)\\?"/g)) m[1].split(/\s+/).forEach(c => add(c, f));
  }
  const css = readFileSync(join(ROOT, 'assets', 'css', 'console.css'), 'utf8');
  const defined = new Set([...css.matchAll(/\.([a-zA-Z][\w-]*)/g)].map(m => m[1]));
  for (const [c, where] of used) if (!defined.has(c)) errs.push(`.${c} (${where})`);
  if (existsSync(join(ROOT, 'assets', 'css', 'style.css'))) errs.push('assets/css/style.css still exists');
  for (const f of htmlFiles(site)) if (readFileSync(f, 'utf8').includes('style.css')) errs.push(`${f} references style.css`);
  return errs;
});

function privateSubjects(ROOT) {
  const cfg = JSON.parse(readFileSync(join(ROOT, 'scripts', 'activity.config.json'), 'utf8'));
  const root = cfg.root.replace(/^~/, homedir());
  const subs = [];
  for (const n of cfg.named.filter(n => !n.public)) {
    try {
      const out = execFileSync('git', ['-C', join(root, n.dir), 'log', '--all', '-20', '--format=%s'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
      subs.push(...out.split('\n').filter(x => x.length > 12));
    } catch {}
  }
  return subs;
}

// Anything hidden until JS runs must only be hidden when JS is actually on (html.js).
group('no-js', (site, { ROOT }) => {
  const errs = [];
  const css = readFileSync(join(ROOT, 'assets', 'css', 'console.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].trim(), body = m[2];
    const hides = /display:\s*none/.test(body) || /opacity:\s*0\s*[;}]?/.test(body) && !/opacity:\s*0\.\d/.test(body);
    if (!hides) continue;
    for (const part of sel.split(',').map(x => x.trim())) {
      if (/\.bar-nav$/.test(part) && /display:\s*none/.test(body) && !part.startsWith('.js ')) errs.push(`"${part}" hides the nav without .js`);
      if (/^\[data-reveal\]$/.test(part) && /opacity:\s*0/.test(body)) errs.push(`"${part}" hides content without .js`);
    }
  }
  for (const f of htmlFiles(site)) {
    const h = readFileSync(f, 'utf8');
    const i = h.indexOf("classList.add('js')"), j = h.indexOf('console.css');
    if (i < 0 || j < 0 || i > j) errs.push(`${f.slice(site.length + 1)}: no early html.js marker before the stylesheet`);
  }
  return errs;
});

// The activity data is refreshed by hand (scripts/activity.mjs), not by the Pages build.
group('honest-copy', (site) => {
  const errs = [];
  for (const f of htmlFiles(site)) if (/rebuilt on each deploy/i.test(readFileSync(f, 'utf8'))) errs.push(`${f.slice(site.length + 1)}: claims data is rebuilt on each deploy`);
  return errs;
});

// blog.violaris.org was a paid Medium custom domain and no longer resolves.
group('links', (site) => {
  const errs = [];
  for (const f of htmlFiles(site)) if (/blog\.violaris\.org/.test(readFileSync(f, 'utf8'))) errs.push(`${f.slice(site.length + 1)}: links the dead blog.violaris.org domain`);
  return errs;
});

// Names that must never be published, worked out at run time so this file names nothing:
// repos under config.root that are not in config.named, and machine hostnames from author emails.
function secretNames(ROOT) {
  const cfg = JSON.parse(readFileSync(join(ROOT, 'scripts', 'activity.config.json'), 'utf8'));
  const root = cfg.root.replace(/^~/, homedir());
  const named = new Set(cfg.named.map(n => n.dir));
  const publicNames = new Set(cfg.public_names || []);
  const repos = [], hosts = new Set();
  for (const d of existsSync(root) ? readdirSync(root) : []) {
    if (!existsSync(join(root, d, '.git'))) continue;
    if (!named.has(d) && !publicNames.has(d)) repos.push(d);
    try {
      const out = execFileSync('git', ['-C', join(root, d), 'log', '--all', `--author=${cfg.author}`, '--format=%ae'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
      for (const e of out.split('\n')) {
        const host = e.split('@')[1];
        if (host && /\.(local|ts\.net|lan|internal)$/.test(host)) hosts.add(host);
      }
    } catch {}
  }
  return { repos, hosts: [...hosts] };
}
const wordRe = w => new RegExp(`(^|[^\\w-])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\w-])`, 'i');

group('privacy', (site, { ROOT }) => {
  const errs = [];
  const subjects = privateSubjects(ROOT);
  const { repos, hosts } = secretNames(ROOT);
  if (!subjects.length) errs.push('could not read private repo subjects (check config paths)');
  const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const res = [...repos, ...hosts].map(n => [n, wordRe(n)]);
  for (const f of htmlFiles(site)) {
    const h = readFileSync(f, 'utf8');
    const rel = f.slice(site.length + 1);
    for (const [n, re] of res) if (re.test(h)) errs.push(`${rel}: names unlisted repo/host ${n}`);
    for (const sub of subjects)
      if (h.includes(sub) || h.includes(esc(sub))) errs.push(`${rel}: private commit subject "${sub}"`);
  }
  return errs;
});

// The source repo is public too: tracked files must not name unlisted repos, hosts or private subjects.
group('source-privacy', (site, { ROOT }) => {
  const errs = [];
  const { repos, hosts } = secretNames(ROOT);
  const subjects = privateSubjects(ROOT);
  const files = execFileSync('git', ['-C', ROOT, 'ls-files'], { encoding: 'utf8' }).split('\n')
    .filter(f => f && !/\.(jpg|png|pdf|ico|gif|webp)$/i.test(f));
  const res = [...repos, ...hosts].map(n => [n, wordRe(n)]);
  for (const f of files) {
    let t; try { t = readFileSync(join(ROOT, f), 'utf8'); } catch { continue; }
    for (const [n, re] of res) if (re.test(t)) errs.push(`${f}: names ${n}`);
    for (const sub of subjects) if (t.includes(sub)) errs.push(`${f}: private commit subject "${sub}"`);
  }
  return errs;
});

// ---- run ----
let failed = 0;
for (const [name, fn] of Object.entries(groups)) {
  if (only && !only.includes(name)) continue;
  let errs;
  try { errs = fn(siteDir, { read, htmlFiles, count, ROOT }); } catch (e) { errs = [e.message]; }
  if (errs.length) { failed++; console.log(`FAIL ${name}`); errs.forEach(e => console.log(`  - ${e}`)); }
  else console.log(`PASS ${name}`);
}
process.exit(failed ? 1 : 0);
