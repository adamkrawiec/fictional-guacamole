import { cpSync } from "node:fs";
import path from "node:path";

const from = path.resolve(import.meta.dirname, "../src/emails/templates");
const to = path.resolve(import.meta.dirname, "../dist/emails/templates");

cpSync(from, to, {
  recursive: true,
  filter: (source) => !path.extname(source) || [".html", ".txt"].includes(path.extname(source)),
});
