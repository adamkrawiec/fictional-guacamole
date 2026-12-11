#!/usr/bin/env bash
# At session start: make `gh` in Claude's Bash commands use the adamkrawiec account, which can write to
# this repo. Only this session is affected; the machine's active gh account stays as it is.
# CLAUDE_ENV_FILE runs before each Bash command, so it holds the command that reads the token, not the token.
[ -n "${CLAUDE_ENV_FILE:-}" ] || exit 0

if ! gh auth token -u adamkrawiec >/dev/null 2>&1; then
  echo "gh: the adamkrawiec account isn't logged in; run \`gh auth login\` to add it." >&2
  exit 0
fi

printf '%s\n' 'export GH_TOKEN="$(gh auth token -u adamkrawiec 2>/dev/null)"' >> "$CLAUDE_ENV_FILE"
exit 0
