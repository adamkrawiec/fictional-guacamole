#!/usr/bin/env bash
# Before Claude runs `git commit`: pnpm lint:fix, pnpm typecheck, pnpm test, in the checkout being committed.
# Blocks the commit if any of them fails, or if lint:fix changed files (they need re-staging).
input=$(cat)
cmd=$(printf '%s' "$input" | jq -r '.tool_input.command // empty')
cwd=$(printf '%s' "$input" | jq -r '.cwd // empty')

# Same command-position matching as block-terraform.sh, then `git [global options] commit`.
prefix='(^|[;&|(`])[[:space:]]*(([A-Za-z_][A-Za-z0-9_]*=[^[:space:]]*|sudo|exec|time|nohup|command|env|xargs)[[:space:]]+)*([^[:space:];&|]*/)?'
git_commit='git([[:space:]]+-[^[:space:]]+([[:space:]]+[^-[:space:];&|][^[:space:];&|]*)?)*[[:space:]]+commit'
suffix='([[:space:];&|)`]|$)'
if ! printf '%s' "$cmd" | grep -Eq "${prefix}${git_commit}${suffix}"; then
  exit 0
fi

cd "${cwd:-${CLAUDE_PROJECT_DIR:-.}}" || exit 0
# A command that starts with `cd <dir> &&` commits in <dir> (e.g. a worktree), so check that checkout instead.
cd_dir=$(printf '%s' "$cmd" | sed -nE 's/^[[:space:]]*cd[[:space:]]+("([^"]+)"|([^[:space:];&|]+))[[:space:]]*&&.*/\2\3/p')
if [ -n "$cd_dir" ]; then
  cd "$cd_dir" || exit 0
fi
cd "$(git rev-parse --show-toplevel 2>/dev/null || pwd)" || exit 0

# Only changes to app code or root config need the checks (not e.g. .claude/ or docs).
if ! git status --porcelain | cut -c4- | grep -Eq '^(apps/|package\.json|pnpm-lock\.yaml|pnpm-workspace\.yaml|biome\.json|tsconfig)'; then
  exit 0
fi

# Use the Node version from .nvmrc when nvm has it; the default PATH may find an older Node first.
if [ -f .nvmrc ]; then
  nvm_bin="$HOME/.nvm/versions/node/$(tr -d '[:space:]' < .nvmrc)/bin"
  [ -x "$nvm_bin/node" ] && PATH="$nvm_bin:$PATH"
fi

run() {
  local name=$1
  shift
  local out
  if ! out=$("$@" 2>&1); then
    {
      echo "Blocked commit: \`$name\` failed in $(pwd). Fix it, then commit again."
      echo "--- last lines of output ---"
      printf '%s\n' "$out" | tail -n 60
    } >&2
    exit 2
  fi
}

before=$(git diff | git hash-object --stdin)
run "pnpm lint:fix" pnpm lint:fix
after=$(git diff | git hash-object --stdin)

# The root typecheck/test scripts run `pnpm -r ...`; calling that directly avoids a nested pnpm, which fails
# when corepack's pnpm differs from packageManager.
run "pnpm typecheck" pnpm -r typecheck
run "pnpm test" pnpm -r test

if [ "$before" != "$after" ]; then
  {
    echo "Blocked commit: typecheck and tests passed, but \`pnpm lint:fix\` changed these files:"
    git diff --name-only
    echo "Review the changes, \`git add\` them, then commit again."
  } >&2
  exit 2
fi

exit 0
