import { randomUUID } from "node:crypto";

function rowToPage(row) {
  if (!row) return null;
  return {
    id: row.id,
    parentId: row.parent_id,
    rootId: row.root_id,
    title: row.title,
    slug: row.slug,
    path: row.path,
    prompt: row.prompt,
    summary: row.summary,
    html: row.html,
    suggestedChildren: JSON.parse(row.suggested_children_json),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createPage(db, input) {
  const id = randomUUID();
  const now = new Date().toISOString();
  const parentId = input.parentId ?? null;
  const rootId = parentId === null ? id : input.rootId;

  db.prepare(
    `insert into pages
       (id, parent_id, root_id, title, slug, path, prompt, summary, html,
        suggested_children_json, created_at, updated_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    parentId,
    rootId,
    input.title,
    input.slug,
    input.path,
    input.prompt,
    input.summary,
    input.html,
    JSON.stringify(input.suggestedChildren ?? []),
    now,
    now
  );

  return findPageByPath(db, input.path);
}

export function findPageByPath(db, path) {
  const row = db.prepare(`select * from pages where path = ?`).get(path);
  return rowToPage(row);
}

export function findPageById(db, id) {
  const row = db.prepare(`select * from pages where id = ?`).get(id);
  return rowToPage(row);
}

export function listRootPages(db) {
  const rows = db
    .prepare(
      `select * from pages where parent_id is null
       order by created_at desc, rowid desc`
    )
    .all();
  return rows.map(rowToPage);
}

export function listChildren(db, parentId) {
  const rows = db
    .prepare(
      `select * from pages where parent_id = ?
       order by created_at asc, rowid asc`
    )
    .all(parentId);
  return rows.map(rowToPage);
}

export function countPagesBelow(db, rootId) {
  const row = db
    .prepare(`select count(*) as n from pages where root_id = ? and id != ?`)
    .get(rootId, rootId);
  return row.n;
}

export function getAncestorChain(db, page) {
  const ancestors = [];
  let parentId = page.parentId;
  while (parentId !== null) {
    const parent = findPageById(db, parentId);
    if (!parent) break;
    ancestors.unshift(parent);
    parentId = parent.parentId;
  }
  return ancestors;
}
