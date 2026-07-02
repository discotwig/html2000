export function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderEntranceList(roots) {
  if (roots.length === 0) {
    return `<p><small>None yet.</small></p>`;
  }
  const items = roots
    .map(
      (root) => `    <li>
      <a href="${escapeHtml(root.path)}">${escapeHtml(root.title)}</a><br>
      <small>Created ${escapeHtml(root.createdAt.slice(0, 10))}.</small>
    </li>`
    )
    .join("\n");
  return `<ol reversed>
${items}
  </ol>`;
}

export function renderHomePage(roots) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>html2000</title>
</head>
<body>
  <h1>html2000</h1>

  <p>
    Type a request. A plain HTML page will be created. Follow the link.
  </p>

  <form method="post" action="/new">
    <fieldset>
      <legend>Create a page at the surface</legend>

      <p>
        <label for="prompt">Request</label><br>
        <textarea id="prompt" name="prompt" rows="7" cols="72"></textarea>
      </p>

      <p>
        <button>Create page</button>
      </p>
    </fieldset>
  </form>

  <hr>

  <h2>Entrances</h2>

  <p>
    These pages begin at the surface. Each one leads inward.
  </p>

  ${renderEntranceList(roots)}
</body>
</html>
`;
}
