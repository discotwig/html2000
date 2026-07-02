import { test } from "node:test";
import assert from "node:assert/strict";
import { sanitizeFragment } from "../src/sanitize.js";

test("keeps the full allow-list of document tags", () => {
  const input =
    "<h2>T</h2><h3>S</h3><h4>U</h4><p>p</p><ul><li>a</li></ul><ol><li>b</li></ol>" +
    "<dl><dt>t</dt><dd>d</dd></dl>" +
    "<table><thead><tr><th scope=\"col\">h</th></tr></thead><tbody><tr><td colspan=\"2\" rowspan=\"2\">c</td></tr></tbody></table>" +
    "<blockquote>q</blockquote><pre><code>x</code></pre>" +
    "<details><summary>s</summary>body</details><strong>b</strong><em>i</em>";
  assert.equal(sanitizeFragment(input), input);
});

test("removes script tags and their content entirely", () => {
  const out = sanitizeFragment('<p>hi</p><script>alert("x")</script>');
  assert.equal(out, "<p>hi</p>");
});

test("removes style tags and their content entirely", () => {
  const out = sanitizeFragment("<style>p{color:red}</style><p>hi</p>");
  assert.equal(out, "<p>hi</p>");
});

test("strips inline event handlers and style attributes", () => {
  const out = sanitizeFragment(
    '<p onclick="alert(1)" style="color:red" class="big" id="x">hi</p>'
  );
  assert.equal(out, "<p>hi</p>");
});

test("removes form controls", () => {
  const out = sanitizeFragment(
    '<form action="/pwn"><input name="a"><button>Go</button></form><p>ok</p>'
  );
  assert.doesNotMatch(out, /<form|<input|<button/);
  assert.match(out, /<p>ok<\/p>/);
});

test("removes iframe, object, and embed including fallback content", () => {
  const out = sanitizeFragment(
    '<iframe src="https://evil.example">fallback</iframe><object>o</object><embed><p>ok</p>'
  );
  assert.equal(out, "<p>ok</p>");
});

test("removes document-shell and metadata tags", () => {
  const out = sanitizeFragment(
    '<html><head><meta charset="utf-8"><link rel="stylesheet" href="x.css"></head><body><h2>T</h2></body></html>'
  );
  assert.equal(out, "<h2>T</h2>");
});

test("keeps https links", () => {
  const out = sanitizeFragment('<p><a href="https://example.com">x</a></p>');
  assert.equal(out, '<p><a href="https://example.com">x</a></p>');
});

test("removes javascript: and data: URLs", () => {
  const js = sanitizeFragment('<p><a href="javascript:alert(1)">x</a></p>');
  assert.doesNotMatch(js, /javascript:/);
  assert.doesNotMatch(js, /href/);
  assert.match(js, />x</);

  const data = sanitizeFragment(
    '<p><a href="data:text/html;base64,xxxx">x</a></p>'
  );
  assert.doesNotMatch(data, /data:/);
  assert.doesNotMatch(data, /href/);
});

test("removes internal app links but keeps the link text", () => {
  for (const href of ["/trip-to-iceland/", "../", "./new", "packing-list/"]) {
    const out = sanitizeFragment(`<p><a href="${href}">go</a></p>`);
    assert.doesNotMatch(out, /href/, `href survived for ${href}`);
    assert.match(out, />go</);
  }
});

test("removes protocol-relative and case-tricky URLs", () => {
  assert.doesNotMatch(
    sanitizeFragment('<p><a href="//evil.example/x">x</a></p>'),
    /href/
  );
  assert.doesNotMatch(
    sanitizeFragment('<p><a href="JaVaScRiPt:alert(1)">x</a></p>'),
    /javascript/i
  );
});

test("strips unknown tags but keeps their text content", () => {
  const out = sanitizeFragment("<article><h2>T</h2><span>text</span></article>");
  assert.equal(out, "<h2>T</h2>text");
});

test("escapes stray angle brackets in text", () => {
  const out = sanitizeFragment("<p>a < b</p>");
  assert.doesNotMatch(out, /< b/);
});
