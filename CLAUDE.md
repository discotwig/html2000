# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

This repository currently contains only planning documents — `ARCHITECTURE.md` and `IMPLEMENTATION_PLAN.md`. No code, `package.json`, or source tree exists yet. There are no build, lint, or test commands to run because nothing has been implemented. When implementation begins, follow `IMPLEMENTATION_PLAN.md` phase by phase (Phase 0 → Project Setup through Phase 7 → Tests) and update this file with real commands as they come into existence.

`ARCHITECTURE.md` is the authoritative product/design spec. `IMPLEMENTATION_PLAN.md` translates it into a concrete build plan, including the recommended stack (Node.js, Express or equivalent, server-rendered HTML, SQLite, one AI provider adapter behind an env-configured interface, zero CSS, zero client JS for v1) and a suggested file layout (`src/server.js`, `db.js`, `pages.js`, `render.js`, `ai.js`, `sanitize.js`, `slug.js`, `errors.js`). Before making architectural decisions not covered below, read the full `ARCHITECTURE.md`.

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
