import { existsSync, readFileSync } from "node:fs";

const MAX_SURVIVORS = 200;
const MAX_REPLACEMENT_LENGTH = 80;

const STATUSES = [
  ["Killed", "Killed"],
  ["Timeout", "Timed out"],
  ["Survived", "Survived"],
  ["NoCoverage", "No coverage"],
  ["CompileError", "Compile errors"],
  ["RuntimeError", "Runtime errors"],
  ["Ignored", "Ignored"],
  ["Pending", "Pending"],
];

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
};

function code(text) {
  return `<code>${text.replace(/[&<>|`*_[\]\\$~]/g, (char) => HTML_ENTITIES[char])}</code>`;
}

function shorten(text) {
  const line = text.replace(/\s+/g, " ").trim();
  return line.length > MAX_REPLACEMENT_LENGTH ? `${line.slice(0, MAX_REPLACEMENT_LENGTH)}…` : line;
}

function percentage(detected, total) {
  return total === 0 ? "n/a" : `${((detected / total) * 100).toFixed(2)}%`;
}

function listMutants(report) {
  return Object.entries(report.files).flatMap(([file, { mutants }]) =>
    mutants.map((mutant) => ({ ...mutant, file })),
  );
}

function renderSurvivors(survivors) {
  if (survivors.length === 0) {
    return ["No surviving mutants."];
  }

  const sorted = survivors.toSorted(
    (a, b) =>
      a.file.localeCompare(b.file) ||
      a.location.start.line - b.location.start.line ||
      a.location.start.column - b.location.start.column,
  );
  const rows = sorted
    .slice(0, MAX_SURVIVORS)
    .map(({ file, location, mutatorName, replacement }) => {
      const change = replacement === undefined ? "" : code(shorten(replacement));
      return `| ${code(`${file}:${location.start.line}`)} | ${mutatorName} | ${change} |`;
    });
  const hidden = sorted.length - rows.length;

  return [
    "| Location | Mutator | Replaced with |",
    "| -- | -- | -- |",
    ...rows,
    ...(hidden > 0 ? ["", `…and ${hidden} more in the HTML report.`] : []),
  ];
}

export function renderSummary(report) {
  const mutants = listMutants(report);
  const count = (status) => mutants.filter((mutant) => mutant.status === status).length;
  const detected = count("Killed") + count("Timeout");
  const covered = detected + count("Survived");
  const valid = covered + count("NoCoverage");

  return [
    "## Mutation testing",
    "",
    `**Score: ${percentage(detected, valid)}** (${percentage(detected, covered)} of covered code)`,
    "",
    "| Status | Mutants |",
    "| -- | -- |",
    ...STATUSES.map(([status, label]) => [label, count(status)])
      .filter(([, total]) => total > 0)
      .map(([label, total]) => `| ${label} | ${total} |`),
    "",
    "### Surviving mutants",
    "",
    ...renderSurvivors(mutants.filter((mutant) => mutant.status === "Survived")),
    "",
  ].join("\n");
}

if (import.meta.main) {
  const reportPath = process.argv[2];
  if (!reportPath) {
    throw new Error("Usage: node mutation-summary.mjs <path to mutation.json>");
  }
  console.log(
    existsSync(reportPath)
      ? renderSummary(JSON.parse(readFileSync(reportPath, "utf8")))
      : "No mutation report was written, see the Stryker step.",
  );
}
