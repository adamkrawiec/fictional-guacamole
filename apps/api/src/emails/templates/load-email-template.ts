import { readFileSync } from "node:fs";
import path from "node:path";
import Mustache, { type TemplateSpans } from "mustache";
import { escapeHtml } from "./rendered-email";

export type EmailBody = { text: string; html: string };

const placeholderTypes = new Set(["name", "&", "#", "^"]);

const collectPlaceholders = (spans: TemplateSpans, names: Set<string>) => {
  for (const span of spans) {
    if (placeholderTypes.has(span[0])) names.add(span[1]);
    const children = span[4];
    if (Array.isArray(children)) collectPlaceholders(children as TemplateSpans, names);
  }
  return names;
};

const readTemplate = (dir: string, file: string) =>
  readFileSync(path.join(dir, file), "utf8").replace(/\r?\n$/, "");

export function loadEmailTemplate<Key extends string>(name: string, dir: string = __dirname) {
  const html = readTemplate(dir, `${name}.html`);
  const text = readTemplate(dir, `${name}.txt`);
  const placeholders = [
    ...collectPlaceholders(Mustache.parse(html), new Set()),
    ...collectPlaceholders(Mustache.parse(text), new Set()),
  ];

  return (values: Record<Key, string>): EmailBody => {
    const view: Record<string, string | undefined> = values;
    const missing = [...new Set(placeholders)].filter((key) => view[key] === undefined);
    if (missing.length > 0) {
      throw new Error(`Email template ${name} is missing values for: ${missing.join(", ")}`);
    }

    return {
      html: Mustache.render(html, values, undefined, { escape: escapeHtml }),
      text: Mustache.render(text, values, undefined, { escape: String }),
    };
  };
}
