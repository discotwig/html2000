import { findPageByPath } from "./pages.js";

export function slugify(title, fallback = "page") {
  const slug = String(title)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || fallback;
}

export function uniqueChildPath(db, parentPath, baseSlug) {
  let slug = baseSlug;
  let n = 2;
  while (findPageByPath(db, `${parentPath}${slug}/`)) {
    slug = `${baseSlug}-${n}`;
    n += 1;
  }
  return { slug, path: `${parentPath}${slug}/` };
}
