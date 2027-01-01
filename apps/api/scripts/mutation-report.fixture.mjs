export const SOURCE = [
  "export function isAdult(age) {",
  "  return age >= 18;",
  "}",
  "export function isSame(a, b) {",
  "  return a === b;",
  "}",
].join("\n");

export function mutant(status, overrides = {}) {
  return {
    id: "1",
    status,
    mutatorName: "EqualityOperator",
    replacement: "age > 18",
    location: { start: { line: 2, column: 10 }, end: { line: 2, column: 19 } },
    coveredBy: [],
    killedBy: [],
    ...overrides,
  };
}

export function at(startLine, startColumn, endLine, endColumn) {
  return {
    location: {
      start: { line: startLine, column: startColumn },
      end: { line: endLine, column: endColumn },
    },
  };
}

export function reportOf(mutantsByFile, { source = SOURCE, tests = {} } = {}) {
  return {
    files: Object.fromEntries(
      Object.entries(mutantsByFile).map(([file, mutants]) => [file, { source, mutants }]),
    ),
    testFiles: Object.fromEntries(
      Object.entries(tests).map(([file, names]) => [
        file,
        { tests: Object.entries(names).map(([id, name]) => ({ id, name })) },
      ]),
    ),
  };
}
