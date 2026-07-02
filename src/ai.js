import { escapeHtml } from "./render.js";

// Phase 3 stub. Phase 4 replaces the internals with a real AI provider
// behind this same interface: generatePage({ prompt, currentPage, ancestors }).
export async function generatePage(input) {
  const title = stubTitle(input.prompt);
  return {
    title,
    summary: `A page created from the request: ${title}.`,
    html: `<h2>Requested</h2><p>${escapeHtml(input.prompt)}</p><p>This is stub content. AI generation arrives in Phase 4.</p>`,
    suggestedChildren: [],
  };
}

function stubTitle(prompt) {
  const words = prompt.trim().split(/\s+/).slice(0, 8).join(" ");
  return words.length > 60 ? `${words.slice(0, 60)}` : words;
}
