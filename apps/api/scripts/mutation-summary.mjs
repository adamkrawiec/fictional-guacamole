import { randomUUID } from "node:crypto";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { listMutants, parseChangedLines, selectMutants } from "./mutation-scope.mjs";

const MAX_PULL_REQUEST_MUTANTS = 20;
const MAX_MUTANTS = 200;
const MAX_TESTS = 3;
const MAX_CODE_LENGTH = 80;
const MAX_TEST_NAME_LENGTH = 100;
const CONTEXT_LENGTH = 20;

const STATUSES = [
  ["Killed", "killed"],
  ["Timeout", "timed out"],
  ["Survived", "survived"],
  ["NoCoverage", "no coverage"],
  ["CompileError", "compile errors"],
  ["RuntimeError", "runtime errors"],
  ["Ignored", "ignored"],
  ["Pending", "pending"],
];

const BOTH_OUTCOMES =
  "test both outcomes, and for <code>&amp;&amp;</code> or <code>&#124;&#124;</code> change one operand at a time.";
const EXACT_NUMBER =
  "assert the exact number, with inputs where the two operators give different results.";
const SIDE_EFFECT = "assert the side effect of this code.";
const CONTENTS = "assert the contents, not just that the value exists.";

const HINTS = {
  ConditionalExpression: BOTH_OUTCOMES,
  LogicalOperator: BOTH_OUTCOMES,
  BooleanLiteral: BOTH_OUTCOMES,
  ArithmeticOperator: EXACT_NUMBER,
  AssignmentOperator: EXACT_NUMBER,
  BitwiseOperator: EXACT_NUMBER,
  UnaryOperator: EXACT_NUMBER,
  UpdateOperator: EXACT_NUMBER,
  StringLiteral: "assert the exact text.",
  BlockStatement: SIDE_EFFECT,
  CallExpression: SIDE_EFFECT,
  ArrowFunction: "assert what the function returns.",
  ArrayDeclaration: CONTENTS,
  ObjectLiteral: CONTENTS,
  OptionalChaining: "test with the value missing.",
  MethodExpression: "use an input where the two calls give different results.",
  Regex: "test an input that should match and one that shouldn't.",
};
const EQUALITY_HINT = "test one equal and one different value.";
const BOUNDARY_HINT = "assert the result exactly at the boundary.";
const DEFAULT_HINT = "assert the result that depends on this code.";

const HTML_ENTITIES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  "|": "&#124;",
  "`": "&#96;",
  "*": "&#42;",
  _: "&#95;",
  "[": "&#91;",
  "]": "&#93;",
  "\\": "&#92;",
  $: "&#36;",
  "~": "&#126;",
  ":": "&#58;",
};

function code(text) {
  return `<code>${text.replace(/[&<>|`*_[\]\\$~:]/g, (char) => HTML_ENTITIES[char])}</code>`;
}

function onOneLine(text) {
  return text.replace(/\s+/g, " ").trim();
}

function shorten(text, maxLength) {
  return text.length > maxLength ? `${text.slice(0, maxLength)}…` : text;
}

function commonStartLength(a, b) {
  let length = 0;
  while (length < a.length && length < b.length && a[length] === b[length]) {
    length += 1;
  }
  return length;
}

function shortenChange(original, replacement) {
  const start = Math.max(0, commonStartLength(original, replacement) - CONTEXT_LENGTH);
  const needsCut = Math.max(original.length, replacement.length) > MAX_CODE_LENGTH;
  return [original, replacement].map((text) =>
    needsCut && start > 0
      ? `…${shorten(text.slice(start), MAX_CODE_LENGTH)}`
      : shorten(text, MAX_CODE_LENGTH),
  );
}

function originalOf({ lines, location: { start, end } }) {
  const covered = lines.slice(start.line - 1, end.line);
  covered[covered.length - 1] = covered.at(-1).slice(0, end.column - 1);
  covered[0] = covered[0].slice(start.column - 1);
  return onOneLine(covered.join("\n"));
}

function hintFor(mutatorName, original, replacement) {
  if (mutatorName === "EqualityOperator") {
    const position = commonStartLength(original, replacement);
    const isEquality = original[position] === "!" || replacement[position] === "!";
    return isEquality ? EQUALITY_HINT : BOUNDARY_HINT;
  }
  return HINTS[mutatorName] ?? DEFAULT_HINT;
}

function renderTests(tests) {
  const shown = tests
    .slice(0, MAX_TESTS)
    .map(
      ({ file, name }) => `${code(file)} ${code(shorten(onOneLine(name), MAX_TEST_NAME_LENGTH))}`,
    )
    .join(", ");
  const hidden = tests.length - MAX_TESTS;
  return hidden > 0 ? `${shown} and ${hidden} more` : shown;
}

function renderCoverage(mutant) {
  if (mutant.coveringTests.length > 0) {
    return `Covered by: ${renderTests(mutant.coveringTests)}`;
  }
  return mutant.static
    ? "Runs when the module loads, so Stryker can't say which tests cover it. This result may come from an earlier run."
    : "No covering test recorded.";
}

function renderKilledOnMain({ killedOnMainBy }) {
  if (!killedOnMainBy) {
    return [];
  }
  return killedOnMainBy.length > 0
    ? [`  - Killed in the last main baseline by: ${renderTests(killedOnMainBy)}`]
    : ["  - Killed in the last main baseline."];
}

function renderMutant(mutant) {
  const line = mutant.location.start.line;
  const original = originalOf(mutant);

  if (mutant.status === "NoCoverage") {
    return [
      `- **Add a test** for line ${line}: no test in the mutation run reaches ${code(shorten(original, MAX_CODE_LENGTH))}.`,
      ...renderKilledOnMain(mutant),
    ];
  }

  const replacement = onOneLine(mutant.replacement ?? "");
  const [before, after] = shortenChange(original, replacement);
  const change = replacement ? `${code(before)} to ${code(after)}` : code(before);

  return [
    `- **Strengthen** line ${line}: changing ${change} made no test in the mutation run fail.`,
    ...renderKilledOnMain(mutant),
    `  - ${renderCoverage(mutant)}`,
    `  - Hint: ${hintFor(mutant.mutatorName, original, replacement)}`,
  ];
}

function renderMutants({ mutants, isPullRequest }) {
  if (mutants.length === 0) {
    return [
      isPullRequest
        ? "Nothing relevant survives in the files Stryker mutates."
        : "No undetected mutants.",
      "",
    ];
  }

  const shown = mutants.slice(0, isPullRequest ? MAX_PULL_REQUEST_MUTANTS : MAX_MUTANTS);
  const hidden = mutants.length - shown.length;
  const files = Map.groupBy(shown, ({ file }) => file);

  return [
    ...[...files].flatMap(([file, items]) => [
      `### ${code(file)}`,
      "",
      ...items.flatMap(renderMutant),
      "",
    ]),
    ...(hidden > 0 ? [`…and ${hidden} more in the HTML report.`, ""] : []),
  ];
}

function percentage(detected, total) {
  return total === 0 ? "n/a" : `${((detected / total) * 100).toFixed(2)}%`;
}

function renderScore(report, commit) {
  const mutants = listMutants(report);
  const count = (status) => mutants.filter((mutant) => mutant.status === status).length;
  const detected = count("Killed") + count("Timeout");
  const covered = detected + count("Survived");
  const valid = covered + count("NoCoverage");
  const counts = STATUSES.map(([status, label]) => [count(status), label])
    .filter(([total]) => total > 0)
    .map(([total, label]) => `${total} ${label}`);

  return [
    `**Score: ${percentage(detected, valid)}** (${percentage(detected, covered)} of covered code)${commit ? ` at ${commit}` : ""}`,
    "",
    counts.join(" · "),
    "",
  ];
}

function renderNotes({ mutants, otherCount, isPullRequest, hasBaseline }) {
  const notes = [];
  if (isPullRequest && !hasBaseline) {
    notes.push(
      "No baseline from main was available, so mutants that only a changed test lets through can't be identified.",
    );
  }
  if (otherCount > 0) {
    notes.push(`Other undetected mutants, not linked to this pull request: ${otherCount}.`);
  }
  if (mutants.length > 0) {
    notes.push(
      "These are suggestions: some mutants change nothing observable or wouldn't compile.",
      "Specs that need a database are not part of the mutation run, so they may already test what is listed here.",
    );
    if (isPullRequest) {
      notes.push("Line numbers are from this commit merged into the base branch.");
    }
  }
  return notes.map((note) => `- ${note}`);
}

function renderLinks({ runUrl, reportUrl }) {
  const links = [
    ...(runUrl ? [`[Workflow run](${runUrl})`] : []),
    ...(reportUrl ? [`[HTML report](${reportUrl}) (zip, kept for 14 days)`] : []),
  ];
  return links.length > 0 ? ["", links.join(" · ")] : [];
}

export function renderSummary({ report, selection, commit, runUrl, reportUrl }) {
  return [
    "## Mutation testing",
    "",
    ...renderScore(report, commit),
    ...renderMutants(selection),
    "---",
    "",
    ...renderNotes(selection),
    ...renderLinks({ runUrl, reportUrl }),
    "",
  ].join("\n");
}

function readJson(file) {
  return JSON.parse(readFileSync(file, "utf8"));
}

function writeOutputs(file, { summary, relevant }) {
  const delimiter = randomUUID();
  appendFileSync(file, `relevant=${relevant}\nreport<<${delimiter}\n${summary}\n${delimiter}\n`);
}

function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      diff: { type: "string" },
      baseline: { type: "string" },
      output: { type: "string" },
    },
  });
  const [reportPath] = positionals;
  if (!reportPath) {
    throw new Error(
      "Usage: node mutation-summary.mjs <mutation.json> [--diff] [--baseline] [--output]",
    );
  }
  if (!existsSync(reportPath)) {
    console.log("No mutation report was written, see the Stryker step.");
    return;
  }

  const report = readJson(reportPath);
  const selection = selectMutants({
    report,
    baseline:
      values.baseline && existsSync(values.baseline) ? readJson(values.baseline) : undefined,
    changedLines: values.diff ? parseChangedLines(readFileSync(values.diff, "utf8")) : undefined,
  });
  const summary = renderSummary({
    report,
    selection,
    commit: process.env.COMMIT_SHA,
    runUrl: process.env.RUN_URL,
    reportUrl: process.env.REPORT_URL,
  });

  console.log(summary);
  if (values.output) {
    writeOutputs(values.output, { summary, relevant: selection.mutants.length > 0 });
  }
}

if (import.meta.main) {
  main();
}
