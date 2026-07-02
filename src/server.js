import "dotenv/config";
import { openDb } from "./db.js";
import { createApp } from "./app.js";

const port = process.env.PORT || 3000;
const db = openDb(process.env.DB_PATH || "data/html2000.sqlite");

createApp(db).listen(port, () => {
  console.log(`html2000 listening on http://localhost:${port}`);
});
