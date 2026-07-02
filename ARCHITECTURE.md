# html2000 Architecture

## Beacon

**html2000 is a brutally minimal, AI-powered web application where every user request creates a plain HTML page, and navigation happens through links.**

It is not a chatbot. It is a recursive website generator.

The AI does not reply in a conversation. It publishes a page. That page has a place, a parent, a URL, and the ability to grow deeper.

The interface is the web, stripped to its bones.

---

## Core Philosophy

html2000 rejects polished, template-driven, enterprise web design in favor of the oldest durable interaction model on the web: documents connected by links.

The experience should feel like descending into a small generated website, not chatting with an assistant or browsing a dashboard.

A user should feel:

- each page is a destination;
- each request creates a committed artifact;
- each artifact can open further inward;
- the history of interaction becomes site structure;
- the app has no unnecessary chrome;
- the page itself is the interface.

The product should feel austere, intentional, local, and deep.

---

## Foundational Rules

These rules define the app:

1. **Every page is plain HTML.**
   - The home page has zero CSS.
   - Generated pages should rely on semantic HTML and browser defaults.

2. **Every request creates a page.**
   - AI output is not appended to a chat log.
   - A request creates a durable document with a URL.

3. **Every generated page has one canonical parent.**
   - The site is tree-first.
   - For the v1 POC, generated pages do not cross-reference other internal pages.

4. **Pages create pages below themselves.**
   - A page can only spawn children beneath it.
   - This creates depth and prevents the app from becoming flat.

5. **Links go to existing places. Forms create new places.**
   - `<a>` is for pages that already exist.
   - `<form method="post">` is for generating new pages.
   - Fake links that create state should be avoided.

6. **The home page is the surface, not a dashboard.**
   - It should show top-level entrances.
   - It should not become a global control center or full sitemap.

7. **Navigation is local.**
   - Pages should know their parent and children.
   - Global navigation should be minimal or absent.

8. **Generated content lives inside an app-owned document frame.**
   - The application controls the wrapper, navigation, forms, and child listings.
   - The AI generates the main document body, not the whole app shell.

---

## Interaction Model

The core loop is:

```txt
Read page
→ type a request into that page
→ AI generates a child page
→ current page gains a link to that child
→ click the link
→ arrive at the child page
→ repeat
```

This is intentionally not:

```txt
User message
→ AI message
→ user message
→ AI message
```

Instead, the structure becomes:

```txt
Surface
└── Trip to Iceland
    └── Packing List
        ├── Winter Hiking Version
        ├── Carry-On Version
        └── Printable Checklist
```

The user is not scrolling through a conversation. They are moving through a generated site.

---

## Page Model

A page is the central object in html2000.

Conceptually:

```txt
Page
- id
- title
- slug
- path
- parent_id
- root_id
- prompt
- generated_html_fragment
- summary
- children
- created_at
- updated_at
- status
```

Required properties:

- stable identity;
- stable URL;
- title;
- parent relationship, except for root-level entrance pages;
- original creation prompt;
- sanitized generated HTML body;
- ordered list of children.

Optional properties:

- short summary;
- keywords;
- sibling order;
- revision information;
- archived/deleted state;
- suggested child prompts.

---

## Hierarchy and Depth

html2000 should use a **tree-first hierarchy**.

Each page has exactly one canonical parent. This gives users a sense of descent and containment.

```txt
Home / Surface
├── Entrance A
│   ├── Child A1
│   │   └── Child A1a
│   └── Child A2
└── Entrance B
    └── Child B1
```

Cross-links may exist, but they should not define the primary structure.

Use this distinction:

```html
<h2>Pages below this one</h2>
<ul>
  <li><a href="packing-list/">Packing List</a></li>
</ul>

<h2>References</h2>
<ul>
  <li><a href="../budget/">Budget</a></li>
</ul>
```

### Design Goal

The user should not feel that everything is reachable from everywhere.

They should feel like they are somewhere specific.

---

## Navigation Model

Navigation should be local, sparse, and spatial.

A generated page should generally expose:

1. a link to its parent;
2. the current page title;
3. the current page content;
4. a form to create a deeper page;
5. links to existing child pages;
6. optionally, a quiet link back to the surface.

Generated pages should not show sibling links by default. To move sideways, the user goes up and then follows another child link.

Prefer:

```html
<p><a href="../">Up</a></p>
```

Over:

```html
<nav>
  <a href="/">Home</a>
  <a href="/all">All Pages</a>
  <a href="/recent">Recent</a>
  <a href="/search">Search</a>
</nav>
```

### Avoid by Default

- persistent global navigation;
- dashboards;
- sidebars;
- command palettes;
- full global page lists;
- omnipresent search;
- automatic related-page clusters on every page.

These features flatten the experience.

### Acceptable Escape Hatches

- parent link at the top;
- surface link at the bottom;
- browser-native Find within the current page;
- archive/index pages later, if needed.

---

## URL Model

URLs should reinforce depth.

Preferred:

```txt
/trip-to-iceland/packing-list/winter-hiking/
```

Avoid flat generated identifiers as the visible primary model:

```txt
/page/abc123
/page/def456
/page/ghi789
```

### Recommendation

Use human-readable nested slugs for URLs, backed by stable internal IDs.

Rules:

- URLs should be stable once created.
- Slugs should not change automatically when titles change.
- Slug collisions should be resolved predictably.
- Deep paths are acceptable; they are part of the concept.

---

## Home Page Structure

The home page is the surface.

It should be plain, organized, and zero-CSS. It should feel like a document, not a dashboard.

The home page should include:

1. app title;
2. short instruction paragraph;
3. form to create a top-level page;
4. list of top-level entrances;
5. optional conventions section;
6. optional conventions section.

For the v1 POC, the home page should not include app-level search, public sharing, export, user accounts, or CSS controls.

It should not list every page by default.

### Recommended Home Page Shape

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>html2000</title>
</head>
<body>
  <h1>html2000</h1>

  <p>
    Type a request. A plain HTML page will be created. Follow the link.
  </p>

  <form method="post" action="/new">
    <fieldset>
      <legend>Create a page at the surface</legend>

      <p>
        <label for="prompt">Request</label><br>
        <textarea id="prompt" name="prompt" rows="7" cols="72"></textarea>
      </p>

      <p>
        <button>Create page</button>
      </p>
    </fieldset>
  </form>

  <hr>

  <h2>Entrances</h2>

  <p>
    These pages begin at the surface. Each one leads inward.
  </p>

  <ol reversed>
    <li>
      <a href="/trip-to-iceland/">Trip to Iceland</a><br>
      <small>7 pages below. Created 2026-07-01.</small>
    </li>
  </ol>

  <hr>

  <h2>Conventions</h2>

  <dl>
    <dt>Surface</dt>
    <dd>This page.</dd>

    <dt>Entrance</dt>
    <dd>A top-level page created from the surface.</dd>

    <dt>Below</dt>
    <dd>Pages created from another page.</dd>

    <dt>Up</dt>
    <dd>The page that created the current page.</dd>
  </dl>
</body>
</html>
```

---

## Generated Page Structure

Generated pages should share a consistent document ritual.

Recommended order:

1. Up link;
2. page title;
3. origin prompt;
4. generated content;
5. create-child form;
6. suggested deeper pages, if any;
7. existing child pages;
8. quiet return-to-surface link.

Example:

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Iceland Packing List</title>
</head>
<body>
  <p><a href="../">Up</a></p>

  <h1>Iceland Packing List</h1>

  <p>
    <small>
      Created from:
      <q>Make me a packing list for a 9-day Iceland trip in March.</q>
    </small>
  </p>

  <hr>

  <main>
    <!-- AI-generated HTML fragment goes here. -->
  </main>

  <hr>

  <section>
    <h2>Create a page below this one</h2>

    <form method="post" action="./new">
      <p>
        <label for="prompt">Request</label><br>
        <textarea id="prompt" name="prompt" rows="6" cols="72"></textarea>
      </p>

      <p>
        <button>Create page</button>
      </p>
    </form>
  </section>

  <section>
    <h2>Pages below this one</h2>
    <p>No pages below this one yet.</p>
  </section>

  <hr>

  <p><small><a href="/">Return to the surface</a></small></p>
</body>
</html>
```

---

## AI Generation Model

The application should not ask the AI to generate an entire page shell.

The app owns:

- `<!doctype html>`;
- `<html>`;
- `<head>`;
- `<body>`;
- navigation;
- title placement;
- origin prompt display;
- forms;
- child page listings;
- surface links;
- sanitization.

The AI generates:

- page title;
- main HTML fragment;
- optional summary;
- optional suggested child prompts.

Suggested response shape:

```json
{
  "title": "Iceland Packing List",
  "summary": "A packing list for a March trip to Iceland.",
  "html": "<h2>Overview</h2><p>...</p>",
  "suggested_children": [
    {
      "label": "Create printable checklist",
      "prompt": "Create a printable checklist version of this packing list."
    }
  ]
}
```

The generated `html` field should be sanitized before rendering.

---

## Allowed Generated HTML

AI-generated HTML should be treated as untrusted input.

Allowed tags for the initial document-generation path should be conservative:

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

Disallow from ordinary AI-generated document content by default:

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

### Rationale

Generated document content should be document content, not arbitrary application UI.

The app should own ordinary navigation and page-creation forms. Longer-term, html2000 may allow AI-generated forms that save structured local data, but those forms should be treated as a separate capability with explicit schema validation and app-owned submission handling.

---

## Links and Creation

This distinction is central:

> Links go to places. Forms create places.

### Existing Page

```html
<a href="packing-list/">Packing List</a>
```

### Parent Page

```html
<a href="../">Up</a>
```

### External Link

```html
<a href="https://example.com">Example</a>
```

### New Page Request

```html
<form method="post" action="./new">
  <input type="hidden" name="prompt" value="Create a printable checklist.">
  <button>Create printable checklist</button>
</form>
```

Do not use GET links to create pages.

Avoid:

```html
<a href="./new?prompt=create-checklist">Create checklist</a>
```

---

## Suggested Child Pages

The AI may suggest deeper pages, but suggested pages are not real links until created.

Recommended rendering:

```html
<section>
  <h2>Suggested deeper pages</h2>

  <form method="post" action="./new">
    <p>
      <input type="hidden" name="prompt" value="Create a carry-on only version.">
      <button>Create carry-on version</button>
    </p>
  </form>
</section>
```

Once created, the resulting page appears under:

```html
<h2>Pages below this one</h2>
<ul>
  <li><a href="carry-on-version/">Carry-On Version</a></li>
</ul>
```

---

## Immutability and Revision

Pages should be mostly immutable.

Once generated, a page should not silently transform into a different page. This preserves the sense that each page is an artifact.

Allowed mutations:

- adding child links;
- archiving;
- metadata updates;
- explicit revision workflows.

Chosen revision model for later:

```txt
Parent Page
├── Original Page
└── Revised Page
```

Revision creates a sibling page rather than replacing the original or nesting beneath it.

This treats a revision as an alternative version of the same conceptual destination. Deletion of the old version may be added later, but deletion is not part of the v1 POC.

---

## Search, Indexes, and Recovery

The v1 POC has no app-level search.

Users rely on:

- page links;
- parent/child navigation;
- browser-native Find within the current page.

Not included in v1:

- `/search` route;
- search form;
- search index;
- full-archive query;
- generated-page search chrome.

This keeps the first version maximally austere and conceptually pure. Search can be reconsidered later if real use shows that recovery becomes painful.

---

## Storage Model

Two plausible approaches:

### Database-first

Store pages in a database and render dynamically.

Pros:

- easier authentication;
- easier metadata queries;
- easier search;
- easier revisions;
- easier permissions.

Cons:

- less philosophically pure;
- static export requires a build/export process.

### File-first

Actually write generated pages as files.

Pros:

- strongly aligned with the concept;
- export is natural;
- pages feel like real web documents.

Cons:

- harder auth;
- harder search;
- harder concurrency;
- metadata requires sidecars or indexes.

### Recommended v1

Use the simplest storage model that supports the personal POC cleanly.

The app is single-user first. No `user_id`, accounts, teams, or permissions are required in v1.

A database-backed page table is acceptable if it speeds implementation:

- database as source of truth;
- render pages dynamically from records;
- preserve stable slugs and parent/child relationships so static export remains possible later.

This keeps implementation tractable while preserving the product model.

---

## Static Export

Export is not part of the v1 POC.

The app should be designed so static export can become a future feature, but no export UI or sharing flow should be built initially.

Later, because the product creates plain HTML sites, users may be able to export:

- one page;
- one branch;
- one root entrance;
- the entire archive.

Example export:

```txt
trip-to-iceland/
  index.html
  packing-list/
    index.html
    winter-hiking/
      index.html
```

On export, interactive generation forms may be removed or replaced with static notes.

---

## Generated Forms and Local Data

Longer-term, html2000 may allow AI-generated forms that store structured local data.

This is intentionally more ambitious than the initial document-only generation path.

If added, generated forms should not be arbitrary raw HTML forms. They should be generated as schemas that the app renders and controls.

Possible model:

```json
{
  "type": "form",
  "title": "Pantry Inventory",
  "fields": [
    { "name": "item", "label": "Item", "type": "text", "required": true },
    { "name": "quantity", "label": "Quantity", "type": "text" },
    { "name": "expires_on", "label": "Expires on", "type": "date" }
  ],
  "storage": "local_structured_records"
}
```

Rules:

- the AI may propose the form schema;
- the app validates the schema;
- the app renders the actual `<form>`;
- submissions are stored locally;
- generated forms do not call external tools;
- generated forms do not execute scripts;
- tool/action execution remains out of scope unless explicitly designed later.

This turns html2000 from a document generator into a lightweight local workflow/data tool, so it should be introduced deliberately after the core page-generation loop works.

---

## Security and Safety

AI-generated HTML is untrusted.

The app must:

- sanitize generated HTML;
- disallow scripts and inline event handlers;
- restrict generated document HTML;
- validate any future generated form schemas;
- validate URLs;
- mark or restrict external links if needed;
- prevent prompt injection from becoming executable UI;
- avoid leaking private user prompts;
- keep POC pages local/private by default.

Plain HTML does not mean unsafe HTML.

---

## Accessibility

The zero-CSS constraint should make the app more semantic, not less usable.

Requirements:

- one app-owned `<h1>` per page;
- AI-generated content starts at `<h2>`;
- labels for all app-owned form fields;
- meaningful link text;
- valid table structure for tabular data;
- no empty headings or links;
- `lang` attribute on `<html>`;
- readable document order;
- keyboard-accessible forms and controls.

---

## Language and Product Vocabulary

Words shape the model.

Prefer:

- Surface;
- Entrance;
- Below;
- Up;
- Deeper;
- Page;
- Index;
- Archive;
- Created from;
- Pages below this one;
- Return to the surface.

Avoid:

- Dashboard;
- Chat;
- Thread;
- Conversation;
- Workspace;
- Project, unless user-created;
- Assistant response;
- History feed.

The vocabulary should reinforce place, depth, and documents.

---

## Recommended v1 Scope

For the first working version:

### Include

- zero-CSS home page;
- create top-level page form;
- generated page records;
- strict parent-child hierarchy;
- nested human-readable URLs;
- generated HTML fragments inside app-owned shell;
- create-child form on every generated page;
- child page list;
- AI-generated title, body, summary, and suggested child prompts;
- HTML sanitization;
- local navigation only.

### Exclude Initially

- global nav;
- full sitemap;
- user accounts;
- generated arbitrary raw forms;
- generated structured local-data forms;
- tool/action execution;
- page editing;
- collaborative sharing;
- CSS themes;
- custom CSS;
- static export;
- public sharing;
- deletion/archive flows;
- app-level search;
- complex graph linking;
- command palette;
- dashboard analytics.

---

## Settled POC Decisions

These decisions define the first personal proof of concept:

1. **Single-user first.**
   - No users, accounts, teams, auth, or ownership model in v1.

2. **Local/private by default.**
   - Generated app pages are private working artifacts.

3. **No public sharing in v1.**
   - No share links, publishing flow, public/private permissions, or export-based sharing.

4. **Generated pages are immutable in v1.**
   - Page content is not edited or regenerated in place.
   - Adding child links is allowed.

5. **Revision creates a sibling page later.**
   - A revised page is an alternative beside the original under the same parent.
   - Deleting the old page can be considered later.

6. **AI receives current page plus ancestor summaries.**
   - Generation context includes the current page, current summary, ancestor titles, and ancestor summaries.
   - Store summaries at page creation time.

7. **Sibling pages are not visible by default.**
   - Generated pages show parent and children, not siblings.

8. **No internal cross-references in v1.**
   - Generated pages do not link to other app pages except through app-owned parent/child navigation.

9. **No app-level search in v1.**
   - Use browser-native Find only.

10. **Design for static export later, but do not implement it in v1.**
    - Preserve stable slugs and clean hierarchy.

11. **No deletion in v1.**
    - Pages accumulate as artifacts.

12. **No CSS at all in v1.**
    - No stylesheet, inline styles, app CSS, generated CSS, or custom local CSS support.

13. **Generated forms may store structured local data later.**
    - Not arbitrary raw forms.
    - The AI may propose schemas; the app validates, renders, and stores submissions locally.
    - External tool calls remain out of scope unless deliberately designed later.

---

## North Star

A user does not talk to html2000.

A user asks for a thing, and html2000 creates a page.

The page has a place. The place can go deeper. The structure becomes the memory.

If a feature makes html2000 feel like a chatbot, dashboard, or generic AI workspace, question it.

If a feature makes html2000 feel more like a plain, strange, useful website growing inward through links, it probably belongs.
