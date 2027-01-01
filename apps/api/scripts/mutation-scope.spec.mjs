import { describe, expect, it } from "vitest";
import { at, mutant, reportOf, SOURCE } from "./mutation-report.fixture.mjs";
import { parseChangedLines, selectMutants } from "./mutation-scope.mjs";

function diffOf(...lines) {
  return `${lines.join("\n")}\n`;
}

function changed(file, start, end = start) {
  return new Map([[file, [{ start, end }]]]);
}

describe("parseChangedLines", () => {
  it("returns the added and changed lines of every hunk, per file", () => {
    const diff = diffOf(
      "diff --git a/src/a.ts b/src/a.ts",
      "--- a/src/a.ts",
      "+++ b/src/a.ts",
      "@@ -3 +3 @@ function a() {",
      "-old",
      "+new",
      "@@ -10,0 +11,2 @@",
      "+one",
      "+two",
      "diff --git a/src/b.ts b/src/b.ts",
      "new file mode 100644",
      "--- /dev/null",
      "+++ b/src/b.ts",
      "@@ -0,0 +1,2 @@",
      "+one",
      "+two",
    );

    expect(parseChangedLines(diff)).toEqual(
      new Map([
        [
          "src/a.ts",
          [
            { start: 3, end: 3 },
            { start: 11, end: 12 },
          ],
        ],
        ["src/b.ts", [{ start: 1, end: 2 }]],
      ]),
    );
  });

  it("ignores removed lines and deleted files", () => {
    const diff = diffOf(
      "--- a/src/a.ts",
      "+++ b/src/a.ts",
      "@@ -3,2 +2,0 @@",
      "-one",
      "-two",
      "--- a/src/b.ts",
      "+++ /dev/null",
      "@@ -1 +0,0 @@",
      "-one",
    );

    expect(parseChangedLines(diff)).toEqual(new Map());
  });

  it("lists an edited rename under its new name and a pure rename not at all", () => {
    const diff = diffOf(
      "diff --git a/src/old.ts b/src/new.ts",
      "similarity index 90%",
      "rename from src/old.ts",
      "rename to src/new.ts",
      "--- a/src/old.ts",
      "+++ b/src/new.ts",
      "@@ -5 +5 @@",
      "-old",
      "+new",
      "diff --git a/src/c.ts b/src/d.ts",
      "similarity index 100%",
      "rename from src/c.ts",
      "rename to src/d.ts",
    );

    expect(parseChangedLines(diff)).toEqual(changed("src/new.ts", 5));
  });

  it("is not fooled by changed code that looks like a diff header", () => {
    const diff = diffOf(
      "--- a/src/a.ts",
      "+++ b/src/a.ts",
      "@@ -1 +1,2 @@",
      "--- a/src/x.ts",
      "+++ b/src/fake.ts",
      "+@@ -1 +1 @@",
      "\\ No newline at end of file",
      "@@ -9 +10 @@",
      "-old",
      "+new",
    );

    expect(parseChangedLines(diff)).toEqual(
      new Map([
        [
          "src/a.ts",
          [
            { start: 1, end: 2 },
            { start: 10, end: 10 },
          ],
        ],
      ]),
    );
  });
});

describe("selectMutants", () => {
  it("selects undetected mutants that overlap a changed line and counts the rest", () => {
    const report = reportOf({
      "src/a.ts": [
        mutant("Survived", { id: "on the line" }),
        mutant("Survived", { id: "around the line", ...at(1, 30, 3, 2) }),
        mutant("NoCoverage", { id: "elsewhere", ...at(5, 10, 5, 17) }),
        mutant("Killed", { id: "killed" }),
        mutant("Timeout", { id: "timeout" }),
        mutant("RuntimeError", { id: "error" }),
      ],
      "src/b.ts": [mutant("Survived", { id: "other file" })],
    });

    const selection = selectMutants({ report, changedLines: changed("src/a.ts", 2) });

    expect(selection.mutants.map(({ id }) => id)).toEqual(["around the line", "on the line"]);
    expect(selection.otherCount).toBe(2);
  });

  it("selects everything undetected when there are no changed lines to compare with", () => {
    const report = reportOf({
      "src/b.ts": [mutant("Survived", { id: "b" })],
      "src/a.ts": [mutant("Killed"), mutant("NoCoverage", { id: "a" })],
    });

    const selection = selectMutants({ report });

    expect(selection.mutants.map(({ id }) => id)).toEqual(["a", "b"]);
    expect(selection).toMatchObject({ otherCount: 0, isPullRequest: false });
  });

  it("selects nothing for a pull request without changed lines", () => {
    const report = reportOf({ "src/a.ts": [mutant("Survived")] });

    const selection = selectMutants({ report, changedLines: new Map() });

    expect(selection).toMatchObject({ mutants: [], otherCount: 1, isPullRequest: true });
  });

  describe("compared with the main baseline", () => {
    const tests = { "src/a.spec.ts": { 7: "isAdult > accepts 18" } };

    function select(baselineMutants, reportMutant, source) {
      return selectMutants({
        report: reportOf({ "src/a.ts": [reportMutant] }, { source }),
        baseline: reportOf({ "src/a.ts": baselineMutants }, { tests }),
        changedLines: new Map(),
      });
    }

    it.each(["Survived", "NoCoverage"])(
      "selects a mutant that was killed and is now %s, with the test that killed it",
      (status) => {
        const { mutants } = select([mutant("Killed", { killedBy: ["7"] })], mutant(status));

        expect(mutants).toHaveLength(1);
        expect(mutants[0].killedOnMainBy).toEqual([
          { file: "src/a.spec.ts", name: "isAdult > accepts 18" },
        ]);
      },
    );

    it("treats a mutant that timed out before as detected", () => {
      expect(select([mutant("Timeout")], mutant("Survived")).mutants).toHaveLength(1);
    });

    it("finds the same mutant after its lines moved", () => {
      const moved = mutant("Survived", at(4, 10, 4, 19));
      const { mutants } = select([mutant("Killed")], moved, `// one\n// two\n${SOURCE}`);

      expect(mutants).toHaveLength(1);
    });

    it.each([
      ["already survived", [mutant("Survived")]],
      ["has no match", []],
      ["was killed in one place and survived in another", [mutant("Killed"), mutant("Survived")]],
      ["is a different change", [mutant("Killed", { replacement: "age < 18" })]],
    ])("only counts a survivor that %s", (_, baselineMutants) => {
      const selection = select(baselineMutants, mutant("Survived"));

      expect(selection.mutants).toEqual([]);
      expect(selection.otherCount).toBe(1);
    });

    it("leaves out a mutant that now ends in an error", () => {
      const selection = select([mutant("Killed")], mutant("RuntimeError"));

      expect(selection).toMatchObject({ mutants: [], otherCount: 0 });
    });
  });

  it("resolves the covering tests and skips unknown ones", () => {
    const report = reportOf(
      { "src/a.ts": [mutant("Survived", { coveredBy: ["3", "gone"] })] },
      { tests: { "src/a.spec.ts": { 3: "isAdult > accepts 20" } } },
    );

    expect(selectMutants({ report }).mutants[0].coveringTests).toEqual([
      { file: "src/a.spec.ts", name: "isAdult > accepts 20" },
    ]);
  });

  it("keeps only the outermost of nested mutants without coverage", () => {
    const report = reportOf({
      "src/a.ts": [
        mutant("NoCoverage", { id: "inner" }),
        mutant("NoCoverage", { id: "outer", ...at(1, 30, 3, 2) }),
        mutant("NoCoverage", { id: "outer again", ...at(1, 30, 3, 2) }),
        mutant("Survived", { id: "survivor" }),
      ],
    });

    expect(selectMutants({ report }).mutants.map(({ id }) => id)).toEqual(["outer", "survivor"]);
  });

  it("keeps a selected inner mutant when the outer one is not selected", () => {
    const inner = mutant("NoCoverage", { id: "inner" });
    const outer = mutant("NoCoverage", { id: "outer", ...at(1, 30, 3, 2) });
    const selection = selectMutants({
      report: reportOf({ "src/a.ts": [inner, outer] }),
      baseline: reportOf({ "src/a.ts": [mutant("Killed"), outer] }),
      changedLines: new Map(),
    });

    expect(selection.mutants.map(({ id }) => id)).toEqual(["inner"]);
  });
});
