import { test } from "node:test";
import assert from "node:assert/strict";
import { slugify, uniqueChildPath } from "../src/slug.js";
import { openDb } from "../src/db.js";
import { createPage } from "../src/pages.js";

test("slugify lowercases and hyphenates", () => {
  assert.equal(slugify("Trip to Iceland"), "trip-to-iceland");
});

test("slugify removes punctuation", () => {
  assert.equal(slugify("Packing List: Winter, 2026!"), "packing-list-winter-2026");
});

test("slugify collapses whitespace and repeated hyphens", () => {
  assert.equal(slugify("  Hello --  World  "), "hello-world");
});

test("slugify transliterates accented characters", () => {
  assert.equal(slugify("Jökulsárlón Glacier Lagoon"), "jokulsarlon-glacier-lagoon");
  assert.equal(slugify("Café Menu"), "cafe-menu");
});

test("slugify caps length at a word boundary", () => {
  const slug = slugify(
    "A very long and rambling page title that would produce an unreasonably long url segment"
  );
  assert.ok(slug.length <= 60, `slug too long: ${slug} (${slug.length})`);
  assert.doesNotMatch(slug, /-$/);
  assert.doesNotMatch(slug, /^-/);
  // Cut lands between words, not mid-word.
  const original = "a-very-long-and-rambling-page-title-that-would-produce-an-unreasonably-long-url-segment";
  assert.ok(original.startsWith(`${slug}-`), `not a word-boundary cut: ${slug}`);
});

test("slugify falls back when nothing survives", () => {
  assert.equal(slugify("!!!", "abc123"), "abc123");
});

test("uniqueChildPath resolves collisions with numeric suffixes", () => {
  const db = openDb(":memory:");
  const base = {
    prompt: "p",
    summary: "s",
    html: "<h2>t</h2>",
  };

  const first = uniqueChildPath(db, "/", "packing-list");
  assert.deepEqual(first, { slug: "packing-list", path: "/packing-list/" });
  createPage(db, { ...base, title: "Packing List", ...first });

  const second = uniqueChildPath(db, "/", "packing-list");
  assert.deepEqual(second, { slug: "packing-list-2", path: "/packing-list-2/" });
  createPage(db, { ...base, title: "Packing List", ...second });

  const third = uniqueChildPath(db, "/", "packing-list");
  assert.deepEqual(third, { slug: "packing-list-3", path: "/packing-list-3/" });
});

test("uniqueChildPath nests under the parent path", () => {
  const db = openDb(":memory:");
  assert.deepEqual(uniqueChildPath(db, "/trip/", "packing-list"), {
    slug: "packing-list",
    path: "/trip/packing-list/",
  });
});
