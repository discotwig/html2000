export function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function documentShell(title, body) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(title)}</title>
</head>
<body>
${body}
</body>
</html>
`;
}

function describeEntrance(root) {
  const created = `Created ${escapeHtml(root.createdAt.slice(0, 10))}.`;
  if (!root.pagesBelow) {
    return created;
  }
  const below = root.pagesBelow === 1 ? "1 page below" : `${root.pagesBelow} pages below`;
  return `${below}. ${created}`;
}

function renderEntranceList(roots) {
  if (roots.length === 0) {
    return `<p><small>None yet.</small></p>`;
  }
  const items = roots
    .map(
      (root) => `    <li>
      <a href="${escapeHtml(root.path)}">${escapeHtml(root.title)}</a><br>
      <small>${describeEntrance(root)}</small>
    </li>`
    )
    .join("\n");
  return `<ol reversed>
${items}
  </ol>`;
}

function renderSuggestedChildren(suggestedChildren) {
  if (!suggestedChildren || suggestedChildren.length === 0) {
    return "";
  }
  const forms = suggestedChildren
    .map(
      (suggestion) => `    <form method="post" action="./new">
      <p>
        <input type="hidden" name="prompt" value="${escapeHtml(suggestion.prompt)}">
        <button>${escapeHtml(suggestion.label)}</button>
      </p>
    </form>`
    )
    .join("\n");
  return `
  <section>
    <h2>Suggested deeper pages</h2>

${forms}
  </section>
`;
}

function renderChildList(children) {
  if (children.length === 0) {
    return `<p>No pages below this one yet.</p>`;
  }
  const items = children
    .map(
      (child) =>
        `      <li><a href="${escapeHtml(child.path)}">${escapeHtml(child.title)}</a></li>`
    )
    .join("\n");
  return `<ul>
${items}
    </ul>`;
}

export function renderGeneratedPage(page, parent, children) {
  const upHref = parent ? parent.path : "/";
  const body = `  <p><a href="${escapeHtml(upHref)}">Up</a></p>

  <h1>${escapeHtml(page.title)}</h1>

  <p>
    <small>
      Created from:
      <q>${escapeHtml(page.prompt)}</q>
    </small>
  </p>

  <hr>

  <main>
${page.html}
  </main>

  <hr>

  <section>
    <h2>Create a page below this one</h2>

    <form method="post" action="./new">
      <p>
        <label for="prompt">Request</label><br>
        <textarea id="prompt" name="prompt" rows="6" cols="72"></textarea>
      </p>

      <p>
        <button>Create page</button><br>
        <small>Creating a page takes a moment. You will arrive at it when it is ready.</small>
      </p>
    </form>
  </section>
${renderSuggestedChildren(page.suggestedChildren)}
  <section>
    <h2>Pages below this one</h2>
    ${renderChildList(children)}
  </section>

  <hr>

  <p><small><a href="/">Return to the surface</a></small></p>`;
  return documentShell(page.title, body);
}

export function renderNotFoundPage() {
  return documentShell(
    "Page not found",
    `  <h1>Page not found</h1>
  <p><a href="/">Return to the surface</a></p>`
  );
}

export function renderCreationFailedPage(upPath) {
  return documentShell(
    "Page could not be created",
    `  <h1>Page could not be created</h1>
  <p>The model did not return a usable page.</p>
  <p><a href="${escapeHtml(upPath)}">Up</a></p>`
  );
}

export function renderBadRequestPage(message, upPath) {
  return documentShell(
    "Bad request",
    `  <h1>Bad request</h1>
  <p><strong>${escapeHtml(message)}</strong></p>
  <p><a href="${escapeHtml(upPath)}">Up</a></p>`
  );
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
        <button>Create page</button><br>
        <small>Creating a page takes a moment. You will arrive at it when it is ready.</small>
      </p>
    </fieldset>
  </form>

  <hr>

  <h2>Entrances</h2>

  <p>
    These pages begin at the surface. Each one leads inward.
  </p>

  ${renderEntranceList(roots)}

  <hr>

  <h2>Conventions</h2>

  <dl>
    <dt>Surface</dt>
    <dd>This page.</dd>

    <dt>Entrance</dt>
    <dd>A top-level page created from the surface.</dd>

    <dt>Below</dt>
    <dd>Pages created from another page.</dd>

    <dt>Up</dt>
    <dd>The page that created the current page.</dd>
  </dl>
</body>
</html>
`;
}
