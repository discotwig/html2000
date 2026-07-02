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

test("home page contains no CSS or client JS", () => {
  const html = renderHomePage([sampleRoot]);
  assert.doesNotMatch(html, /<script/);
  assert.doesNotMatch(html, /<style/);
  assert.doesNotMatch(html, /style="/);
  assert.doesNotMatch(html, /<link/);
  assert.doesNotMatch(html, /class="/);
});
