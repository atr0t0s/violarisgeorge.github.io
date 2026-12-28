---
layout: default
title: Projects
wide: true
lede: "What I'm building — products at Hatchworks VC and Elicon, and personal open source."
---

<div class="sec-h"><span><b>ps aux</b> · projects</span><span>{{ site.data.projects | size }} processes · {{ site.data.orgs | size }} orgs</span></div>
<section class="orgs">
  {%- for o in site.data.orgs %}
  {%- assign ps = site.data.projects | where: "org", o.id %}
  <div class="org" data-org="{{ o.id }}">
    <div class="org-h"><a class="path{% if o.url %} org-link{% endif %}" href="{% if o.url %}{{ o.url }}{% else %}#{{ o.id }}{% endif %}"><span>~/</span>{{ o.id }}</a><span class="c">{{ ps | size }} {{ o.noun }}</span></div>
    {%- for p in ps %}
    {% include console/project-card.html p=p variant="card" %}
    {%- endfor %}
  </div>
  {%- endfor %}
</section>

<div class="page-body" markdown="1">

<section class="wu" markdown="1">
<h2 class="wu-org" id="hatchworks"><a class="org-link" href="https://hatchworksvc.com"><span>~/</span>hatchworks</a> <small>Hatchworks VC</small></h2>

<div id="spectre" class="project-card" markdown="1">

### Spectre.ai

A memory layer that gives AI agents persistent recall across sessions. Spectre ships with plugins for Claude Code and OpenCode today, with more on the way.

**The problem:** AI agents forget everything between sessions. Vector databases alone don't work because semantic similarity doesn't understand importance or recency.

**The approach:** Hybrid storage — Postgres for structured metadata and scopes, vector search for semantic recall, with three explicit memory types: user-specific, session-specific, and shared pools.

</div>

<div id="zeig" class="project-card" markdown="1">

### Zeig.ai

Financial analysis through conversation using multiple LLMs and vision AI.

**The problem:** Financial analysis tools are either too simple (chatbots that can't do real math) or too complex (Bloomberg terminals with a learning cliff).

**The approach:** Multi-model pipeline — TypeScript API layer for real-time WebSockets and type safety, Python backend for LLM orchestration and the ML toolkit, connected via gRPC. Vision AI for chart analysis.

</div>

</section>

<section class="wu" markdown="1">
<h2 class="wu-org" id="elicon"><a class="org-link" href="https://elicon.io"><span>~/</span>elicon</a> <small>Elicon</small></h2>

{% for p in site.data.projects %}{% if p.org == 'elicon' %}
<div id="{{ p.id }}" class="project-card" markdown="1">

### [{{ p.name }}]({{ p.url }})

{{ p.blurb }}

[Website]({{ p.url }})

</div>
{% endif %}{% endfor %}

</section>

<section class="wu" markdown="1">
<h2 class="wu-org" id="open-source"><span>~/</span>open-source <small>Open Source</small></h2>

<div class="project-card" markdown="1">

### [Smallwork](https://smallwork.elicon.io)

A small footprint full-stack AI framework for PHP. Build AI-powered web applications with a unified multi-provider gateway, server-rendered templates, vector search, and enterprise features — without the overhead of a large framework.

I kept running into the same problem on PHP projects: bolt on an HTTP client for OpenAI, write a normalizer, add another wrapper for Anthropic, then realize embeddings need a vector database, and suddenly half the codebase is glue. Smallwork puts the AI gateway, embeddings, semantic search, and RAG into the framework layer so application code stays focused on the application.

**What it does:**

- Unified AI gateway across OpenAI, Anthropic, and Grok — switch providers per request with one parameter
- AI middleware pipeline — content moderation, intent classification, and auto-summarization that slot into the request lifecycle
- Vector search with Qdrant and pgvector backends, plus a full RAG pipeline
- Server-rendered Blade-like templates with HTMX helpers for interactive UIs without JavaScript
- JWT, API keys, RBAC, query builder, migrations, CLI scaffolding

PHP 8.2+. MIT licensed.

[Lab article](/lab/smallwork-php-ai-framework) &#183; [Website](https://smallwork.elicon.io) &#183; [GitHub](https://github.com/elicondigital/smallwork)

</div>

<div class="project-card" markdown="1">

### [Vio](https://github.com/elicondigital/vio)

An AI-agent-first frontend framework. Components are pure JSON data structures. State is immutable. Every mutation is observable.

I got tired of watching LLMs generate broken JSX, violate hook ordering rules, and struggle with implicit context. So I built a framework where the entire component model is plain objects, renders are deterministic pure functions, and every operation is available through an imperative API that an agent can call directly.

**What it does:**

- JSON-native component model — no JSX, no templates, no custom DSL
- Virtual DOM with diff/patch for minimal DOM mutations
- Two-level state: component-local state and a global store with pure reducer actions
- Full programmatic control surface — setState, dispatch, getComponentTree, batch operations
- Observable event bus that logs every mutation with full before/after state snapshots

~1200 lines of TypeScript. No external dependencies.

[Lab article](/lab/vio-ai-first-framework) &#183; [MCP tooling](/lab/vio-mcp-tooling) &#183; [Website](https://vio.elicon.io) &#183; [GitHub](https://github.com/elicondigital/vio)

</div>

<div class="project-card" markdown="1">

### [ObsiTUI](https://github.com/elicondigital/obsitui)

A terminal client for Obsidian with real vim modal editing.

I spend my day in the terminal and my knowledge base lived in Obsidian's Electron app. Every note lookup meant alt-tabbing, grabbing the mouse, switching contexts. So I built a terminal client that reads your existing .obsidian config and works where you already are.

**What it does:**

- Vim modal editing — not a plugin that approximates it, actual modal editing with normal/insert/visual modes
- AI-powered RAG search using raw fetch() calls to LLM APIs. Works with Anthropic, OpenAI, or fully local via Ollama
- Pure functional editor where every operation returns a new immutable state
- Reads your existing .obsidian config. No migration, no sync, no lock-in

301 tests. TypeScript.

[Lab article](/lab/obsitui-vim-editor) &#183; [GitHub](https://github.com/elicondigital/obsitui)

</div>

<div class="project-card" markdown="1">

### [VioTV](https://viotv.elicon.io)

An ad-free home screen for Android TV and Google TV, plus a phone remote to drive it.

**What it does:**

- **Launcher:** groups apps into rows (Streaming, TV, Music, Games), hides bloat apps without uninstalling them, and has Continue Watching from Plex. Universal search covers Netflix, Prime Video, Apple TV+ and Plex.
- **Remote:** finds TVs on your Wi-Fi, pairs once with a PIN, and then gives you a D-pad, a trackpad, media controls, phone-keyboard typing and voice search over Android TV Remote Protocol v2
- No ADB, no Accessibility Service

Kotlin and Jetpack Compose. MIT licensed.

[Website](https://viotv.elicon.io) &#183; [Launcher on GitHub](https://github.com/elicondigital/viotv-launcher) &#183; [Remote on GitHub](https://github.com/elicondigital/viotv-remote)

</div>

<div class="project-card" markdown="1">

### [Viocode](https://viocode.elicon.io)

Agentic Development Environment for orchestrating AI coding agents like Claude Code, Codex, and OpenCode across your repositories. Teams collaborate with specialized agents in multiplayer rooms and Kanban boards, backed by isolated git worktrees, review-first diffs, persistent memory, and a lightweight local CLI runner.

[Website](https://viocode.elicon.io) &#183; [GitHub](https://github.com/elicondigital/viocode)

</div>

</section>

</div>
