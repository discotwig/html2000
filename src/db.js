import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

const SCHEMA = `
create table if not exists pages (
  id text primary key,
  parent_id text references pages(id),
  root_id text references pages(id),
  title text not null,
  slug text not null,
  path text not null unique,
  prompt text not null,
  summary text not null,
  html text not null,
  suggested_children_json text not null default '[]',
  created_at text not null,
  updated_at text not null
);

create index if not exists pages_parent_id_idx on pages(parent_id);
create index if not exists pages_root_id_idx on pages(root_id);
create index if not exists pages_created_at_idx on pages(created_at);
`;

export function openDb(filename) {
  if (filename !== ":memory:") {
    mkdirSync(dirname(filename), { recursive: true });
  }
  const db = new DatabaseSync(filename);
  db.exec(SCHEMA);
  return db;
}
