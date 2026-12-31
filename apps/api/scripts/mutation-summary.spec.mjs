import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { renderSummary } from "./mutation-summary.mjs";

function mutant(status, { line = 1, column = 1, replacement = "false" } = {}) {
  return {
    status,
    mutatorName: "BooleanLiteral",
    replacement,
    location: { start: { line, column }, end: { line, column: column + 1 } },
  };
}

function reportOf(files) {
  return {
    files: Object.fromEntries(Object.entries(files).map(([file, mutants]) => [file, { mutants }])),
  };
}

function survivorRows(summary) {
  return summary.split("\n").filter((line) => line.startsWith("| <code>"));
}

describe("renderSummary", () => {
  it("counts timeouts as detected and leaves errors and ignored mutants out of the score", () => {
    const summary = renderSummary(
      reportOf({
        "src/a.ts": [
          mutant("Killed"),
          mutant("Killed"),
          mutant("Timeout"),
          mutant("Survived"),
          mutant("NoCoverage"),
          mutant("CompileError"),
          mutant("RuntimeError"),
          mutant("Ignored"),
        ],
      }),
    );

    expect(summary).toContain("**Score: 60.00%** (75.00% of covered code)");
    expect(summary).toContain("| Killed | 2 |");
    expect(summary).toContain("| Timed out | 1 |");
    expect(summary).toContain("| Survived | 1 |");
    expect(summary).toContain("| No coverage | 1 |");
    expect(summary).toContain("| Compile errors | 1 |");
    expect(summary).toContain("| Runtime errors | 1 |");
    expect(summary).toContain("| Ignored | 1 |");
    expect(summary).not.toContain("Pending");
  });

  it("shows n/a when no mutant counts towards the score", () => {
    const summary = renderSummary(reportOf({ "src/a.ts": [mutant("Ignored")] }));

    expect(summary).toContain("**Score: n/a** (n/a of covered code)");
  });

  it("lists only survivors, sorted by file and position", () => {
    const summary = renderSummary(
      reportOf({
        "src/b.ts": [mutant("Survived", { line: 3 })],
        "src/a.ts": [
          mutant("Survived", { line: 10 }),
          mutant("Survived", { line: 2, column: 9, replacement: "second" }),
          mutant("Survived", { line: 2, column: 1, replacement: "first" }),
          mutant("NoCoverage", { line: 1 }),
        ],
      }),
    );

    expect(survivorRows(summary)).toEqual([
      "| <code>src/a.ts:2</code> | BooleanLiteral | <code>first</code> |",
      "| <code>src/a.ts:2</code> | BooleanLiteral | <code>second</code> |",
      "| <code>src/a.ts:10</code> | BooleanLiteral | <code>false</code> |",
      "| <code>src/b.ts:3</code> | BooleanLiteral | <code>false</code> |",
    ]);
  });

  it("says so when nothing survived", () => {
    const summary = renderSummary(reportOf({ "src/a.ts": [mutant("Killed")] }));

    expect(summary).toContain("No surviving mutants.");
    expect(survivorRows(summary)).toEqual([]);
  });

  it("lists at most 200 survivors and says how many are left", () => {
    const survivors = Array.from({ length: 203 }, (_, index) =>
      mutant("Survived", { line: index + 1 }),
    );
    const summary = renderSummary(reportOf({ "src/a.ts": survivors }));

    expect(survivorRows(summary)).toHaveLength(200);
    expect(summary).toContain("…and 3 more in the HTML report.");
  });

  it("keeps a replacement with Markdown, HTML and newlines on one table row", () => {
    const summary = renderSummary(
      reportOf({ "src/a.ts": [mutant("Survived", { replacement: "a || `<b>`\n  && c" })] }),
    );

    expect(survivorRows(summary)).toEqual([
      "| <code>src/a.ts:1</code> | BooleanLiteral | <code>a &#124;&#124; &#96;&lt;b&gt;&#96; &amp;&amp; c</code> |",
    ]);
  });

  it("shortens a long replacement before escaping it", () => {
    const summary = renderSummary(
      reportOf({ "src/a.ts": [mutant("Survived", { replacement: "&".repeat(100) })] }),
    );

    expect(summary).toContain(`<code>${"&amp;".repeat(80)}…</code>`);
  });

  it("leaves the replacement empty when the report has none", () => {
    const survivor = mutant("Survived");
    delete survivor.replacement;
    const summary = renderSummary(reportOf({ "src/a.ts": [survivor] }));

    expect(survivorRows(summary)).toEqual(["| <code>src/a.ts:1</code> | BooleanLiteral |  |"]);
  });
});

describe("command line", () => {
  let directory;

  beforeEach(() => {
    directory = mkdtempSync(path.join(tmpdir(), "mutation-summary-"));
  });

  afterEach(() => {
    rmSync(directory, { recursive: true });
  });

  function run(reportPath) {
    const script = path.resolve(import.meta.dirname, "mutation-summary.mjs");
    return spawnSync(process.execPath, [script, reportPath], { encoding: "utf8" });
  }

  it("prints the summary of the report", () => {
    const reportPath = path.join(directory, "mutation.json");
    const report = reportOf({ "src/a.ts": [mutant("Killed")] });
    writeFileSync(reportPath, JSON.stringify(report));

    const { status, stdout } = run(reportPath);

    expect(status).toBe(0);
    expect(stdout).toBe(`${renderSummary(report)}\n`);
  });

  it("succeeds with a note when the report is missing", () => {
    const { status, stdout } = run(path.join(directory, "mutation.json"));

    expect(status).toBe(0);
    expect(stdout).toContain("No mutation report was written");
  });

  it("fails when the report is not valid JSON", () => {
    const reportPath = path.join(directory, "mutation.json");
    writeFileSync(reportPath, "{");

    expect(run(reportPath).status).not.toBe(0);
  });
});
