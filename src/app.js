import express from "express";
import {
  createPage,
  findPageByPath,
  findPageById,
  listRootPages,
  listChildren,
  countPagesBelow,
  getAncestorChain,
} from "./pages.js";
import {
  renderHomePage,
  renderGeneratedPage,
  renderNotFoundPage,
  renderCreationFailedPage,
  renderBadRequestPage,
} from "./render.js";
import { generatePage as aiGeneratePage } from "./ai.js";
import { sanitizeFragment } from "./sanitize.js";
import { slugify, uniqueChildPath } from "./slug.js";

const MAX_PROMPT_LENGTH = 4000;

export function createApp(db, { generatePage = aiGeneratePage } = {}) {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.urlencoded({ extended: false }));

  app.get("/", (req, res) => {
    const roots = listRootPages(db).map((root) => ({
      ...root,
      pagesBelow: countPagesBelow(db, root.id),
    }));
    res.type("html").send(renderHomePage(roots));
  });

  app.post("/new", async (req, res) => {
    await handleCreate(db, generatePage, req, res, null);
  });

  // Create a child page below an existing page: POST /some/path/new
  app.post(/^\/.+\/new$/, async (req, res) => {
    const parentPath = decodeURIComponent(req.path).slice(0, -"new".length);
    const parent = findPageByPath(db, parentPath);
    if (!parent) {
      res.status(404).type("html").send(renderNotFoundPage());
      return;
    }
    await handleCreate(db, generatePage, req, res, parent);
  });

  // Render any generated page by its canonical path.
  app.get(/^\/.+/, (req, res) => {
    const path = decodeURIComponent(req.path);

    if (!path.endsWith("/")) {
      if (findPageByPath(db, `${path}/`)) {
        res.redirect(301, `${path}/`);
        return;
      }
      res.status(404).type("html").send(renderNotFoundPage());
      return;
    }

    const page = findPageByPath(db, path);
    if (!page) {
      res.status(404).type("html").send(renderNotFoundPage());
      return;
    }

    const parent = page.parentId ? findPageById(db, page.parentId) : null;
    const children = listChildren(db, page.id);
    res.type("html").send(renderGeneratedPage(page, parent, children));
  });

  return app;
}

async function handleCreate(db, generatePage, req, res, parent) {
  const originPath = parent ? parent.path : "/";
  const prompt = (req.body?.prompt ?? "").trim();

  if (!prompt) {
    res
      .status(400)
      .type("html")
      .send(renderBadRequestPage("Request is required.", originPath));
    return;
  }
  if (prompt.length > MAX_PROMPT_LENGTH) {
    res
      .status(400)
      .type("html")
      .send(renderBadRequestPage("Request is too long.", originPath));
    return;
  }

  let generated;
  try {
    generated = await generatePage({
      prompt,
      currentPage: parent
        ? { title: parent.title, summary: parent.summary, html: parent.html }
        : undefined,
      ancestors: parent
        ? getAncestorChain(db, parent).map((ancestor) => ({
            title: ancestor.title,
            summary: ancestor.summary,
          }))
        : [],
    });
  } catch {
    res.status(502).type("html").send(renderCreationFailedPage(originPath));
    return;
  }

  const parentPath = parent ? parent.path : "/";
  const { slug, path } = uniqueChildPath(
    db,
    parentPath,
    slugify(generated.title)
  );

  const page = createPage(db, {
    parentId: parent ? parent.id : null,
    rootId: parent ? parent.rootId : null,
    title: generated.title,
    slug,
    path,
    prompt,
    summary: generated.summary,
    html: sanitizeFragment(generated.html),
    suggestedChildren: generated.suggestedChildren,
  });

  res.redirect(302, page.path);
}
