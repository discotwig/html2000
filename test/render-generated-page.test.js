import { test } from "node:test";
import assert from "node:assert/strict";
import {
  renderGeneratedPage,
  renderNotFoundPage,
  renderCreationFailedPage,
  renderBadRequestPage,
} from "../src/render.js";

const parent = {
  title: "Trip to Iceland",
  path: "/trip-to-iceland/",
};

const page = {
  title: "Packing List",
  path: "/trip-to-iceland/packing-list/",
  prompt: "Make me a packing list for a 9-day Iceland trip in March.",
  html: "<h2>Overview</h2><p>Bring layers.</p>",
  suggestedChildren: [
    {
      label: "Create carry-on version",
      prompt: "Create a carry-on only version.",
    },
  ],
  createdAt: "2026-07-01T00:00:00.000Z",
};

const child = {
  title: "Winter Hiking",
  path: "/trip-to-iceland/packing-list/winter-hiking/",
};

test("generated page follows the document ritual in order", () => {
  const html = renderGeneratedPage(page, parent, [child]);

  const positions = [
    html.indexOf(">Up</a>"),
    html.indexOf("<h1>Packing List</h1>"),
    html.indexOf("Created from:"),
    html.indexOf("<main>"),
    html.indexOf("Create a page below this one"),
    html.indexOf("Suggested deeper pages"),
    html.indexOf("Pages below this one"),
    html.indexOf("Return to the surface"),
  ];

  for (const pos of positions) {
    assert.notEqual(pos, -1, `missing ritual section (${positions})`);
  }
  for (let i = 1; i < positions.length; i++) {
    assert.ok(positions[i] > positions[i - 1], "ritual sections out of order");
  }
});

test("up link points at the parent path", () => {
  const html = renderGeneratedPage(page, parent, []);
  assert.match(html, /<a href="\/trip-to-iceland\/">Up<\/a>/);
});

test("root page up link points at the surface", () => {
  const html = renderGeneratedPage({ ...page, path: "/packing-list/" }, null, []);
  assert.match(html, /<a href="\/">Up<\/a>/);
});

test("origin prompt is shown escaped inside a quote", () => {
  const html = renderGeneratedPage(
    { ...page, prompt: 'A "quoted" <prompt> & more' },
    parent,
    []
  );
  assert.match(html, /<q>A &quot;quoted&quot; &lt;prompt&gt; &amp; more<\/q>/);
});

test("stored html fragment is inserted into main unescaped", () => {
  const html = renderGeneratedPage(page, parent, []);
  assert.match(html, /<main>[\s\S]*<h2>Overview<\/h2><p>Bring layers\.<\/p>[\s\S]*<\/main>/);
});

test("create-child form posts to ./new with a labelled textarea", () => {
  const html = renderGeneratedPage(page, parent, []);
  assert.match(html, /<form method="post" action="\.\/new">/);
  assert.match(html, /<label for="prompt">/);
  assert.match(html, /<textarea id="prompt" name="prompt"/);
});

test("create-child form warns that page creation takes a moment", () => {
  const html = renderGeneratedPage(page, parent, []);
  assert.match(html, /takes a moment/);
});

test("suggested children render as forms with hidden prompts, never links", () => {
  const html = renderGeneratedPage(page, parent, []);
  assert.match(
    html,
    /<input type="hidden" name="prompt" value="Create a carry-on only version\.">/
  );
  assert.match(html, /<button>Create carry-on version<\/button>/);
  assert.doesNotMatch(html, /<a[^>]*>Create carry-on version<\/a>/);
});

test("suggested child labels and prompts are escaped", () => {
  const html = renderGeneratedPage(
    {
      ...page,
      suggestedChildren: [
        { label: '<b>bold</b> label', prompt: 'has "quotes" & <tags>' },
      ],
    },
    parent,
    []
  );
  assert.match(html, /value="has &quot;quotes&quot; &amp; &lt;tags&gt;"/);
  assert.match(html, /<button>&lt;b&gt;bold&lt;\/b&gt; label<\/button>/);
});

test("suggested section is omitted when there are no suggestions", () => {
  const html = renderGeneratedPage({ ...page, suggestedChildren: [] }, parent, []);
  assert.doesNotMatch(html, /Suggested deeper pages/);
});

test("children render as links; empty state shows a message", () => {
  const withChild = renderGeneratedPage(page, parent, [child]);
  assert.match(
    withChild,
    /<a href="\/trip-to-iceland\/packing-list\/winter-hiking\/">Winter Hiking<\/a>/
  );

  const withoutChild = renderGeneratedPage(page, parent, []);
  assert.match(withoutChild, /No pages below this one yet\./);
});

test("no sibling or other internal links appear", () => {
  const html = renderGeneratedPage(page, parent, [child]);
  const hrefs = [...html.matchAll(/<a href="([^"]*)"/g)].map((m) => m[1]);
  const allowed = new Set([
    "/trip-to-iceland/", // up
    "/trip-to-iceland/packing-list/winter-hiking/", // child
    "/", // surface
  ]);
  for (const href of hrefs) {
    assert.ok(allowed.has(href), `unexpected link: ${href}`);
  }
});

test("generated page emits no CSS or client JS of its own", () => {
  const html = renderGeneratedPage({ ...page, html: "<h2>x</h2>" }, parent, [
    child,
  ]);
  assert.doesNotMatch(html, /<script/);
  assert.doesNotMatch(html, /<style/);
  assert.doesNotMatch(html, /style="/);
  assert.doesNotMatch(html, /<link/);
  assert.doesNotMatch(html, /class="/);
});

test("head title is the escaped page title", () => {
  const html = renderGeneratedPage({ ...page, title: "A & B" }, parent, []);
  assert.match(html, /<title>A &amp; B<\/title>/);
});

test("error pages contain no CSS or client JS", () => {
  const pages = [
    renderNotFoundPage(),
    renderCreationFailedPage("/trip/"),
    renderBadRequestPage("Request is required.", "/trip/"),
  ];
  for (const html of pages) {
    assert.doesNotMatch(html, /<script/);
    assert.doesNotMatch(html, /<style/);
    assert.doesNotMatch(html, /style="/);
    assert.doesNotMatch(html, /<link/);
    assert.doesNotMatch(html, /class="/);
    assert.match(html, /<!doctype html>/);
    assert.match(html, /<html lang="en">/);
  }
});

test("bad-request page shows the message and a way back", () => {
  const html = renderBadRequestPage("Request is required.", "/trip/");
  assert.match(html, /<strong>Request is required\.<\/strong>/);
  assert.match(html, /<a href="\/trip\/">Up<\/a>/);
});

test("not-found page returns to the surface", () => {
  const html = renderNotFoundPage();
  assert.match(html, /<h1>Page not found<\/h1>/);
  assert.match(html, /<a href="\/">Return to the surface<\/a>/);
  assert.match(html, /<!doctype html>/);
});

test("creation-failed page links up to the originating page", () => {
  const html = renderCreationFailedPage("/trip-to-iceland/");
  assert.match(html, /<h1>Page could not be created<\/h1>/);
  assert.match(html, /<a href="\/trip-to-iceland\/">Up<\/a>/);
});
