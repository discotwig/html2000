import { findPageByPath } from "./pages.js";

const MAX_SLUG_LENGTH = 60;

export function slugify(title, fallback = "page") {
  let slug = String(title)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (slug.length > MAX_SLUG_LENGTH) {
    const cut = slug.lastIndexOf("-", MAX_SLUG_LENGTH);
    slug = slug.slice(0, cut > 0 ? cut : MAX_SLUG_LENGTH).replace(/-+$/, "");
  }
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
