#!/usr/bin/env bash
# Before Claude runs `git commit`: pnpm lint:fix, pnpm typecheck, pnpm test.
# Blocks the commit if any of them fails, or if lint:fix changed files (they need re-staging).
cmd=$(jq -r '.tool_input.command // empty')

# Same command-position matching as block-terraform.sh, then `git [global options] commit`.
prefix='(^|[;&|(`])[[:space:]]*(([A-Za-z_][A-Za-z0-9_]*=[^[:space:]]*|sudo|exec|time|nohup|command|env|xargs)[[:space:]]+)*([^[:space:];&|]*/)?'
git_commit='git([[:space:]]+-[^[:space:]]+([[:space:]]+[^-[:space:];&|][^[:space:];&|]*)?)*[[:space:]]+commit'
suffix='([[:space:];&|)`]|$)'
if ! printf '%s' "$cmd" | grep -Eq "${prefix}${git_commit}${suffix}"; then
  exit 0
fi

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

run() {
  local name=$1
  shift
  local out
  if ! out=$("$@" 2>&1); then
    {
      echo "Blocked commit: \`$name\` failed. Fix it, then commit again."
      echo "--- last lines of output ---"
      printf '%s\n' "$out" | tail -n 60
    } >&2
    exit 2
  fi
}

before=$(git diff | git hash-object --stdin)
run "pnpm lint:fix" pnpm lint:fix
after=$(git diff | git hash-object --stdin)

run "pnpm typecheck" pnpm typecheck
run "pnpm test" pnpm test

if [ "$before" != "$after" ]; then
  {
    echo "Blocked commit: typecheck and tests passed, but \`pnpm lint:fix\` changed these files:"
    git diff --name-only
    echo "Review the changes, \`git add\` them, then commit again."
  } >&2
  exit 2
fi

exit 0
