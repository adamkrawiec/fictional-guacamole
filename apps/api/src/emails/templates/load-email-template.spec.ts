import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadEmailTemplate } from "./load-email-template";

const templateDir = (html: string, text: string) => {
  const dir = mkdtempSync(path.join(tmpdir(), "email-template-"));
  writeFileSync(path.join(dir, "sample-email.html"), html);
  writeFileSync(path.join(dir, "sample-email.txt"), text);
  return dir;
};

describe("loadEmailTemplate", () => {
  it("escapes values in HTML but not in text", () => {
    const render = loadEmailTemplate<"title">(
      "sample-email",
      templateDir("<p>{{title}}</p>\n", "Title: {{title}}\n"),
    );

    expect(render({ title: "Tom & Jerry <3" })).toEqual({
      html: "<p>Tom &amp; Jerry &lt;3</p>",
      text: "Title: Tom & Jerry <3",
    });
  });

  it("fails when a placeholder gets no value", () => {
    const render = loadEmailTemplate<"title">(
      "sample-email",
      templateDir("<p>{{title}}</p>", "{{title}} by {{owner}}"),
    );

    expect(() => render({ title: "Trip" })).toThrow(
      "Email template sample-email is missing values for: owner",
    );
  });

  it("fails on load when a template file is missing", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "email-template-"));

    expect(() => loadEmailTemplate("sample-email", dir)).toThrow(/ENOENT/);
  });
});
