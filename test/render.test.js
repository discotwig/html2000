import { test } from "node:test";
import assert from "node:assert/strict";
import { renderHomePage } from "../src/render.js";

const sampleRoot = {
  title: "Trip to Iceland",
  path: "/trip-to-iceland/",
  createdAt: "2026-07-01T00:00:00.000Z",
};

test("home page shows no entrances message when empty", () => {
  const html = renderHomePage([]);
  assert.match(html, /None yet\./);
});

test("home page lists root entrances as links", () => {
  const html = renderHomePage([sampleRoot]);
  assert.match(html, /<a href="\/trip-to-iceland\/">Trip to Iceland<\/a>/);
  assert.doesNotMatch(html, /None yet\./);
});

test("home page escapes app-owned text", () => {
  const html = renderHomePage([
    {
      title: '<script>alert("x")</script> & more',
      path: "/x/",
      createdAt: "2026-07-01T00:00:00.000Z",
    },
  ]);
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /&amp; more/);
});

test("home page shows a conventions section", () => {
  const html = renderHomePage([]);
  assert.match(html, /<h2>Conventions<\/h2>/);
  for (const term of ["Surface", "Entrance", "Below", "Up"]) {
    assert.match(html, new RegExp(`<dt>${term}</dt>`));
  }
});

test("entrances show how many pages lie below them", () => {
  const single = renderHomePage([{ ...sampleRoot, pagesBelow: 1 }]);
  assert.match(single, /1 page below\. Created 2026-07-01\./);

  const many = renderHomePage([{ ...sampleRoot, pagesBelow: 7 }]);
  assert.match(many, /7 pages below\. Created 2026-07-01\./);

  const none = renderHomePage([{ ...sampleRoot, pagesBelow: 0 }]);
  assert.match(none, /Created 2026-07-01\./);
  assert.doesNotMatch(none, /0 pages below/);
});

test("create form warns that page creation takes a moment", () => {
  const html = renderHomePage([]);
  assert.match(html, /takes a moment/);
});

test("home page contains no CSS or client JS", () => {
  const html = renderHomePage([sampleRoot]);
  assert.doesNotMatch(html, /<script/);
  assert.doesNotMatch(html, /<style/);
  assert.doesNotMatch(html, /style="/);
  assert.doesNotMatch(html, /<link/);
  assert.doesNotMatch(html, /class="/);
});
