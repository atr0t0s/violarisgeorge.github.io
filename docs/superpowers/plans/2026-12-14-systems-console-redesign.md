# Systems Console Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle every page of the Jekyll site at violaris.org into the approved "Systems Console" design, with projects grouped by org and activity panels fed by real local git data.

**Architecture:** A new stylesheet `assets/css/console.css` and new layouts/includes replace `style.css` and the current chrome. Content moves into `_data/*.yml` so the homepage, /now and /projects share one project list. A Node script run before deploy (`scripts/activity.mjs`) writes `_data/activity.json`. Client JS renders the heatmap and motion effects, and every page reads fully without JS.

**Tech Stack:** Jekyll (github-pages gem, built in Docker `ruby:3.3`), Liquid, plain CSS, vanilla JS (no bundler), Node 25 (`node --test`) for scripts and checks, headless Chrome for screenshots.

**Spec:** `docs/superpowers/specs/2026-12-14-systems-console-redesign-design.md`

## Global Constraints

- Tokens: `--bg #050505`, `--line #1a1a1a`, `--line2 #242424`, `--fg #e8e8e8`, `--dim #8a8a8a`, `--mute #4a4a4a`, `--acid #b6f23a`, `--sig #5cf2ff`.
- Fonts: Geist (display/body) and Geist Mono (UI/labels/data) only. No Space Grotesk, Inter or JetBrains Mono anywhere.
- Dark-only: no `data-theme`, no `theme.js`, no theme toggle, no light highlight.js theme.
- Shell max-width 1320px with hairline side borders; sticky 40px top bar.
- Nav, in order: `01 about` `/about`, `02 insights` `/blog`, `03 projects` `/projects`, `04 lab` `/lab`, `05 now` `/now`, `06 resume` `/cv`.
- Status colours: `live` → acid, `building`/`shipping` → sig, `oss` → dim.
- Never link `long-tail.ai`. The Spectre.ai URL is `https://spectre.ai`.
- Open-source GitHub links: `https://github.com/atr0t0s/{vio,smallwork,obsitui}`.
- Never show a private repo's commit messages, and never show the name of a repo that isn't in `scripts/activity.config.json`.
- Copy stays as written, except: Manychords/Sudobang added, projects regrouped, hero line becomes "Building AI products at Hatchworks VC and Elicon."
- No invented activity: no agent names, token rates or fabricated events.
- Every animation is off under `prefers-reduced-motion: reduce`. Content never waits on animation.
- Article body text: Geist 17–18px, measure ~68ch.
- Keep the Google tag (`G-8XQYR3H72D`) and `{% seo %}` in every layout head.

## Review Focus

1. **Phone width (390px):** no horizontal scroll on any page; the nav collapses into a menu, the rail stacks under the content, and the heatmap scales down. → screenshot check in Task 9 plus a `scrollWidth` assertion in `check-layout.mjs`.
2. **Fresh clone without running the activity script** (`_data/activity.json` missing): the site still builds, and rail panels that depend on it are omitted instead of rendering empty or `NaN`. → `check-site.mjs` "no-activity" build in Task 4.
3. **Private leakage:** no commit message from songbook/sudobang/elicon and no unlisted repo name (other private projects) appears anywhere in `_site`. → `activity.test.mjs` and `check-site.mjs` (Tasks 1 and 4).
4. **No JavaScript:** the name, role, project cards, /now content and article text are all in the HTML; the scramble effect only replaces text that is already there. → `check-site.mjs` asserts on raw HTML.
5. **Reduced motion:** the boot log is shown complete, the name appears without the scramble, the dot field is drawn once without a loop, and the ticker is static. → Task 9 screenshot with `--force-prefers-reduced-motion`, plus a code check in Task 4.

---

## File map

| File | Responsibility |
|---|---|
| `scripts/build.sh` | Build `_site` in Docker (`ruby:3.3`, gems volume `violaris-gems`). |
| `scripts/activity.mjs` | Scan repos → `_data/activity.json`. Exports `collect(config, now)` for tests. |
| `scripts/activity.config.json` | Root folder, author name, named repos. |
| `scripts/test/activity.test.mjs` | Tests for the activity script against fixture repos. |
| `scripts/check-site.mjs` | Assertions against a built `_site` (content, links, privacy, dead assets). |
| `scripts/check-layout.mjs` | Headless Chrome: horizontal overflow at 390px for listed pages; screenshots. |
| `_data/projects.yml` | The seven projects (single source). |
| `_data/writing.yml` | Featured insights + newsletter issues (homepage list, ticker, /blog featured). |
| `_data/now.yml` | /now reading + thinking items, plus `last_modified`. |
| `_data/activity.json` | Generated; committed. |
| `_includes/console/bar.html` | Top bar. |
| `_includes/console/footer.html` | Footer bar (path, social links, EOF). |
| `_includes/console/page-head.html` | `~ cat <slug>.md` + big title + optional stamp. |
| `_includes/console/project-card.html` | One project (card or row variant). |
| `_includes/console/activity-rail.html` | Heatmap + counters, repo activity, recent log (each guarded). |
| `_layouts/default.html` | Rewritten console chrome around `{{ content }}`. |
| `_layouts/landing.html` | Rewritten homepage. |
| `_layouts/now.html` | New /now layout. |
| `_layouts/article.html`, `_layouts/case-study.html` | Reading layout. |
| `assets/css/console.css` | The whole visual system (replaces `style.css`). |
| `assets/js/console/field.js` | Dot-field canvas. |
| `assets/js/console/heatmap.js` | `buildHeatmap(daily, end)` + DOM render; UMD export for tests. |
| `assets/js/console/hero.js` | Boot reveal, name decode, ask-bar cycle, counters. |
| `assets/js/console/chrome.js` | Nicosia clock, last-commit age, mobile menu, `/` to focus the ask bar. |

Deleted by the end: `assets/css/style.css`, `assets/js/{theme,glance,section-nav,explore-nav,canvas}.js`, `_includes/{explore,nav-actions}.html`, and any promo images left unreferenced.

---

### Task 0: Baseline and tooling

**Files:**
- Create: `scripts/build.sh`, `scripts/check-site.mjs`
- Modify: `_config.yml` (add `scripts`, `node_modules` to `exclude`)

- [ ] **Step 1:** Commit the pre-existing uncommitted `assets/css/style.css` change as-is: `git commit -am "style: lab/blog entry spacing (pre-redesign)"`. (Its intent, bordered and spaced list entries with `[hidden]` support, carries into the Task 6 index rows.)
- [ ] **Step 2:** Write `scripts/build.sh`: `docker run --rm -v "$PWD":/site -v violaris-gems:/usr/local/bundle -w /site ruby:3.3 sh -c "bundle install -j4 --quiet && bundle exec jekyll build -q ${DEST:+-d $DEST}"`. Default output is `_site/`.
- [ ] **Step 3:** Write `scripts/check-site.mjs`. Usage: `node scripts/check-site.mjs [siteDir=_site] [--only <group>]`. It registers named check groups (`fn(site) → string[] errors`), prints the failures and exits 1 on any. Helper `read(siteDir, urlPath) → string` maps `/now/` → `now/index.html`. First group, `baseline`: `index.html`, `now/index.html`, `projects/index.html` and `lab/index.html` exist.
- [ ] **Step 4:** Run `bash scripts/build.sh && node scripts/check-site.mjs`. Expected: PASS.
- [ ] **Step 5:** Commit: `chore: docker build script and site checks`.

### Task 1: Activity script

**Files:**
- Create: `scripts/activity.mjs`, `scripts/activity.config.json`, `scripts/test/activity.test.mjs`, `_data/activity.json`

**Interfaces:**
- Produces `_data/activity.json`:
  ```json
  { "generated_at": "ISO", "last_commit": "ISO",
    "totals": { "commits": 0, "ship_days": 0, "peak_day": 0 },
    "daily": { "YYYY-MM-DD": 0 },
    "repos": [ { "name": "manychords", "org": "elicon", "commits_30d": 0 } ],
    "recent": [ { "date": "YYYY-MM-DD", "repo": "vio", "text": "commit subject" },
                { "date": "YYYY-MM-DD", "repo": "sudobang", "text": "6 commits" } ] }
  ```
- `export function collect(config, now: Date): Activity`. The CLI wraps it: `node scripts/activity.mjs` writes `_data/activity.json`.
- Config shape: `{ "root": "~/Projects/gv", "author": "George Violaris", "named": [ { "dir": "songbook-app", "name": "manychords", "org": "elicon", "public": false } ] }`.

- [ ] **Step 1: Write the failing tests** in `scripts/test/activity.test.mjs`. In `before`, create a temp root with three repos via `git init` and `git commit --allow-empty` using `GIT_AUTHOR_DATE`/`GIT_COMMITTER_DATE` plus `-c user.name=… -c user.email=…`:
  - `pub` (named, public): 2 commits by George on 2026-12-10 ("feat: alpha", "fix: beta").
  - `priv` (named, private): 3 commits by George on 2026-12-09 ("secret one" …).
  - `hidden` (unlisted): 1 commit by George on 2026-12-08 ("hidden work"), and 1 by `Matt Coles` on 2026-12-08.

  Tests with `now = 2026-12-14T12:00:00Z`:
  - `totals counts every repo's commits by author only` → `commits === 6`, `ship_days === 3`, `peak_day === 3`.
  - `daily keys are YYYY-MM-DD within 365 days` → `daily["2026-12-10"] === 2`; a commit dated 2025-12-01 is excluded.
  - `public repo shows messages` → `recent` contains `{repo:"pub", text:"feat: alpha"}`.
  - `private repo shows only a count` → `recent` contains `{date:"2026-12-09", repo:"priv", text:"3 commits"}`, and no `recent[].text` includes "secret".
  - `unlisted repo never named` → `JSON.stringify(result)` contains neither "hidden" (the repo name or the message) nor "Matt".
  - `recent is newest-first and capped at 10`.
  - `repos lists only named repos with commits_30d`.
  - `last_commit is the newest commit across all repos, unlisted included`.
  - `missing root or non-git folder is skipped without throwing`.
- [ ] **Step 2:** Run `node --test scripts/test/`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement `collect`.** For each direct child of `root` that has `.git`: run `git -C <dir> log --all --author=<author> --since=<now-365d> --format=%H|%aI|%s` (dedupe by hash within a repo). Bucket by the author-date's local `YYYY-MM-DD`. A private named repo yields one `recent` entry per (date, repo): `"<n> commit"` / `"<n> commits"`. Expand `~` in `root`. Use `execFileSync` (no shell).
- [ ] **Step 4:** Run `node --test scripts/test/`. Expected: PASS.
- [ ] **Step 5:** Write the real `scripts/activity.config.json` with root `~/Projects/gv`, author `George Violaris`, and named:
  - `songbook-app` → manychords, elicon, private
  - `sudobang` → sudobang, elicon, private
  - `elicon` → elicon, elicon, private
  - `vio-framework` → vio, open-source, public
  - `smallwork` → smallwork, open-source, public
  - `obsitui` → obsitui, open-source, public

  Then run `node scripts/activity.mjs`. Expected: `totals.commits` ≈ 1,000, and `node scripts/check-site.mjs --only privacy` passes.
- [ ] **Step 6:** Commit: `feat: activity script and generated activity data`.

### Task 2: Content data files

**Files:**
- Create: `_data/projects.yml`, `_data/writing.yml`, `_data/now.yml`

**Interfaces:**
- `projects.yml`: a list of `{ id, name, org: elicon|hatchworks|open-source, status: live|building|shipping|oss, blurb, url?, repo?, lab?, now_blurb? }`. Order: manychords, sudobang, zeig, spectre, vio, smallwork, obsitui.
  - Statuses: manychords live, sudobang building, zeig live, spectre shipping, the other three oss.
  - URLs: `https://manychords.com`, `https://sudobang.com`, `https://zeig.ai`, `https://spectre.ai`, `https://vio.violaris.org`, `https://smallwork.violaris.org`. ObsiTUI has no url, repo only.
  - repo: `atr0t0s/<name>` for the three open-source projects. lab: the existing `/lab/...` article paths for vio, smallwork and obsitui.
  - `blurb`: the one-liners from the mockup.
  - `now_blurb`: the exact Zeig/Spectre/open-source sentences from the current `now.md`; Manychords/Sudobang reuse `blurb`.
  - Org display: `{ elicon: "~/elicon", hatchworks: "~/hatchworks", open-source: "~/open-source" }`. Define this once in `_data/orgs.yml` (`id`, `path`, `noun: running|maintained`).
- `writing.yml`:
  - `featured:` the three posts currently in `blog.md` → Featured (`title, url, blurb`), in the same order.
  - `newsletter:` the three promos currently in `landing.html` (`title, url, image`).
- `now.yml`: `last_modified: 2026-12-14`, `intro` (current wording), `reading:` (`title, author, note, state: reading|queued`), `thinking:` (`lead, rest`, splitting each current sentence where the mockup bolds the second half).

- [ ] **Step 1:** Write the three YAML files plus `_data/orgs.yml`, copying text verbatim from `now.md`, `blog.md` and `_layouts/landing.html`.
- [ ] **Step 2:** Add a `data` group to `check-site.mjs`. It parses `_data/projects.yml` with a minimal YAML-list reader, or with `ruby -ryaml` through Docker if that's simpler; the builder chooses. It asserts 7 projects, org counts 2/2/3, and no `long-tail.ai`.
- [ ] **Step 3:** Run `node scripts/check-site.mjs --only data`. Expected: PASS.
- [ ] **Step 4:** Commit: `feat: project, writing and now data files`.

### Task 3: Console foundation and chrome (all pages)

**Files:**
- Create: `assets/css/console.css` (tokens, reset, shell, bar, footer, page-head, panels, section headers, status dots, buttons/links, the existing command palette restyled), `_includes/console/{bar,footer,page-head}.html`, `assets/js/console/{field,chrome}.js`
- Modify: `_layouts/default.html` (rewrite), `assets/js/command-palette.js` (remove the "Toggle theme" action; add "Now", "Uses", "Resources", "Notes", "News", "Ask" page actions if they aren't in the lunr results), every content page's front matter (`slug` for page-head if `page.url` isn't enough)
- Delete: `_includes/nav-actions.html`, `_includes/explore.html`, `assets/js/theme.js`, `assets/js/explore-nav.js`

**Interfaces:**
- `bar.html` reads `page.url` to mark the current nav item with `class="cur"`. Right side: `<span data-last-commit="{{ site.data.activity.last_commit }}">` (omitted when activity is missing), `<span data-clock>`, and `<button class="kbd" onclick="openCommandPalette()">⌘K</button>`. Mobile: a `≡ menu` button toggles `.bar.open`.
- `page-head.html` params: `title`, `cmd` (default `cat {{slug}}.md`), `lede?`, `stamp?` (HTML).
- `chrome.js`:
  - `[data-clock]` shows `NIC HH:MM:SS` using `Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Nicosia',hour12:false,...})`.
  - `[data-last-commit]` shows `last commit {n}m|h|d ago`.
  - Handles the mobile menu toggle.
- `field.js`: draws to `<canvas id="field">`. Dot pitch 22px, cursor radius 220px, as in the mockup. Under reduced motion it draws one frame and stops.

- [ ] **Step 1:** Add a `chrome` group to `check-site.mjs`. For every HTML file in `_site` (excluding `assets/`), assert:
  - it contains `class="bar"`
  - it contains `Geist`
  - it has no `Space+Grotesk` / `Inter:` / `JetBrains` / `theme-toggle` / `data-theme` / `explore-section`
  - it has `G-8XQYR3H72D`
  - `/now/` has nav `05` with `cur`
- [ ] **Step 2:** Build and run `--only chrome`. Expected: FAIL.
- [ ] **Step 3:** Implement the files above. `default.html` head:
  - the Google tag and `{% seo %}`
  - Geist + Geist Mono from Google Fonts
  - `console.css?v=1` (not `style.css`)
  - the `github-dark` highlight.js theme, static

  Body: canvas, `.scan`, `.shell`, bar, `<main>{{ content }}</main>`, footer, search include, scripts. Keep lunr, command-palette, copy-code, highlight.js (dark only, delete the MutationObserver), `chrome.js` and `field.js`. Keep `animations.js` only if `[data-reveal]` is still used (cv.md uses it); restyle `.reveal` to a 6px fade-up that's disabled under reduced motion.
- [ ] **Step 4:** Build and run `--only chrome`. Expected: PASS. Screenshot `/about/` at 1400px (see Task 9's command) and look at it.
- [ ] **Step 5:** Commit: `feat: console chrome, stylesheet foundation, dark-only`.

### Task 4: Homepage

**Files:**
- Modify: `_layouts/landing.html` (rewrite), `assets/js/ask.js` (read `?q=`: prefill the input and submit once on load)
- Create: `_includes/console/{project-card,activity-rail}.html`, `assets/js/console/{heatmap,hero}.js`, `scripts/test/heatmap.test.mjs`
- Delete: `assets/js/{glance,section-nav,canvas}.js`, plus any promo images no longer referenced (check with grep first)

**Interfaces:**
- `heatmap.js` exports `buildHeatmap(daily: Record<string,number>, end: Date, weeks = 52) → { cells: {date, n, level}[], months: string[], totals: {commits, ship_days, peak_day} }`. Levels: 0 → 0, 1–4 → 1, 5–14 → 2, 15–39 → 3, ≥40 → 4. The grid starts on the Sunday `weeks` weeks before `end`'s week and is column-major by week. Export as `module.exports` when present, else `window.Heatmap`. DOM: `Heatmap.render(el, daily)` with `end = new Date()`.
- `activity-rail.html` param `variant: home|now`.
  - home: heatmap + counters, a repo-activity panel (rows from `activity.repos`: dot, name, `N commits · 30d`), and an event stream (latest 8 `activity.recent`).
  - now: heatmap + counters, git log (latest 5), contact panel.
  - Each panel sits inside `{% if site.data.activity %}`. Daily data is embedded as `<script type="application/json" id="activity-daily">{{ site.data.activity.daily | jsonify }}</script>`. Counters render server-side from `totals`; `hero.js` animates them from 0 to the shown value.
- `project-card.html` params: `p` (a project), `variant: card|row|full`.
- Ask bar: `<form action="/ask/" method="get"><input name="q" …></form>`. `hero.js` cycles placeholder questions while the input is empty and unfocused. Questions stay within the agent's existing topics: "what is spectre.ai actually solving?", "how does vio differ from react?", "why build an AI framework in PHP?", "what has george built with RL?". `/` focuses the input.

- [ ] **Step 1: Write the failing tests** in `scripts/test/heatmap.test.mjs`:
  - `levels follow thresholds`: n = 0, 1, 4, 5, 14, 15, 39, 40 → levels 0, 1, 1, 2, 2, 3, 3, 4.
  - `grid is 52 full weeks plus the current partial week, starting on a Sunday`.
  - `totals ignore dates outside the window`.
  - `empty or undefined daily gives all-zero cells and zero totals` (no throw).
- [ ] **Step 2:** Run `node --test scripts/test/`. Expected: FAIL.
- [ ] **Step 3:** Implement `heatmap.js`. Run the tests. Expected: PASS.
- [ ] **Step 4:** Add a `home` group to `check-site.mjs` on `index.html`. Assert:
  - raw HTML contains `<h1` with `George` and `Violaris`
  - it contains "Building AI products at Hatchworks VC and Elicon"
  - it has 7 `data-project=` cards, under 3 `data-org=` columns in the order elicon, hatchworks, open-source
  - it contains `https://spectre.ai` and no `long-tail.ai`
  - it has 3 featured-insight links and 3 newsletter links
  - no `glance`, `twitter-tweet` or `featured-card--has-img`
  - an `id="activity-daily"` script is present

  Add a `privacy` group over all of `_site`: no unlisted repo name (computed at run time from the root folder), and none of the elicon/sudobang/songbook commit subjects. Compute those live from git logs of the private named repos: take their last 20 subjects and assert none appear.
- [ ] **Step 5:** Build and run `--only home,privacy`. Expected: FAIL.
- [ ] **Step 6:** Implement `landing.html` per the spec's Homepage section and the `console-v2.html` mockup, top to bottom:
  1. Hero: boot log, `~ whoami`, h1 + cursor, role, ask bar.
  2. Rail.
  3. `ps aux · projects` (3 org columns).
  4. Featured Insights index list.
  5. Newsletter panels.
  6. Ticker built from `writing.featured` + `writing.newsletter`.

  Boot log lines in Liquid, from real facts:
  - `[ ok ] mounting /projects …… {{ site.data.projects | size }} found`
  - `[ ok ] orgs: elicon · hatchworks · open-source`
  - `[ ok ] indexed {{ totals.commits }} commits` (only if activity exists)
  - `[ ok ] ready`

  `hero.js`: reveal the boot lines (140ms stagger), decode the h1 text in place (18 frames, 32ms), animate counters, cycle the ask placeholder, all skipped under reduced motion. CSS: the ticker animation sits inside `@media (prefers-reduced-motion: no-preference)`.
- [ ] **Step 7:** Build and run `--only home,privacy,chrome`. Expected: PASS. Then move `_data/activity.json` aside, build to `DEST=/tmp/_site_noact`, run `node scripts/check-site.mjs /tmp/_site_noact --only home`, restore the file. Expected: PASS except the `activity-daily` assertion. Make that assertion conditional on `_data/activity.json` existing, so the no-activity build passes the group fully.
- [ ] **Step 8:** Screenshot `/` at 1400px and compare against `console-v2.html`.
- [ ] **Step 9:** Commit: `feat: console homepage with real activity rail`.

### Task 5: /now

**Files:**
- Create: `_layouts/now.html`
- Modify: `now.md` (front matter `layout: now`, `slug: now`; body emptied, because the content comes from `_data/now.yml` + `_data/projects.yml`)

- [ ] **Step 1:** Add a `now` group to `check-site.mjs` on `now/index.html`. Assert:
  - it contains `cat now.md` and `last write` followed by `2026-12-14`
  - it has 3 `data-org=` groups and 7 project rows
  - it contains `github.com/atr0t0s/vio`, `…/smallwork` and `…/obsitui`, and no `hatchworksvc/`
  - it contains "The Gentleman Bastard Sequence", "The Law" and "open slot"
  - it has 3 thinking items, the first containing "knowing what to remember"
  - there's a `mailto:` contact link
- [ ] **Step 2:** Build and run `--only now`. Expected: FAIL.
- [ ] **Step 3:** Implement `now.html` per the `now-page.html` mockup: page-head with the stamp `last write {{ site.data.now.last_modified }}`, sections `01 working on` / `02 reading` / `03 thinking about`, and the sticky rail (`activity-rail` variant `now`). Contact links: github atr0t0s, `george@violaris.org`, newsletter `/newsletter`.
- [ ] **Step 4:** Build and run `--only now,privacy,chrome`. Expected: PASS. Screenshot `/now/` and compare against the mockup.
- [ ] **Step 5:** Commit: `feat: console /now page`.

### Task 6: Index pages (projects, insights, lab, notes)

**Files:**
- Modify: `projects.md`, `blog.md`, `lab.md`, `notes.md` (markup only, copy untouched), `console.css` (`.index-row`, `.org-block`, project `full` variant)

- [ ] **Step 1:** Add an `index` group to `check-site.mjs`.
  - `/projects/`: 3 `data-org=` groups in order; sections for Manychords and Sudobang with links `https://manychords.com` / `https://sudobang.com`; existing Spectre/Zeig/Smallwork/Vio/ObsiTUI write-up text still present (spot-check one sentence from each); no `featured-card`.
  - `/blog/`: 3 featured items from `writing.yml`.
  - `/lab/` and `/notes/`: list items render as `.index-row`.
- [ ] **Step 2:** Build and run `--only index`. Expected: FAIL.
- [ ] **Step 3:** Implement.
  - `/projects` renders its top section from `projects.yml` grouped by `orgs.yml` and keeps the existing long write-ups (`### Spectre.ai` and so on) below, under org headings. Manychords/Sudobang get blurb + website only.
  - Index rows: mono date/index column, Geist title, tag on the right, 1px dashed separators. Carry over Task 0's `[hidden]` rule (pagination.js and notes.js toggle `hidden`).
- [ ] **Step 4:** Build and run `--only index,chrome`. Expected: PASS. Screenshot `/projects/` and `/lab/`.
- [ ] **Step 5:** Commit: `feat: console index pages, projects grouped by org`.

### Task 7: Reading layouts (Lab articles, case studies)

**Files:**
- Modify: `_layouts/article.html`, `_layouts/case-study.html`, `console.css` (prose, code, tables, blockquote, TOC, comments)

- [ ] **Step 1:** Add a `reading` group to `check-site.mjs` on `lab/agent-memory/index.html`. Assert:
  - it contains `class="prose"`
  - there's a mono meta line with the date and `min read`
  - mermaid is initialised with `theme: 'dark'` and no `light` branch
  - no `data-theme`
- [ ] **Step 2:** Build and run `--only reading`. Expected: FAIL.
- [ ] **Step 3:** Implement.
  - The article uses the page-head (`cmd: cat lab/<slug>.md`, the title), then a `.prose` column at 68ch with Geist 17.5px/1.7. The TOC goes in a sticky right rail at ≥1100px and sits inline above the article below that.
  - Code blocks use `#0a0a0a`, 1px `--line` border and Geist Mono 13px.
  - Mermaid themeVariables: primary `#b6f23a` text on `#0a0a0a`, lines `#4a4a4a`.
  - Case study: page-head + pitch + links styled as bracketed mono links `[github] [lab article]`.
- [ ] **Step 4:** Build and run `--only reading,chrome`. Expected: PASS. Screenshot one Lab article at 1400px and 390px.
- [ ] **Step 5:** Commit: `feat: console reading layouts`.

### Task 8: Remaining pages and stylesheet cut-over

**Files:**
- Modify: `console.css` (ask chat, resources filters, news list, cv timeline, uses, newsletter, comments widget), pages as needed (markup only)
- Delete: `assets/css/style.css`
- Create: a `css-coverage` group in `check-site.mjs`

- [ ] **Step 1:** Write the `css-coverage` group:
  - Collect every class used in `_site/**/*.html` and every class string literal in `assets/js/*.js` (`classList.add('x')`, `className = 'x y'`, `class="x"` inside template strings).
  - Collect every class selector in `console.css`.
  - Fail on any used class with no selector, apart from an allowlist for purely semantic hooks (`hljs*`, `language-*`, `mermaid`). Also fail if `style.css` is referenced anywhere.
- [ ] **Step 2:** Build and run `--only css-coverage`. Expected: FAIL with a list of uncovered classes.
- [ ] **Step 3:** Style each uncovered component in the console language until the check passes. Specifics:
  - `/ask`: messages as a terminal transcript (`›` prompt, agent replies on `--panel`).
  - `/cv`: timeline entries as index rows.
  - Comments: mono header, panel body.
  - Then delete `style.css`.
- [ ] **Step 4:** Build and run all groups (`node scripts/check-site.mjs`). Expected: PASS.
- [ ] **Step 5:** Commit: `feat: console styling for remaining pages; remove style.css`.

### Task 9: Responsive, reduced motion, final verification

**Files:**
- Create: `scripts/check-layout.mjs`
- Modify: `console.css` (fixes found)

- [ ] **Step 1:** Write `scripts/check-layout.mjs`.
  - Serve `_site` with a tiny Node static server.
  - For each of `/`, `/now/`, `/projects/`, `/lab/`, `/lab/agent-memory/`, `/cv/`, `/ask/`, `/about/`, launch headless Chrome (`/Applications/Google Chrome.app/Contents/MacOS/Google Chrome --headless=new`) with `--window-size=390,1200`, using `--dump-dom` on a page that appends `data-overflow="<scrollWidth - innerWidth>"` to `<html>` after load. Do this by adding `?layoutcheck` support to `chrome.js`: when present, write the attribute.
  - Fail if overflow > 0.
  - Also save screenshots at 1400 and 390, with and without `--force-prefers-reduced-motion`, to the path given in `$SHOTS`.
- [ ] **Step 2:** Run it. Fix every overflow (mobile menu, rail stacking under content at <1000px, org columns stacking, heatmap cell size via `grid-auto-columns: 1fr`, long URLs with `overflow-wrap: anywhere`). Expected: PASS.
- [ ] **Step 3:** Look at every screenshot.
  - Reduced-motion shots: boot log complete, name readable, no ticker motion.
  - Mobile shots: nothing clipped.
- [ ] **Step 4:** Run the full verification: `node --test scripts/test/ && bash scripts/build.sh && node scripts/check-site.mjs && node scripts/check-layout.mjs`. Expected: all PASS.
- [ ] **Step 5:** Commit: `feat: responsive and reduced-motion polish, layout checks`.
