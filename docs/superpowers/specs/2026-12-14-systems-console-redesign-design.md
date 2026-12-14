# violaris.org: Systems Console redesign

Date: 2026-12-14 · Status: approved design, builder check done

## Intent

The site's content is fine, but the look is dated. George wants visitors to read him as a top-tier
engineer ("an agentic engineer from the year 2090"). This is a **visual redesign only**: copy stays
as written (apart from the project additions below), and the URLs and page set stay the same.

Approved mockups (kept for reference, not committed):
`.superpowers/brainstorm/47164-1797257729/content/console-v2.html` (homepage) and
`now-page.html` (/now).

## Goals

- Every page uses one "Systems Console" visual system: near-black, monospace-led, hairline grid
  panels, a single acid-green accent (`#b6f23a`) plus a cyan signal colour (`#5cf2ff`) for secondary status.
- The homepage and /now match the approved mockups.
- Projects are grouped by organisation everywhere they are listed:
  - **~/elicon**: Manychords (manychords.com), Sudobang (sudobang.com), both new
  - **~/hatchworks**: Zeig.ai, Spectre.ai
  - **~/open-source**: Vio, Smallwork, ObsiTUI (GitHub: `atr0t0s/<name>`)
- Activity panels show **real** data only.

## Non-goals

- No move to Vio or any other stack (that was option 2, rejected for now).
- No copy rewrite beyond: adding Manychords/Sudobang, regrouping projects, and the hero line
  "Building AI products at Hatchworks VC and Elicon".
- No live connection to agent sessions.

## Anti-goals (would be a failure even if it "works")

- **Faked activity.** No invented agents, tasks, token rates or event-stream entries. If a panel
  can't be fed real data, it is cut.
- Unreadable long-form pages. Lab, Insights and notes must read comfortably. Monospace is used for
  chrome and labels; body text in articles is Geist (sans) at a comfortable measure.
- Motion that gets in the way: every animation must respect `prefers-reduced-motion` and must never
  delay the content.

## Constraints

- Hosted on GitHub Pages, so Jekyll builds the site and only whitelisted plugins run (currently
  `jekyll-seo-tag`). There is no custom build step: data has to be committed as files under `_data/`.
- Existing JS to reuse rather than rebuild: `command-palette.js` (⌘K), `ask.js` (the /ask agent,
  backed by `worker/`), `theme.js`, `canvas.js`, `toc.js`, `comments.js`, `news.js`.
- The working tree has an uncommitted `style.css` change (lab/blog entry spacing) that isn't from
  this redesign. Commit or stash it before starting, and fold its intent into the new styles.
- Add `.superpowers/` to `.gitignore`.

## Approaches considered

1. **Redesign the Jekyll site in place** (chosen): new layouts/CSS over the existing content. Fastest
   path to a live new look.
2. Finish the Vio rebuild in `../violaris.org` and migrate. It would showcase the framework, but it
   means rebuilding ~15 pages. Deferred.

Visual directions shown: A Precision dark (Linear/Vercel), B Systems console, C Editorial.
**B chosen**, then pushed further in v2 (boot log, decoding name, dot field, ask bar, process-style
project list, ticker).

## Design

### Visual system
- Fonts: Geist (display and body), Geist Mono (UI, labels, data). Replaces Space Grotesk, Inter
  and JetBrains Mono.
- Tokens: `--bg #050505`, `--line #1a1a1a`, `--line2 #242424`, `--fg #e8e8e8`, `--dim #8a8a8a`,
  `--mute #4a4a4a`, `--acid #b6f23a`, `--sig #5cf2ff`.
- Layout: a centred 1320px "shell" with hairline side borders; content split into bordered panels.
  Section headers are small uppercase mono labels with a green index number (`01 working on`).
- Status dots: square, glowing. `live` = acid, `building`/`shipping` = cyan, `oss` = dim.
- Background: a fixed canvas dot grid that brightens green near the cursor, plus faint
  scanlines. Static (no animation loop) under reduced motion. It replaces the current hero canvas.
- **Theme (decided by George):** dark-only. Remove the light/dark toggle, `theme.js`, the inline
  theme bootstrap script and the light highlight.js theme.

### Global chrome (all layouts)
- Sticky 40px top bar: identity square + `violaris.org` · numbered nav `01 about 02 insights
  03 projects 04 lab 05 now 06 resume` (current page underlined in acid) · right side:
  last-commit age (from activity data), Nicosia clock, `⌘K` button that opens the existing command
  palette. Pages not in the nav (uses, resources, notes, newsletter, news, ask) stay reachable via
  ⌘K and the footer.
- Footer: thin bar with the path, key links, `EOF`.
- Mobile (builder's call): the nav collapses into a `≡ menu` panel; the clock and last-commit
  indicator hide; two-column layouts stack with the rail moved below the content.

### Homepage (`_layouts/landing.html`), as in console-v2 mockup
- Left: boot log (4 lines, ~0.6s total, generated from real facts: project count and so on, no
  invented figures), `~ whoami`, the name in Geist ~104px with a scramble-decode effect and a
  blinking cursor, then the role line.
- **Ask bar**: cycles through example questions and links to/opens the existing `/ask` agent.
  Hint row: "ask my agent anything about my work · / to focus · ⌘K jump anywhere".
- Right rail, real data only:
  - **Commit heatmap** (from `_data/activity.json`) with counters: commits (12mo), ship days, peak day.
  - **Activity panel** replaces the mockup's "agents" panel: one row per tracked repo with a
    status dot and its commits in the last 30 days. (The mockup's agent names and token rates
    were sample data and are dropped.)
  - **Event stream** replaces `tail -f`: latest commits from the data file, shown under the
    privacy rule below.
- `ps aux · projects`: three org columns (elicon / hatchworks / open-source), each project a card
  with name, status, one-line description, domain or repo, and a green left rail on hover.
- Below the projects, kept and restyled (decided by George):
  - **Featured Insights** as a console index list (mono date, Geist title, tag).
  - **Newsletter promos** as bordered panels with their existing images.
- Removed from the homepage (decided by George): the "at a glance" row (reading list, quotes,
  pinned tweet), Featured Work image cards (replaced by `ps aux`), the Explore links (covered by
  the nav and ⌘K), and the hero social icons (moved to the footer). Delete the JS, includes and
  CSS this leaves unused; keep promo images that are still referenced.
- Bottom ticker: latest Insights posts and newsletter issues, generated from site data.

### /now (`now.md`), as in now-page mockup
- Header: `~ cat now.md`, "Now" plus cursor, intro line; stamp block with "last write" taken from
  front matter `last_modified` (replaces the hard-coded "Last updated: March 2026").
- `01 working on`: the three org groups, rows of name · description · status. Open-source rows
  link to `github.com/atr0t0s/<repo>` (already fixed in `now.md`).
- `02 reading` as a queue (`reading` / `queued` / `open slot` → mailto).
- `03 thinking about` as threads t.1–t.3.
- Sticky right rail: 52-week heatmap + counters, git log (latest 5), contact links.
- Content: move the project/reading/thinking items into front matter or `_data/now.yml` so the
  layout can render them. The wording stays as it is now.

### Other pages
- `default.html` (about, projects, cv, uses, resources, notes, newsletter, news, ask, lab index,
  blog index): the console header pattern (`~ cat <page>.md`, big title, optional stamp) above a
  single content column in the shell. Lists (lab, blog, notes) render as bordered index rows
  (mono date/index on the left, title in Geist, tag on the right).
- `/projects`: same three org groups as the homepage, keeping the existing write-ups and
  per-project links (lab article · website · GitHub). Manychords and Sudobang get their one-line
  blurbs plus a website link only (my call: no invented product copy; George can extend later).
- `article.html` / `case-study.html` (Lab, Insights): a reading column ~68ch, Geist 17–18px
  body, mono metadata header (date, reading time, tags), TOC in a sticky left or right rail on wide
  screens. Code blocks get a single dark highlight theme matching the palette.

## Real activity data

- **Source:** local git history, because GitHub only credits ~290 of ~1,010 commits this year (most
  were made under unverified machine-local author emails).
- **Script:** `scripts/activity.sh` (or `.mjs`), run by George before deploying. It scans a
  configured list of repo paths and writes `_data/activity.json`:
  - `daily`: `{ "YYYY-MM-DD": count }` for the last 365 days (author matched by name/emails)
  - `totals`: commits, ship days, peak day
  - `last_commit`: ISO timestamp
  - `repos`: per tracked repo: display name, org, commits in the last 30 days
  - `recent`: the latest ~10 commits: date, repo display name, and message **only if the repo is
    public**; for private repos, show a count line instead, e.g. `sudobang · 6 commits`.
- **Which repos (my call):** the script scans every git repo directly under a root folder
  (default `~/Projects/gv`) for the heatmap totals. A config file `scripts/activity.config.json`
  lists the repos that may be **named** on the site: path → display name, org, `public` flag.
  Any repo not in that list counts towards the totals but is never named or quoted.
- **Author match (checked in the repos):** name `George Violaris`, any email. Seen this year:
  several machine-local and personal addresses (not listed here). This excludes collaborators and bots
  (Matt Coles, Cursor Agent, dependabot, github-actions).
- **Visibility (checked on GitHub):** public: `atr0t0s/vio`, `atr0t0s/smallwork`,
  `atr0t0s/obsitui`. Private: the Manychords, Sudobang and Elicon repos (Elicon shown org-level). Zeig.ai and Spectre.ai repos are not in
  `~/Projects/gv`, so they don't appear in the data unless their paths are added later.
- Private repos are shown by display name with counts only, e.g. `manychords · 7 commits`. The
  /now mockup showing elicon commit messages is superseded by this rule.
- Heatmap levels: 0, 1–4, 5–14, 15–39, 40+.
- **Follow-up for George (outside the code):** set `git config --global user.email` to an email
  verified on GitHub, so the GitHub profile catches up from now on.

## Project statuses (George to confirm)

Manychords `live` · Sudobang `building` · Zeig.ai `live` · Spectre.ai `shipping` · Vio, Smallwork,
ObsiTUI `oss`. Store them in `_data/projects.yml` (name, org, url, repo, status, blurb) as the single
source used by the homepage, /now and /projects.

## Links (checked 2026-12-14)

manychords.com, sudobang.com and zeig.ai resolve. spectre.ai currently redirects to long-tail.ai;
**link spectre.ai anyway** (George: the redirect goes away once the project is ready). Never link
long-tail.ai.

## /ask agent (my call)

Updating the agent itself is out of scope: its worker code lives outside this repo
(`violaris-ask.violarisgeorge.workers.dev`). The ask bar's sample questions are limited to topics
the agent already covers (Zeig.ai, Spectre.ai, Vio, ObsiTUI, Smallwork, career). Teaching it about
Elicon, Manychords and Sudobang is a follow-up.

## Left to the builder

- Exact spacing scale, type sizes below the hero, and responsive breakpoints.
- Whether the dot field and the scramble effect share code with the existing `canvas.js` /
  `animations.js` or replace them.
- How the ask bar hands off to the /ask agent (inline expansion vs. navigation).
- Removing CSS and JS that become dead.
- Verification: build locally with `bundle exec jekyll serve`; check every page at desktop and
  mobile widths, with reduced motion on, and with no console errors.
