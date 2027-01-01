const UNDETECTED = ["Survived", "NoCoverage"];
const DETECTED = ["Killed", "Timeout"];

export function parseChangedLines(diff) {
  const changedLines = new Map();
  let file;
  let remaining = 0;

  for (const line of diff.split("\n")) {
    if (remaining > 0) {
      if (!line.startsWith("\\")) {
        remaining -= 1;
      }
      continue;
    }

    const target = line.match(/^\+\+\+ b\/([^\t]+)/);
    if (target) {
      file = target[1];
      continue;
    }

    const hunk = line.match(/^@@ -\d+(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/);
    if (hunk) {
      const removed = Number(hunk[1] ?? 1);
      const start = Number(hunk[2]);
      const added = Number(hunk[3] ?? 1);
      remaining = removed + added;
      if (added > 0) {
        const ranges = changedLines.get(file) ?? [];
        changedLines.set(file, [...ranges, { start, end: start + added - 1 }]);
      }
    }
  }

  return changedLines;
}

export function listMutants(report) {
  return Object.entries(report.files).flatMap(([file, { source, mutants }]) => {
    const lines = source.split("\n");
    return mutants.map((mutant) => ({ ...mutant, file, lines }));
  });
}

function identityOf({ file, lines, location: { start, end }, mutatorName, replacement }) {
  const code = lines.slice(start.line - 1, end.line).join("\n");
  return JSON.stringify([file, mutatorName, replacement, code, start.column, end.column]);
}

function testsById(report) {
  return new Map(
    Object.entries(report.testFiles ?? {}).flatMap(([file, { tests }]) =>
      tests.map(({ id, name }) => [id, { file, name }]),
    ),
  );
}

function resolveTests(ids, tests) {
  return (ids ?? []).map((id) => tests.get(id)).filter(Boolean);
}

function findLostKills(baseline) {
  const tests = testsById(baseline);
  const byIdentity = Map.groupBy(listMutants(baseline), identityOf);

  return (mutant) => {
    const matches = byIdentity.get(identityOf(mutant)) ?? [];
    if (matches.length === 0 || !matches.every(({ status }) => DETECTED.includes(status))) {
      return undefined;
    }
    return matches.flatMap(({ killedBy }) => resolveTests(killedBy, tests));
  };
}

function isOnChangedLine({ file, location: { start, end } }, changedLines) {
  return (changedLines.get(file) ?? []).some(
    (range) => range.start <= end.line && start.line <= range.end,
  );
}

function isBefore(a, b) {
  return a.line < b.line || (a.line === b.line && a.column <= b.column);
}

function encloses(outer, inner) {
  return (
    outer.file === inner.file &&
    isBefore(outer.location.start, inner.location.start) &&
    isBefore(inner.location.end, outer.location.end)
  );
}

function keepOutermostUncovered(mutants) {
  const uncovered = mutants.filter(({ status }) => status === "NoCoverage");

  return mutants.filter((mutant) => {
    if (mutant.status !== "NoCoverage") {
      return true;
    }
    const position = uncovered.indexOf(mutant);
    return !uncovered.some(
      (other, index) =>
        other !== mutant &&
        encloses(other, mutant) &&
        (!encloses(mutant, other) || index < position),
    );
  });
}

function byPosition(a, b) {
  return (
    a.file.localeCompare(b.file) ||
    a.location.start.line - b.location.start.line ||
    a.location.start.column - b.location.start.column
  );
}

export function selectMutants({ report, baseline, changedLines }) {
  const tests = testsById(report);
  const lostKills = baseline && changedLines ? findLostKills(baseline) : () => undefined;
  const undetected = listMutants(report)
    .filter(({ status }) => UNDETECTED.includes(status))
    .map((mutant) => ({
      ...mutant,
      coveringTests: resolveTests(mutant.coveredBy, tests),
      killedOnMainBy: lostKills(mutant),
    }));
  const selected = changedLines
    ? undetected.filter((mutant) => mutant.killedOnMainBy || isOnChangedLine(mutant, changedLines))
    : undetected;

  return {
    mutants: keepOutermostUncovered(selected).toSorted(byPosition),
    otherCount: undetected.length - selected.length,
    isPullRequest: Boolean(changedLines),
    hasBaseline: Boolean(baseline),
  };
}
