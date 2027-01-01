import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { at, mutant, reportOf } from "./mutation-report.fixture.mjs";
import { selectMutants } from "./mutation-scope.mjs";
import { renderSummary } from "./mutation-summary.mjs";

const ON_LINE_2 = new Map([["src/a.ts", [{ start: 2, end: 2 }]]]);

function render(report, { baseline, changedLines, ...options } = {}) {
  const selection = selectMutants({ report, baseline, changedLines });
  return renderSummary({ report, selection, ...options });
}

describe("renderSummary", () => {
  it("counts timeouts as detected and leaves errors and ignored mutants out of the score", () => {
    const statuses = [
      "Killed",
      "Killed",
      "Timeout",
      "Survived",
      "NoCoverage",
      "CompileError",
      "RuntimeError",
      "Ignored",
    ];
    const summary = render(reportOf({ "src/a.ts": statuses.map((status) => mutant(status)) }));

    expect(summary).toContain("**Score: 60.00%** (75.00% of covered code)\n");
    expect(summary).toContain(
      "2 killed · 1 timed out · 1 survived · 1 no coverage · 1 compile errors · 1 runtime errors · 1 ignored\n",
    );
  });

  it("shows n/a when no mutant counts towards the score", () => {
    expect(render(reportOf({ "src/a.ts": [mutant("Ignored")] }))).toContain(
      "**Score: n/a** (n/a of covered code)",
    );
  });

  it("shows the commit and links to the run and the report", () => {
    const summary = render(reportOf({ "src/a.ts": [] }), {
      commit: "abc123",
      runUrl: "https://example.com/run",
      reportUrl: "https://example.com/report",
    });

    expect(summary).toContain("of covered code) at abc123\n");
    expect(summary).toContain(
      "[Workflow run](https://example.com/run) · [HTML report](https://example.com/report) (zip, kept for 14 days)",
    );
  });

  it("leaves out the report link when nothing was uploaded", () => {
    const summary = render(reportOf({ "src/a.ts": [] }), { runUrl: "https://example.com/run" });

    expect(summary).not.toContain("[HTML report]");
  });

  it("names the change, the covering tests and a hint for a survivor", () => {
    const names = { 1: "one", 2: "two", 3: "three", 4: "four", 5: "five" };
    const report = reportOf(
      { "src/a.ts": [mutant("Survived", { coveredBy: Object.keys(names) })] },
      { tests: { "src/a.spec.ts": names } },
    );

    expect(render(report)).toContain(
      [
        "### <code>src/a.ts</code>",
        "",
        "- **Strengthen** line 2: changing <code>age &gt;= 18</code> to <code>age &gt; 18</code> made no test in the mutation run fail.",
        "  - Covered by: <code>src/a.spec.ts</code> <code>one</code>, <code>src/a.spec.ts</code> <code>two</code>, <code>src/a.spec.ts</code> <code>three</code> and 2 more",
        "  - Hint: assert the result exactly at the boundary.",
      ].join("\n"),
    );
  });

  it("asks for a test when no test reaches the code", () => {
    const summary = render(reportOf({ "src/a.ts": [mutant("NoCoverage")] }));

    expect(summary).toContain(
      "- **Add a test** for line 2: no test in the mutation run reaches <code>age &gt;= 18</code>.",
    );
    expect(summary).not.toContain("Hint:");
  });

  it("separates the notes from the last file's list", () => {
    const summary = render(reportOf({ "src/a.ts": [mutant("NoCoverage")] }));

    expect(summary).toMatch(/reaches .*\n\n---\n\n- These are suggestions/);
  });

  it("names the test that killed the mutant on main", () => {
    const summary = render(reportOf({ "src/a.ts": [mutant("Survived")] }), {
      changedLines: new Map(),
      baseline: reportOf(
        { "src/a.ts": [mutant("Killed", { killedBy: ["7"] })] },
        { tests: { "src/a.spec.ts": { 7: "accepts 18" } } },
      ),
    });

    expect(summary).toContain(
      "  - Killed in the last main baseline by: <code>src/a.spec.ts</code> <code>accepts 18</code>",
    );
  });

  it.each([
    [true, "Runs when the module loads, so Stryker can't say which tests cover it."],
    [false, "No covering test recorded."],
  ])("explains missing covering tests when static is %s", (isStatic, text) => {
    const report = reportOf({ "src/a.ts": [mutant("Survived", { static: isStatic })] });

    expect(render(report)).toContain(text);
  });

  it.each([
    ["EqualityOperator", "a !== b", at(5, 10, 5, 17), "test one equal and one different value."],
    ["StringLiteral", '""', {}, "assert the exact text."],
    ["BlockStatement", "{}", at(1, 30, 3, 2), "assert the side effect of this code."],
    ["SomethingNew", "x", {}, "assert the result that depends on this code."],
  ])("gives a hint for %s", (mutatorName, replacement, location, hint) => {
    const survivor = mutant("Survived", { mutatorName, replacement, ...location });

    expect(render(reportOf({ "src/a.ts": [survivor] }))).toContain(`  - Hint: ${hint}`);
  });

  it("shows where two long expressions differ", () => {
    const start = `${"a".repeat(90)} `;
    const source = `${start}&& b`;
    const survivor = mutant("Survived", {
      mutatorName: "LogicalOperator",
      replacement: `${start}|| b`,
      ...at(1, 1, 1, source.length + 1),
    });
    const context = `…${"a".repeat(19)} `;

    expect(render(reportOf({ "src/a.ts": [survivor] }, { source }))).toContain(
      `changing <code>${context}&amp;&amp; b</code> to <code>${context}&#124;&#124; b</code>`,
    );
  });

  it("escapes code and test names after shortening them", () => {
    const report = reportOf(
      {
        "src/a.ts": [
          mutant("Survived", { replacement: "`<b>`\n  | https://x", coveredBy: ["1", "2"] }),
        ],
      },
      { tests: { "src/a.spec.ts": { 1: "pings @someone\n</code> **now**", 2: "&".repeat(120) } } },
    );
    const summary = render(report);

    expect(summary).toContain("to <code>&#96;&lt;b&gt;&#96; &#124; https&#58;//x</code>");
    expect(summary).toContain("<code>pings @someone &lt;/code&gt; &#42;&#42;now&#42;&#42;</code>");
    expect(summary).toContain(`<code>${"&amp;".repeat(100)}…</code>`);
  });

  it("describes a survivor whose report has no replacement", () => {
    const survivor = mutant("Survived", { replacement: undefined });

    expect(render(reportOf({ "src/a.ts": [survivor] }))).toContain(
      "changing <code>age &gt;= 18</code> made no test",
    );
  });

  it.each([
    ["a pull request", ON_LINE_2, 20],
    ["a run without a pull request", undefined, 200],
  ])("caps the list for %s", (_, changedLines, cap) => {
    const report = reportOf({
      "src/a.ts": Array.from({ length: cap + 3 }, () => mutant("Survived")),
    });
    const summary = render(report, { changedLines });

    expect(summary.match(/\*\*Strengthen\*\*/g)).toHaveLength(cap);
    expect(summary).toContain("…and 3 more in the HTML report.");
  });

  it("says that nothing relevant survives and counts the other mutants", () => {
    const report = reportOf({ "src/a.ts": [mutant("Survived")] });
    const summary = render(report, { changedLines: new Map(), baseline: report });

    expect(summary).toContain("Nothing relevant survives in the files Stryker mutates.");
    expect(summary).toContain("Other undetected mutants, not linked to this pull request: 1.");
    expect(summary).not.toContain("No baseline");
    expect(summary).not.toContain("These are suggestions");
  });

  it("warns on a pull request when there was no baseline to compare with", () => {
    const report = reportOf({ "src/a.ts": [] });

    expect(render(report, { changedLines: new Map() })).toContain("No baseline from main");
    expect(render(report)).not.toContain("No baseline from main");
  });

  it("says so when every mutant was detected on main", () => {
    expect(render(reportOf({ "src/a.ts": [mutant("Killed")] }))).toContain(
      "No undetected mutants.",
    );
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

  function write(name, content) {
    const file = path.join(directory, name);
    writeFileSync(file, typeof content === "string" ? content : JSON.stringify(content));
    return file;
  }

  function run(...args) {
    const script = path.resolve(import.meta.dirname, "mutation-summary.mjs");
    const env = { COMMIT_SHA: "abc123" };
    return spawnSync(process.execPath, [script, ...args], { encoding: "utf8", env });
  }

  const diff = "--- a/src/a.ts\n+++ b/src/a.ts\n@@ -2 +2 @@\n-old\n+new\n";

  it("prints every undetected mutant without a diff", () => {
    const { status, stdout } = run(
      write("mutation.json", reportOf({ "src/a.ts": [mutant("Survived")] })),
    );

    expect(status).toBe(0);
    expect(stdout).toContain("at abc123");
    expect(stdout).toContain("**Strengthen** line 2");
  });

  it.each([
    ["true", diff],
    ["false", ""],
  ])("writes the report and relevant=%s as outputs for a pull request", (relevant, diffText) => {
    const output = write("output", "earlier=1\n");
    const { status, stdout } = run(
      write("mutation.json", reportOf({ "src/a.ts": [mutant("Survived")] })),
      "--diff",
      write("pr.diff", diffText),
      "--baseline",
      path.join(directory, "missing.json"),
      "--output",
      output,
    );

    expect(status).toBe(0);
    expect(stdout).toContain("No baseline from main was available");
    const [, flag, delimiter, body] = readFileSync(output, "utf8").match(
      /^earlier=1\nrelevant=(\w+)\nreport<<(\S+)\n([\s\S]*)\n\2\n$/,
    );
    expect(flag).toBe(relevant);
    expect(delimiter).toHaveLength(36);
    expect(`${body}\n`).toBe(stdout);
  });

  it("succeeds with a note when the report is missing", () => {
    const { status, stdout } = run(path.join(directory, "mutation.json"));

    expect(status).toBe(0);
    expect(stdout).toContain("No mutation report was written");
  });

  it("fails when the report is not valid JSON", () => {
    expect(run(write("mutation.json", "{")).status).not.toBe(0);
  });
});
