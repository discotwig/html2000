# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — start the server with auto-restart (`node --watch`); serves on `PORT` (default 3000)
- `npm start` — start the server
- `npm test` — run all tests (`node --test`, zero-dependency built-in runner)
- `node --test test/slug.test.js` — run a single test file
- Env (via `.env`, see `.env.example`): `AI_API_KEY` (Anthropic key), `AI_MODEL` (default `claude-opus-4-8`), `DB_PATH` (default `data/html2000.sqlite`), `PORT`

## Code layout

Node.js + Express 5 (ESM), SQLite via built-in `node:sqlite` (prints an experimental warning on Node 22 — harmless). `src/server.js` (entry: env + db + listen) → `src/app.js` (`createApp(db, {generatePage})` — routes; the generator is injectable so route tests run offline) → `src/pages.js` (repository), `src/render.js` (all HTML templates + `escapeHtml`), `src/ai.js` (Claude adapter: structured JSON output, local re-validation), `src/sanitize.js` (allow-list sanitizer, applied before storage), `src/slug.js`, `src/db.js` (schema). Tests in `test/*.test.js` use in-memory SQLite and fake generators — they must never call the real API.

The project follows `.agents/skills/feature-develop/SKILL.md`: document → failing tests → implement → run → commit.

`ARCHITECTURE.md` is the authoritative product/design spec; `IMPLEMENTATION_PLAN.md` is the phased build plan (Phases 0–6 complete; Phase 7 = remaining test/verification work). Before making architectural decisions not covered below, read the full `ARCHITECTURE.md`.

## What html2000 is

A brutally minimal, AI-powered web app where every user request creates a new plain-HTML page, and navigation happens through links — not a chatbot, a recursive website generator. Each request is a durable document with a URL, not a message appended to a conversation log.

The core loop: read a page → submit a request via form → AI generates a **child** page → the parent gains a link to it → follow the link → repeat. The result is a tree-shaped generated site, not a chat thread.

## Non-negotiable architectural rules

These constraints define the product; violating them breaks the concept, not just the style:

- **Zero CSS, zero client JS in v1.** No stylesheets, `<style>`, inline `style=`, or styling class names. No SPA behavior, fetch-based forms, or client-side state. Everything is server-rendered HTML with normal GET/POST/redirect flows.
- **Tree-first hierarchy.** Every generated page has exactly one canonical parent. Pages can only spawn children beneath themselves. No sibling links, no cross-links, no "everything reachable from everywhere."
- **Links go to existing places; forms create new places.** `<a href>` only ever points at pages that already exist. Creating a page is always a `<form method="post">`, never a GET link with a prompt in the query string.
- **The app owns the document shell; the AI only owns the fragment.** The server generates `<!doctype>`, `<html>`, `<head>`, `<body>`, navigation, the `<h1>`, the origin-prompt display, all forms, and child listings. The AI generates only: page title, an HTML fragment for `<main>` (starting at `<h2>`), an optional summary, and optional suggested-child prompts — returned as structured JSON, never a full document.
- **AI-generated HTML is untrusted and must be sanitized before storage.** Allow-list only: `h2 h3 h4 p ul ol li dl dt dd table thead tbody tr th td blockquote pre code details summary strong em a`. Strip `script style link meta iframe object embed form input button textarea select option html head body`, inline event handlers, `javascript:`/`data:` URLs, and any internal app links from AI output.
- **Suggested child pages render as forms with a hidden prompt field, never as `<a>` links** — they aren't real pages until created.
- **Pages are immutable once created.** No in-place editing or regeneration. Later revisions become a sibling page under the same parent, not a replacement or a nested child. No deletion in v1.
- **No sibling navigation, no global nav/search/sitemap/dashboard in v1.** A generated page shows: Up link, title, origin prompt, generated content, create-child form, suggested-child forms, existing child links, and a quiet link back to the surface. That's the whole ritual — don't add to it without checking `ARCHITECTURE.md`.
- **Child-page AI generation context = current page (title/summary/html) + ancestor titles and summaries**, not full conversation history. Summaries are stored at page-creation time specifically to support this.
- **URLs are nested, human-readable, and stable once assigned** (e.g. `/trip-to-iceland/packing-list/winter-hiking/`), backed by opaque internal IDs. Slugs never change when titles change; collisions resolve with a numeric suffix (`packing-list-2`).
- **Single-user, local/private, no auth/accounts/sharing/export in v1.** Don't add a `user_id` or permissions model.

## Product vocabulary

Use: Surface, Entrance, Below, Up, Deeper, Page, Created from, Pages below this one, Return to the surface.
Avoid: Dashboard, Chat, Thread, Conversation, Workspace, Assistant response, History feed — these words pull the product back toward a generic AI-chat shape it's explicitly trying to avoid.

## Explicit non-goals for v1

Do not build these unless the plan changes: user accounts/auth, public sharing, static export, deletion/archive, page editing, revision UI, app-level search (browser-native Find only), full sitemap, sibling navigation, internal cross-links between generated pages, AI-generated raw/arbitrary forms, structured local-data forms, external tool/action execution, any CSS, client-side JavaScript, dashboards, command palettes, analytics.

If a change would make html2000 feel like a chatbot or a dashboard, reconsider it against `ARCHITECTURE.md`'s North Star before implementing.
