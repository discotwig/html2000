import sanitizeHtml from "sanitize-html";

// The allow-list from ARCHITECTURE.md. Everything else is stripped.
const ALLOWED_TAGS = [
  "h2", "h3", "h4",
  "p",
  "ul", "ol", "li",
  "dl", "dt", "dd",
  "table", "thead", "tbody", "tr", "th", "td",
  "blockquote",
  "pre", "code",
  "details", "summary",
  "strong", "em",
  "a",
];

// Only absolute http(s) URLs survive. Relative and internal app links are
// cleaned to plain anchors: the AI must never mint internal navigation.
function cleanAnchor(tagName, attribs) {
  const href = attribs.href;
  if (href && /^https?:\/\//i.test(href)) {
    return { tagName, attribs: { href } };
  }
  return { tagName, attribs: {} };
}

export function sanitizeFragment(html) {
  return sanitizeHtml(html, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      a: ["href"],
      th: ["scope", "colspan", "rowspan"],
      td: ["colspan", "rowspan"],
    },
    allowedSchemes: ["https", "http"],
    allowProtocolRelative: false,
    // Discard these tags together with their contents (default keeps only
    // script/style/textarea/option/noscript).
    nonTextTags: [
      "script", "style", "textarea", "option", "noscript",
      "iframe", "object", "embed", "title",
    ],
    transformTags: { a: cleanAnchor },
  });
}
