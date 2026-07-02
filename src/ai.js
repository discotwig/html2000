import Anthropic from "@anthropic-ai/sdk";

const MAX_TITLE_LENGTH = 200;
const MAX_SUMMARY_LENGTH = 1000;
const MAX_HTML_LENGTH = 60000;
const MAX_SUGGESTED_CHILDREN = 5;
const MAX_LABEL_LENGTH = 100;
const MAX_CHILD_PROMPT_LENGTH = 1000;

const SYSTEM_PROMPT = `You generate pages for html2000, a recursive plain-HTML website generator. This is not a chat. Each request creates a durable, standalone HTML document that lives at its own URL inside a tree of pages.

Respond with JSON matching the required schema:
- "title": a short, concrete document title (not a chatbot reply).
- "summary": one or two sentences describing the page, used as context when deeper pages are generated below it.
- "html": the document body as an HTML fragment.
- "suggested_children": up to ${MAX_SUGGESTED_CHILDREN} suggestions for deeper pages a reader might create below this one. Each has a "label" (button text, imperative, e.g. "Create printable checklist") and a "prompt" (the request that would generate that page). Return [] if none are natural.

Rules for "html":
- It is a fragment, not a document. Never include <!doctype>, <html>, <head>, <body>, or <main>.
- The app renders "title" as the page's <h1> above your fragment. Do not repeat or restate the title as your first heading — begin directly with the first section of content.
- Start with an <h2> naming the first section. Use only these tags: h2 h3 h4 p ul ol li dl dt dd table thead tbody tr th td blockquote pre code details summary strong em a.
- No CSS of any kind: no <style>, no style= attributes, no class names.
- No scripts, no forms, no inputs, no buttons, no iframes, no images.
- No Markdown. HTML only.
- Links (<a>) may point to external https:// resources only. Never link to other pages of this site; the app owns all internal navigation.
- Write document content, not assistant conversation. Never open with phrases like "Sure", "Here is", or "I've created". The page should read as if it always existed.

When context about the current page and its ancestors is provided, the new page is being created below the current page — make it a deeper, more specific continuation, consistent with that context.`;

export function buildUserPrompt(input) {
  const parts = [];

  if (input.ancestors && input.ancestors.length > 0) {
    const chain = input.ancestors
      .map((a) => `- ${a.title}: ${a.summary}`)
      .join("\n");
    parts.push(`Ancestor pages, from the surface down:\n${chain}`);
  }

  if (input.currentPage) {
    parts.push(
      `Current page (the new page is created below this one):\nTitle: ${input.currentPage.title}\nSummary: ${input.currentPage.summary}\nContent:\n${input.currentPage.html}`
    );
  }

  parts.push(`Request:\n${input.prompt}`);

  return parts.join("\n\n");
}

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    summary: { type: "string" },
    html: { type: "string" },
    suggested_children: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: { type: "string" },
          prompt: { type: "string" },
        },
        required: ["label", "prompt"],
        additionalProperties: false,
      },
    },
  },
  required: ["title", "summary", "html", "suggested_children"],
  additionalProperties: false,
};

export function validateGeneratedPage(raw) {
  if (typeof raw !== "object" || raw === null) {
    throw new Error("AI response is not an object");
  }

  const title = requireString(raw.title, "title", MAX_TITLE_LENGTH);
  const html = requireString(raw.html, "html", MAX_HTML_LENGTH);

  let summary = "";
  if (raw.summary !== undefined) {
    if (typeof raw.summary !== "string" || raw.summary.length > MAX_SUMMARY_LENGTH) {
      throw new Error("AI response has an invalid summary");
    }
    summary = raw.summary.trim();
  }

  let suggestedChildren = [];
  if (raw.suggested_children !== undefined) {
    if (!Array.isArray(raw.suggested_children)) {
      throw new Error("suggested_children is not an array");
    }
    suggestedChildren = raw.suggested_children
      .slice(0, MAX_SUGGESTED_CHILDREN)
      .map((entry) => ({
        label: requireString(entry?.label, "suggested child label", MAX_LABEL_LENGTH),
        prompt: requireString(entry?.prompt, "suggested child prompt", MAX_CHILD_PROMPT_LENGTH),
      }));
  }

  return { title, summary, html, suggestedChildren };
}

function requireString(value, name, maxLength) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`AI response is missing ${name}`);
  }
  if (value.length > maxLength) {
    throw new Error(`AI response ${name} is too long`);
  }
  return value.trim();
}

let client;

async function callAnthropic(userPrompt) {
  if (!client) {
    client = new Anthropic({ apiKey: process.env.AI_API_KEY });
  }
  const response = await client.messages.create({
    model: process.env.AI_MODEL || "claude-opus-4-8",
    max_tokens: 16000,
    system: SYSTEM_PROMPT,
    output_config: { format: { type: "json_schema", schema: RESPONSE_SCHEMA } },
    messages: [{ role: "user", content: userPrompt }],
  });

  if (response.stop_reason !== "end_turn") {
    throw new Error(`Model did not complete a page (stop_reason: ${response.stop_reason})`);
  }
  const textBlock = response.content.find((block) => block.type === "text");
  if (!textBlock) {
    throw new Error("Model returned no text content");
  }
  return textBlock.text;
}

export async function generatePage(input, callModel = callAnthropic) {
  const text = await callModel(buildUserPrompt(input));
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error("Model did not return valid JSON");
  }
  return validateGeneratedPage(raw);
}
