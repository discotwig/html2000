import { test } from "node:test";
import assert from "node:assert/strict";
import { openDb } from "../src/db.js";
import {
  createPage,
  findPageByPath,
  listRootPages,
  listChildren,
  getAncestorChain,
} from "../src/pages.js";

function makeDb() {
  return openDb(":memory:");
}

test("createPage stores a root page and findPageByPath retrieves it", () => {
  const db = makeDb();
  const page = createPage(db, {
    title: "Trip to Iceland",
    slug: "trip-to-iceland",
    path: "/trip-to-iceland/",
    prompt: "Plan a trip to Iceland.",
    summary: "A trip plan for Iceland.",
    html: "<h2>Overview</h2><p>Iceland.</p>",
  });

  assert.ok(page.id);
  assert.equal(page.parentId, null);
  assert.equal(page.rootId, page.id);
  assert.ok(page.createdAt);

  const found = findPageByPath(db, "/trip-to-iceland/");
  assert.equal(found.id, page.id);
  assert.equal(found.title, "Trip to Iceland");
  assert.equal(found.slug, "trip-to-iceland");
  assert.equal(found.prompt, "Plan a trip to Iceland.");
  assert.equal(found.summary, "A trip plan for Iceland.");
  assert.equal(found.html, "<h2>Overview</h2><p>Iceland.</p>");
  assert.deepEqual(found.suggestedChildren, []);
});

test("findPageByPath returns null for a missing path", () => {
  const db = makeDb();
  assert.equal(findPageByPath(db, "/nowhere/"), null);
});

test("suggested children round-trip as structured data", () => {
  const db = makeDb();
  const suggested = [
    { label: "Create packing list", prompt: "Create a packing list." },
  ];
  createPage(db, {
    title: "Trip",
    slug: "trip",
    path: "/trip/",
    prompt: "p",
    summary: "s",
    html: "<h2>t</h2>",
    suggestedChildren: suggested,
  });
  const found = findPageByPath(db, "/trip/");
  assert.deepEqual(found.suggestedChildren, suggested);
});

test("child pages inherit rootId and are listed under their parent", () => {
  const db = makeDb();
  const root = createPage(db, {
    title: "Trip",
    slug: "trip",
    path: "/trip/",
    prompt: "p",
    summary: "s",
    html: "<h2>t</h2>",
  });
  const child = createPage(db, {
    parentId: root.id,
    rootId: root.rootId,
    title: "Packing List",
    slug: "packing-list",
    path: "/trip/packing-list/",
    prompt: "p",
    summary: "s",
    html: "<h2>t</h2>",
  });

  assert.equal(child.parentId, root.id);
  assert.equal(child.rootId, root.id);

  const children = listChildren(db, root.id);
  assert.equal(children.length, 1);
  assert.equal(children[0].id, child.id);

  assert.equal(listChildren(db, child.id).length, 0);
});

test("listChildren returns children in creation order", () => {
  const db = makeDb();
  const root = createPage(db, {
    title: "Trip",
    slug: "trip",
    path: "/trip/",
    prompt: "p",
    summary: "s",
    html: "<h2>t</h2>",
  });
  const first = createPage(db, {
    parentId: root.id,
    rootId: root.rootId,
    title: "First",
    slug: "first",
    path: "/trip/first/",
    prompt: "p",
    summary: "s",
    html: "<h2>t</h2>",
  });
  const second = createPage(db, {
    parentId: root.id,
    rootId: root.rootId,
    title: "Second",
    slug: "second",
    path: "/trip/second/",
    prompt: "p",
    summary: "s",
    html: "<h2>t</h2>",
  });

  const children = listChildren(db, root.id);
  assert.deepEqual(
    children.map((c) => c.id),
    [first.id, second.id]
  );
});

test("listRootPages returns only root pages, newest first", () => {
  const db = makeDb();
  const older = createPage(db, {
    title: "Older",
    slug: "older",
    path: "/older/",
    prompt: "p",
    summary: "s",
    html: "<h2>t</h2>",
  });
  const newer = createPage(db, {
    title: "Newer",
    slug: "newer",
    path: "/newer/",
    prompt: "p",
    summary: "s",
    html: "<h2>t</h2>",
  });
  createPage(db, {
    parentId: older.id,
    rootId: older.rootId,
    title: "Child",
    slug: "child",
    path: "/older/child/",
    prompt: "p",
    summary: "s",
    html: "<h2>t</h2>",
  });

  const roots = listRootPages(db);
  assert.deepEqual(
    roots.map((r) => r.id),
    [newer.id, older.id]
  );
});

test("getAncestorChain returns ancestors from root down to the parent", () => {
  const db = makeDb();
  const root = createPage(db, {
    title: "Trip",
    slug: "trip",
    path: "/trip/",
    prompt: "p",
    summary: "s",
    html: "<h2>t</h2>",
  });
  const mid = createPage(db, {
    parentId: root.id,
    rootId: root.rootId,
    title: "Packing List",
    slug: "packing-list",
    path: "/trip/packing-list/",
    prompt: "p",
    summary: "s",
    html: "<h2>t</h2>",
  });
  const leaf = createPage(db, {
    parentId: mid.id,
    rootId: root.rootId,
    title: "Winter Hiking",
    slug: "winter-hiking",
    path: "/trip/packing-list/winter-hiking/",
    prompt: "p",
    summary: "s",
    html: "<h2>t</h2>",
  });

  assert.deepEqual(
    getAncestorChain(db, leaf).map((p) => p.id),
    [root.id, mid.id]
  );
  assert.deepEqual(
    getAncestorChain(db, mid).map((p) => p.id),
    [root.id]
  );
  assert.deepEqual(getAncestorChain(db, root), []);
});

test("duplicate paths are rejected", () => {
  const db = makeDb();
  const input = {
    title: "Trip",
    slug: "trip",
    path: "/trip/",
    prompt: "p",
    summary: "s",
    html: "<h2>t</h2>",
  };
  createPage(db, input);
  assert.throws(() => createPage(db, input));
});
