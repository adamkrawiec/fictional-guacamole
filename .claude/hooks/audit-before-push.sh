#!/usr/bin/env bash
# Before Claude runs `git push`: pnpm audit --audit-level=moderate, the same check as CI (audit.yml).
# Blocks the push if the audit reports a moderate or higher vulnerability.
input=$(cat)
cmd=$(printf '%s' "$input" | jq -r '.tool_input.command // empty')
cwd=$(printf '%s' "$input" | jq -r '.cwd // empty')

# Same command-position matching as verify-before-commit.sh, for `git [global options] push`.
prefix='(^|[;&|(`])[[:space:]]*(([A-Za-z_][A-Za-z0-9_]*=[^[:space:]]*|sudo|exec|time|nohup|command|env|xargs)[[:space:]]+)*([^[:space:];&|]*/)?'
git_push='git([[:space:]]+-[^[:space:]]+([[:space:]]+[^-[:space:];&|][^[:space:];&|]*)?)*[[:space:]]+push'
suffix='([[:space:];&|)`]|$)'
if ! printf '%s' "$cmd" | grep -Eq "${prefix}${git_push}${suffix}"; then
  exit 0
fi

cd "${cwd:-${CLAUDE_PROJECT_DIR:-.}}" || exit 0
# A command that starts with `cd <dir> &&` pushes from <dir>, so audit that checkout instead.
cd_dir=$(printf '%s' "$cmd" | sed -nE 's/^[[:space:]]*cd[[:space:]]+("([^"]+)"|([^[:space:];&|]+))[[:space:]]*&&.*/\2\3/p')
if [ -n "$cd_dir" ]; then
  cd "$cd_dir" || exit 0
fi

if ! out=$(pnpm audit --audit-level=moderate 2>&1); then
  {
    echo "Blocked push: \`pnpm audit --audit-level=moderate\` found vulnerabilities (CI's audit job would fail too)."
    echo "Fix or update the affected dependencies, then push again."
    echo "--- last lines of output ---"
    printf '%s\n' "$out" | tail -n 60
  } >&2
  exit 2
fi

exit 0
