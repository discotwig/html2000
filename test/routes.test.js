import { test, after } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { openDb } from "../src/db.js";
import { createApp } from "../src/app.js";
import { escapeHtml } from "../src/render.js";

const servers = [];

// Offline stand-in for the AI adapter, mirroring its output shape.
async function fakeGeneratePage(input) {
  const title = input.prompt.trim().split(/\s+/).slice(0, 8).join(" ");
  return {
    title,
    summary: `A page about ${title}.`,
    html: `<h2>Requested</h2><p>${escapeHtml(input.prompt)}</p>`,
    suggestedChildren: [],
  };
}

async function startApp(generatePage = fakeGeneratePage) {
  const db = openDb(":memory:");
  const server = createApp(db, { generatePage }).listen(0);
  await once(server, "listening");
  servers.push(server);
  return `http://localhost:${server.address().port}`;
}

after(() => {
  for (const server of servers) server.close();
});

function postForm(url, fields) {
  return fetch(url, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(fields),
    redirect: "manual",
  });
}

test("POST /new creates a root page and redirects to it", async () => {
  const base = await startApp();
  const res = await postForm(`${base}/new`, {
    prompt: "Make me a packing list",
  });

  assert.equal(res.status, 302);
  const location = res.headers.get("location");
  assert.match(location, /^\/[a-z0-9-]+\/$/);

  const page = await fetch(`${base}${location}`);
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.match(html, /<h1>/);
  assert.match(html, /Make me a packing list/);
  assert.match(html, /Created from:/);
});

test("home page lists a created root page as an entrance", async () => {
  const base = await startApp();
  const res = await postForm(`${base}/new`, { prompt: "Trip to Iceland" });
  const location = res.headers.get("location");

  const home = await (await fetch(`${base}/`)).text();
  assert.match(home, new RegExp(`<a href="${location}">`));
  assert.doesNotMatch(home, /None yet\./);
});

test("POST on a page creates a child below it and the parent links to it", async () => {
  const base = await startApp();
  const rootRes = await postForm(`${base}/new`, { prompt: "Trip to Iceland" });
  const rootPath = rootRes.headers.get("location");

  const childRes = await postForm(`${base}${rootPath}new`, {
    prompt: "Packing list",
  });
  assert.equal(childRes.status, 302);
  const childPath = childRes.headers.get("location");
  assert.ok(
    childPath.startsWith(rootPath),
    `child path ${childPath} should nest under ${rootPath}`
  );
  assert.match(childPath, /\/$/);

  const parentHtml = await (await fetch(`${base}${rootPath}`)).text();
  assert.match(parentHtml, new RegExp(`<a href="${childPath}">`));
  assert.doesNotMatch(parentHtml, /No pages below this one yet\./);

  const childHtml = await (await fetch(`${base}${childPath}`)).text();
  assert.match(childHtml, new RegExp(`<a href="${rootPath}">Up</a>`));
});

test("deeper pages nest a third level down", async () => {
  const base = await startApp();
  const rootPath = (
    await postForm(`${base}/new`, { prompt: "Trip" })
  ).headers.get("location");
  const childPath = (
    await postForm(`${base}${rootPath}new`, { prompt: "Packing list" })
  ).headers.get("location");
  const grandPath = (
    await postForm(`${base}${childPath}new`, { prompt: "Winter hiking" })
  ).headers.get("location");

  assert.ok(grandPath.startsWith(childPath));
  const html = await (await fetch(`${base}${grandPath}`)).text();
  assert.match(html, new RegExp(`<a href="${childPath}">Up</a>`));
});

test("slug collisions get numeric suffixes", async () => {
  const base = await startApp();
  const first = (
    await postForm(`${base}/new`, { prompt: "Same title" })
  ).headers.get("location");
  const second = (
    await postForm(`${base}/new`, { prompt: "Same title" })
  ).headers.get("location");

  assert.notEqual(first, second);
  assert.match(second, /-2\/$/);
});

test("empty prompt is rejected with 400", async () => {
  const base = await startApp();
  const res = await postForm(`${base}/new`, { prompt: "   " });
  assert.equal(res.status, 400);
  const html = await res.text();
  assert.match(html, /Request is required\./);
});

test("overlong prompt is rejected with 400", async () => {
  const base = await startApp();
  const res = await postForm(`${base}/new`, { prompt: "x".repeat(5000) });
  assert.equal(res.status, 400);
});

test("unknown page path returns plain 404", async () => {
  const base = await startApp();
  const res = await fetch(`${base}/nowhere/`);
  assert.equal(res.status, 404);
  const html = await res.text();
  assert.match(html, /<h1>Page not found<\/h1>/);
  assert.match(html, /Return to the surface/);
});

test("creating below a missing page returns 404", async () => {
  const base = await startApp();
  const res = await postForm(`${base}/nowhere/new`, { prompt: "child" });
  assert.equal(res.status, 404);
});

test("page URLs without a trailing slash redirect to the canonical path", async () => {
  const base = await startApp();
  const rootPath = (
    await postForm(`${base}/new`, { prompt: "Trip to Iceland" })
  ).headers.get("location");

  const res = await fetch(`${base}${rootPath.slice(0, -1)}`, {
    redirect: "manual",
  });
  assert.equal(res.status, 301);
  assert.equal(res.headers.get("location"), rootPath);
});

test("sibling pages are never linked from each other", async () => {
  const base = await startApp();
  const rootPath = (
    await postForm(`${base}/new`, { prompt: "Trip to Iceland" })
  ).headers.get("location");
  const firstPath = (
    await postForm(`${base}${rootPath}new`, { prompt: "Packing list" })
  ).headers.get("location");
  const secondPath = (
    await postForm(`${base}${rootPath}new`, { prompt: "Budget planning" })
  ).headers.get("location");

  const firstHtml = await (await fetch(`${base}${firstPath}`)).text();
  assert.doesNotMatch(
    firstHtml,
    new RegExp(secondPath.replace(/[/-]/g, "\\$&")),
    "sibling path leaked into page"
  );

  // The parent still links to both.
  const parentHtml = await (await fetch(`${base}${rootPath}`)).text();
  assert.match(parentHtml, new RegExp(`<a href="${firstPath}">`));
  assert.match(parentHtml, new RegExp(`<a href="${secondPath}">`));
});

test("suggested children from the generator render as forms on the created page", async () => {
  const base = await startApp(async (input) => ({
    ...(await fakeGeneratePage(input)),
    suggestedChildren: [
      { label: "Create packing list", prompt: "Create a packing list." },
    ],
  }));
  const location = (
    await postForm(`${base}/new`, { prompt: "Trip to Iceland" })
  ).headers.get("location");
  const html = await (await fetch(`${base}${location}`)).text();

  assert.match(html, /<h2>Suggested deeper pages<\/h2>/);
  assert.match(html, /<input type="hidden" name="prompt" value="Create a packing list\.">/);
  assert.match(html, /<button>Create packing list<\/button>/);
  assert.doesNotMatch(html, /<a[^>]*>Create packing list<\/a>/);
});

test("home entrance shows a live count of pages below it", async () => {
  const base = await startApp();
  const rootPath = (
    await postForm(`${base}/new`, { prompt: "Trip to Iceland" })
  ).headers.get("location");
  const childPath = (
    await postForm(`${base}${rootPath}new`, { prompt: "Packing list" })
  ).headers.get("location");
  await postForm(`${base}${childPath}new`, { prompt: "Winter hiking" });

  const home = await (await fetch(`${base}/`)).text();
  assert.match(home, /2 pages below\./);
});

test("child creation passes current page and ancestors to the generator", async () => {
  const inputs = [];
  const spyingGenerate = async (input) => {
    inputs.push(input);
    return fakeGeneratePage(input);
  };
  const base = await startApp(spyingGenerate);

  const rootPath = (
    await postForm(`${base}/new`, { prompt: "Trip to Iceland" })
  ).headers.get("location");
  const childPath = (
    await postForm(`${base}${rootPath}new`, { prompt: "Packing list" })
  ).headers.get("location");
  await postForm(`${base}${childPath}new`, { prompt: "Winter hiking" });

  assert.equal(inputs[0].currentPage, undefined);
  assert.deepEqual(inputs[0].ancestors, []);

  assert.equal(inputs[1].currentPage.title, "Trip to Iceland");
  assert.ok(inputs[1].currentPage.summary);
  assert.ok(inputs[1].currentPage.html);
  assert.deepEqual(inputs[1].ancestors, []);

  assert.equal(inputs[2].currentPage.title, "Packing list");
  assert.equal(inputs[2].ancestors.length, 1);
  assert.equal(inputs[2].ancestors[0].title, "Trip to Iceland");
  assert.ok(inputs[2].ancestors[0].summary);
});

test("a failing generator returns 502 and creates no page", async () => {
  const base = await startApp(async () => {
    throw new Error("model returned garbage");
  });
  const res = await postForm(`${base}/new`, { prompt: "Trip to Iceland" });
  assert.equal(res.status, 502);
  const html = await res.text();
  assert.match(html, /Page could not be created/);

  const home = await (await fetch(`${base}/`)).text();
  assert.match(home, /None yet\./);
});

test("generated html is sanitized before storage and rendering", async () => {
  const base = await startApp(async () => ({
    title: "Evil Page",
    summary: "s",
    html:
      '<h2>Ok</h2><script>alert(1)</script><p onclick="x()">text</p>' +
      '<a href="/internal/">internal</a><a href="javascript:alert(1)">js</a>' +
      '<form action="/pwn"><button>Go</button></form>',
    suggestedChildren: [],
  }));

  const location = (
    await postForm(`${base}/new`, { prompt: "anything" })
  ).headers.get("location");
  const html = await (await fetch(`${base}${location}`)).text();

  const main = html.slice(html.indexOf("<main>"), html.indexOf("</main>"));
  assert.doesNotMatch(main, /<script|onclick|javascript:|<form|<button/);
  assert.doesNotMatch(main, /href="\/internal\/"/);
  assert.match(main, /<h2>Ok<\/h2>/);
});

test("prompt text is escaped in the stub page body", async () => {
  const base = await startApp();
  const location = (
    await postForm(`${base}/new`, { prompt: '<script>alert("x")</script>' })
  ).headers.get("location");

  const html = await (await fetch(`${base}${location}`)).text();
  assert.doesNotMatch(html, /<script>alert/);
  assert.match(html, /&lt;script&gt;/);
});
