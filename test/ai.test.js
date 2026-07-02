import { test } from "node:test";
import assert from "node:assert/strict";
import {
  validateGeneratedPage,
  buildUserPrompt,
  generatePage,
} from "../src/ai.js";

const validRaw = {
  title: "Iceland Packing List",
  summary: "A packing list for a March trip to Iceland.",
  html: "<h2>Overview</h2><p>Bring layers.</p>",
  suggested_children: [
    { label: "Create carry-on version", prompt: "Create a carry-on version." },
  ],
};

test("validateGeneratedPage accepts a valid response and camelCases it", () => {
  const page = validateGeneratedPage(validRaw);
  assert.equal(page.title, "Iceland Packing List");
  assert.equal(page.summary, "A packing list for a March trip to Iceland.");
  assert.equal(page.html, "<h2>Overview</h2><p>Bring layers.</p>");
  assert.deepEqual(page.suggestedChildren, [
    { label: "Create carry-on version", prompt: "Create a carry-on version." },
  ]);
});

test("validateGeneratedPage rejects missing or empty required fields", () => {
  assert.throws(() => validateGeneratedPage({ ...validRaw, title: "" }));
  assert.throws(() => validateGeneratedPage({ ...validRaw, title: undefined }));
  assert.throws(() => validateGeneratedPage({ ...validRaw, html: "" }));
  assert.throws(() => validateGeneratedPage({ ...validRaw, html: 42 }));
  assert.throws(() => validateGeneratedPage(null));
  assert.throws(() => validateGeneratedPage("not an object"));
});

test("validateGeneratedPage tolerates a missing summary", () => {
  const page = validateGeneratedPage({ ...validRaw, summary: undefined });
  assert.equal(page.summary, "");
});

test("validateGeneratedPage enforces length limits", () => {
  assert.throws(() => validateGeneratedPage({ ...validRaw, title: "x".repeat(300) }));
  assert.throws(() => validateGeneratedPage({ ...validRaw, html: "<h2>x</h2>".repeat(10000) }));
});

test("validateGeneratedPage rejects malformed suggested children", () => {
  assert.throws(() =>
    validateGeneratedPage({ ...validRaw, suggested_children: "nope" })
  );
  assert.throws(() =>
    validateGeneratedPage({
      ...validRaw,
      suggested_children: [{ label: "no prompt field" }],
    })
  );
});

test("validateGeneratedPage defaults suggested children to empty and caps them", () => {
  const none = validateGeneratedPage({ ...validRaw, suggested_children: undefined });
  assert.deepEqual(none.suggestedChildren, []);

  const many = validateGeneratedPage({
    ...validRaw,
    suggested_children: Array.from({ length: 10 }, (_, i) => ({
      label: `L${i}`,
      prompt: `P${i}`,
    })),
  });
  assert.equal(many.suggestedChildren.length, 5);
});

test("buildUserPrompt includes the request and full ancestor context", () => {
  const prompt = buildUserPrompt({
    prompt: "Make a winter hiking variant",
    currentPage: {
      title: "Packing List",
      summary: "A packing list for Iceland.",
      html: "<h2>Overview</h2>",
    },
    ancestors: [{ title: "Trip to Iceland", summary: "Planning a trip." }],
  });

  assert.match(prompt, /Make a winter hiking variant/);
  assert.match(prompt, /Packing List/);
  assert.match(prompt, /A packing list for Iceland\./);
  assert.match(prompt, /<h2>Overview<\/h2>/);
  assert.match(prompt, /Trip to Iceland/);
  assert.match(prompt, /Planning a trip\./);
});

test("buildUserPrompt for a root page omits page context", () => {
  const prompt = buildUserPrompt({ prompt: "Plan a trip", ancestors: [] });
  assert.match(prompt, /Plan a trip/);
  assert.doesNotMatch(prompt, /Current page/i);
});

test("generatePage parses and validates the model response", async () => {
  const fakeCall = async () => JSON.stringify(validRaw);
  const page = await generatePage({ prompt: "p", ancestors: [] }, fakeCall);
  assert.equal(page.title, "Iceland Packing List");
});

test("generatePage rejects non-JSON model output", async () => {
  const fakeCall = async () => "Sure! Here is your page: <h2>Nope</h2>";
  await assert.rejects(generatePage({ prompt: "p", ancestors: [] }, fakeCall));
});

test("generatePage rejects JSON missing required fields", async () => {
  const fakeCall = async () => JSON.stringify({ title: "Only a title" });
  await assert.rejects(generatePage({ prompt: "p", ancestors: [] }, fakeCall));
});
