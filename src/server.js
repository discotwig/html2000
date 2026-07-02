import "dotenv/config";
import express from "express";
import { openDb } from "./db.js";
import { listRootPages } from "./pages.js";
import { renderHomePage } from "./render.js";

const app = express();
const port = process.env.PORT || 3000;
const db = openDb(process.env.DB_PATH || "data/html2000.sqlite");

app.get("/", (req, res) => {
  res.type("html").send(renderHomePage(listRootPages(db)));
});

app.listen(port, () => {
  console.log(`html2000 listening on http://localhost:${port}`);
});
