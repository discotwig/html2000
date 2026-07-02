# html2000 Implementation Plan

This plan turns `ARCHITECTURE.md` into a concrete path for building the first personal proof of concept.

The goal is not to build a platform, SaaS app, CMS, search engine, or shareable website builder.

The goal is to build the smallest working version of html2000:

> A private, single-user app where requests create plain HTML pages, pages link downward into child pages, and the user navigates by following links.

---

## v1 Product Target

The first POC should support this complete loop:

```txt
Open home page
→ type a request
→ AI generates a root page
→ home page shows a link to that root page
→ click the page
→ type another request on that page
→ AI generates a child page
→ parent page shows a link to the child
→ click deeper
→ repeat
```

If this loop feels good, the POC succeeds.

---

## Recommended Technical Shape

Use a simple server-rendered web app.

Recommended default stack:

```txt
Runtime: Node.js
Server: Express or equivalent minimal HTTP framework
Rendering: server-generated HTML strings/templates
Database: SQLite
AI API: one provider adapter, configured by environment variable
CSS: none
Client JS: none for v1
```

The exact framework matters less than these constraints:

- render HTML on the server;
- store pages locally;
- use normal HTTP forms;
- avoid SPA behavior;
- avoid build complexity;
- avoid CSS entirely;
- keep routes close to the final URL model.

---

## Core Data Model

Create a `pages` table.

Minimum schema:

```sql
create table pages (
  id text primary key,
  parent_id text references pages(id),
  root_id text references pages(id),
  title text not null,
  slug text not null,
  path text not null unique,
  prompt text not null,
  summary text not null,
  html text not null,
  suggested_children_json text not null default '[]',
  created_at text not null,
  updated_at text not null
);
```

Recommended indexes:

```sql
create index pages_parent_id_idx on pages(parent_id);
create index pages_root_id_idx on pages(root_id);
create index pages_created_at_idx on pages(created_at);
```

Notes:

- No `user_id` in v1.
- No deletion fields in v1.
- No public/private field in v1.
- No CSS fields.
- No search index.
- `path` is the canonical app route path, e.g. `/trip-to-iceland/packing-list/`.
- `summary` is required because descendant generation uses ancestor summaries.

---

## Route Plan

### `GET /`

Render the zero-CSS home page.

Responsibilities:

- show `<h1>html2000</h1>`;
- show short instruction text;
- show form to create a root page;
- list root entrances, newest first;
- show conventions section.

No search. No dashboard. No CSS. No account UI.

---

### `POST /new`

Create a root page from the home page.

Input:

```txt
prompt
```

Flow:

```txt
validate prompt
→ build generation context with no parent
→ call AI
→ validate AI response
→ sanitize generated HTML
→ create unique slug
→ create page record
→ set root_id to the new page id
→ redirect to the new page path
```

Result:

```txt
/slug/
```

---

### `GET /*pagePath`

Render a generated page by path.

Responsibilities:

- find page by canonical `path`;
- fetch parent if present;
- fetch children where `parent_id = page.id`, newest or creation-order depending on desired feel;
- render app-owned document shell;
- insert sanitized generated HTML into `<main>`;
- render create-child form;
- render suggested child forms, if present;
- render existing children;
- render quiet return-to-surface link.

Do not render siblings.

Do not render global nav.

Do not render search.

---

### `POST /*pagePath/new`

Create a child page below an existing page.

Input:

```txt
prompt
```

Flow:

```txt
find parent page by path
→ validate prompt
→ collect ancestor chain
→ build AI generation context from:
   - user request
   - current page title
   - current page summary
   - current page content, possibly truncated
   - ancestor titles
   - ancestor summaries
→ call AI
→ validate AI response
→ sanitize generated HTML
→ create unique child slug under parent path
→ create page record with parent_id and root_id
→ redirect to child path
```

Result:

```txt
/parent-path/child-slug/
```

---

## Rendering Plan

Use app-owned templates/functions for all complete HTML documents.

The AI should never generate:

- doctype;
- `<html>`;
- `<head>`;
- `<body>`;
- app forms;
- page navigation;
- child listings.

### Home Template

The home template should contain only semantic HTML:

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>html2000</title>
</head>
<body>
  ...
</body>
</html>
```

No stylesheet. No inline styles. No script.

### Generated Page Template

The generated page template should follow the architecture ritual:

```txt
Up link
Title
Created from prompt
Generated main content
Create child page form
Suggested deeper page forms
Pages below this one
Return to surface
```

Rules:

- App-owned `<h1>` is the page title.
- AI-generated content starts at `<h2>` or lower.
- Generated HTML goes inside `<main>`.
- Children are real `<a>` links.
- Suggested pages are forms, not links.

---

## AI Generation Plan

Create one AI adapter with a simple internal interface:

```ts
async function generatePage(input: GeneratePageInput): Promise<GeneratedPage>
```

Conceptual types:

```ts
type GeneratePageInput = {
  prompt: string;
  currentPage?: {
    title: string;
    summary: string;
    html: string;
  };
  ancestors: Array<{
    title: string;
    summary: string;
  }>;
};

type GeneratedPage = {
  title: string;
  summary: string;
  html: string;
  suggestedChildren: Array<{
    label: string;
    prompt: string;
  }>;
};
```

The AI should be instructed to return structured JSON:

```json
{
  "title": "...",
  "summary": "...",
  "html": "<h2>...</h2>",
  "suggested_children": [
    {
      "label": "Create ...",
      "prompt": "..."
    }
  ]
}
```

### Prompt Requirements

The system prompt should emphasize:

- this is not chat;
- create a standalone HTML document fragment;
- return only JSON;
- no Markdown;
- no CSS;
- no scripts;
- no complete HTML document;
- use semantic HTML;
- start generated content at `<h2>`;
- do not include internal app links;
- suggested child pages are prompts, not links;
- avoid generic assistant phrasing like “Sure” or “Here is.”

---

## HTML Sanitization Plan

Treat AI output as untrusted.

Sanitize the generated `html` field before storage or before rendering. Prefer before storage so the database only contains safe HTML.

Allowed tags for the initial document path:

```txt
h2, h3, h4,
p,
ul, ol, li,
dl, dt, dd,
table, thead, tbody, tr, th, td,
blockquote,
pre, code,
details, summary,
strong, em,
a
```

Allowed attributes:

```txt
a[href]
th[scope]
td[colspan]
th[colspan]
td[rowspan]
th[rowspan]
```

URL rules:

- allow `https://` external links;
- optionally allow `http://` during POC, but prefer `https://`;
- disallow `javascript:`;
- disallow `data:`;
- disallow event handlers like `onclick`;
- disallow internal generated app links in v1.

Disallowed in generated document HTML:

```txt
script,
style,
link,
meta,
iframe,
object,
embed,
form,
input,
button,
textarea,
select,
option,
html,
head,
body
```

---

## Slug and Path Plan

Generated URLs should be human-readable and nested.

Example:

```txt
/trip-to-iceland/
/trip-to-iceland/packing-list/
/trip-to-iceland/packing-list/winter-hiking/
```

Slug generation:

```txt
AI title
→ lowercase
→ remove punctuation
→ replace spaces with hyphens
→ collapse repeated hyphens
→ trim hyphens
→ fallback to page id prefix if empty
```

Collision handling:

```txt
packing-list
packing-list-2
packing-list-3
```

Path generation:

```txt
root:  /{slug}/
child: {parent.path}{slug}/
```

Paths should remain stable once created.

---

## Creation Flow Details

### Root Page Creation

```txt
POST /new
prompt = user input
parent = null
ancestors = []
currentPage = undefined
```

After AI response:

```txt
id = generated id
root_id = id
parent_id = null
path = /slug/
```

### Child Page Creation

```txt
POST /some/path/new
prompt = user input
parent = page at /some/path/
ancestors = chain from root to parent parent
currentPage = parent
```

After AI response:

```txt
id = generated id
root_id = parent.root_id
parent_id = parent.id
path = parent.path + slug + /
```

---

## Suggested Children Plan

AI may return suggested child prompts.

Store them as JSON on the page:

```json
[
  {
    "label": "Create printable checklist",
    "prompt": "Create a printable checklist version of this page."
  }
]
```

Render each suggestion as an app-owned POST form:

```html
<form method="post" action="./new">
  <p>
    <input type="hidden" name="prompt" value="Create a printable checklist version of this page.">
    <button>Create printable checklist</button>
  </p>
</form>
```

Do not render suggested children as `<a>` links because they are not pages yet.

---

## No-CSS Enforcement

For v1:

- do not create CSS files;
- do not include `<link rel="stylesheet">`;
- do not use `<style>`;
- do not use `style="..."`;
- strip generated `<style>` and style attributes;
- do not add class names for styling.

Semantic attributes are acceptable when meaningful, but do not build styling hooks prematurely.

---

## No-JS Policy for v1

No client-side JavaScript is needed for the core POC.

Avoid:

- SPA routing;
- client-side generation;
- fetch-based form submissions;
- dynamic link insertion;
- command palettes;
- modals;
- client-side state.

Use normal browser behavior:

```txt
GET page
POST form
302 redirect
GET generated page
```

---

## Error Handling Plan

Even the POC needs plain HTML error pages.

### Missing Page

Return `404` with plain HTML:

```html
<h1>Page not found</h1>
<p><a href="/">Return to the surface</a></p>
```

### Empty Prompt

Return the originating page with a plain message, or reject with `400`.

Preferred POC behavior:

```html
<p><strong>Request is required.</strong></p>
```

### AI Failure

Return a plain error page or parent page with a message:

```html
<h1>Page could not be created</h1>
<p>The model did not return a usable page.</p>
<p><a href="../">Up</a></p>
```

Do not create partial broken pages unless the AI response passes validation and sanitization.

---

## Security Checklist

For POC:

- keep app local/private;
- read AI API key from environment variable;
- never hardcode secrets;
- sanitize generated HTML;
- validate structured AI JSON;
- escape all app-owned text output;
- reject empty prompts;
- limit prompt length;
- limit generated HTML length;
- disallow scripts and event handlers;
- disallow generated raw forms;
- disallow generated internal app links;
- avoid logging full prompts if they may contain private data.

---

## Accessibility Checklist

Every rendered document should satisfy:

- `<!doctype html>`;
- `<html lang="en">`;
- `<meta charset="utf-8">`;
- exactly one app-owned `<h1>`;
- AI content begins at `<h2>`;
- form controls have labels;
- buttons have meaningful text;
- links have meaningful text;
- tables include headings where appropriate;
- document order is logical.

---

## Implementation Phases

## Phase 0 — Project Setup

Purpose: establish the minimal app skeleton.

Tasks:

- choose final runtime/framework;
- create package/project files;
- add local development command;
- add environment variable loading for AI provider config;
- add `.gitignore` for local database and environment files;
- create basic server that renders `GET /` as plain HTML.

Acceptance criteria:

- running the dev command serves the home page;
- the home page has no CSS and no JS;
- no database or AI required yet.

---

## Phase 1 — Database and Page Repository

Purpose: persist page artifacts.

Tasks:

- add SQLite setup;
- create `pages` table;
- implement page repository functions:
  - create page;
  - find page by path;
  - list root pages;
  - list children;
  - get ancestor chain;
- add timestamp/id helpers.

Acceptance criteria:

- app can create and read test page records;
- root pages can be listed on home;
- child pages can be listed by parent.

---

## Phase 2 — HTML Rendering

Purpose: render the actual product shape without AI yet.

Tasks:

- implement `renderHomePage(roots)`;
- implement `renderGeneratedPage(page, parent, children)`;
- implement plain error pages;
- escape app-owned text;
- render child links;
- render create-child forms;
- render suggested child forms from stored JSON.

Acceptance criteria:

- home matches the architecture shape;
- generated pages match the architecture ritual;
- no sibling links are shown;
- no CSS or JS is emitted.

---

## Phase 3 — Routing and Manual Page Creation Stub

Purpose: prove the navigation loop before connecting AI.

Tasks:

- implement `POST /new`;
- implement `POST /*pagePath/new`;
- temporarily generate stub page content from the prompt;
- generate slugs and nested paths;
- redirect after creation;
- ensure parent pages show new child links.

Acceptance criteria:

- user can create a root page from `/`;
- user can create a child page from any generated page;
- navigation works by links only;
- generated hierarchy is visible through parent/child links.

This phase proves the app concept before any model integration.

---

## Phase 4 — AI Adapter

Purpose: replace stub generation with real AI page generation.

Tasks:

- create AI adapter interface;
- add provider implementation;
- create system prompt based on architecture;
- request structured JSON output;
- parse and validate AI response;
- enforce required fields:
  - title;
  - summary;
  - html;
  - suggested children array;
- add length limits and fallback errors.

Acceptance criteria:

- root page creation uses AI;
- child page creation uses AI;
- AI receives current page and ancestor summaries for child pages;
- bad AI responses do not create pages.

---

## Phase 5 — Sanitization

Purpose: make AI-generated HTML safe enough for local POC usage.

Tasks:

- add HTML sanitizer;
- configure allowed tags and attributes;
- strip scripts, styles, forms, event handlers, and disallowed URLs;
- reject or clean internal app links in AI output;
- store sanitized HTML.

Acceptance criteria:

- generated `<script>` is removed;
- generated `<style>` is removed;
- generated form elements are removed;
- generated `javascript:` links are removed;
- sanitized content still renders as semantic HTML.

---

## Phase 6 — Polish the POC Loop

Purpose: make the weird minimal experience feel intentional.

Tasks:

- refine home page copy;
- refine generated page copy;
- tune suggested child rendering;
- tune slug behavior;
- tune AI prompt for less chatbot-like output;
- add simple loading/failure behavior appropriate to normal form POSTs;
- review output manually for no CSS/no JS violations.

Acceptance criteria:

- the app feels like recursively generated HTML pages, not chat;
- forms create pages;
- links only go to existing pages;
- generated pages feel like destinations;
- root and child pages remain readable with browser defaults.

---

## Phase 7 — Tests and Verification

Purpose: protect the architectural rules.

Suggested tests:

- slug generation;
- path generation;
- root page creation;
- child page creation;
- ancestor chain retrieval;
- renderer does not include CSS or JS;
- renderer does not show sibling links;
- sanitizer removes disallowed tags;
- AI response validation rejects malformed output.

Manual verification checklist:

```txt
[ ] Home has no CSS
[ ] Generated pages have no CSS
[ ] No client-side JS
[ ] Home creates root pages
[ ] Root pages create child pages
[ ] Child pages create deeper pages
[ ] Parent pages show child links
[ ] Child pages show Up link
[ ] Sibling links are not shown
[ ] Suggested child pages are forms, not links
[ ] Empty prompt is rejected
[ ] Bad AI output does not create a page
```

---

## Explicit Non-Goals for v1

Do not build these during the first POC:

- user accounts;
- authentication;
- public sharing;
- static export;
- deletion;
- archive;
- page editing;
- revision UI;
- app-level search;
- full sitemap;
- sibling navigation;
- internal cross-links;
- generated raw forms;
- generated structured data forms;
- external tool calls;
- CSS;
- custom CSS;
- client-side JavaScript;
- dashboards;
- command palettes;
- analytics.

If tempted to add one, return to `ARCHITECTURE.md` first.

---

## First Build Milestone

The first meaningful milestone is not AI quality.

It is this:

> Can I create a page, click into it, create another page below it, and feel like I am descending into a strange plain HTML site?

Build toward that before optimizing anything else.

---

## Suggested File Layout

If using Node/Express, one possible minimal structure:

```txt
html2000/
  ARCHITECTURE.md
  IMPLEMENTATION_PLAN.md
  README.md
  package.json
  .env.example
  .gitignore
  data/
    html2000.sqlite        # ignored
  src/
    server.js
    db.js
    pages.js
    render.js
    ai.js
    sanitize.js
    slug.js
    errors.js
```

Keep the code boring.

The product is weird enough.
