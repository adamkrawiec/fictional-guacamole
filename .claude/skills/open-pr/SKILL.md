---

name: open-pr
description: Commit, push and open a GitHub PR for a ticket branch, move the Linear ticket to In Review, and hand the PR to the pr-reviewer. Use when asked to commit, push or open a PR, or after verify-changes in ticket-to-pr.
---

Run `verify-changes` first if it hasn't run on the current changes.

## 1. Commit

- Commit message starts with the ticket identifier: `AKP-11: <short summary>`.
- Commit only the files the ticket changed.

## 2. Push

- `git push -u origin <branch>`. In a worktree, commit and push as `cd <worktree> && git ...`, so the hooks check the worktree.
- Never push to `main`.
- Never force-push without the user's explicit go-ahead for that push. A branch the user rebased onto `main` needs one: ask first.
- The pre-push hook (`.claude/hooks/audit-before-push.sh`) runs `pnpm audit` and blocks the push on failure. It matches the text "git push" anywhere in a command, heredocs included, so never put that text in a PR body or comment passed inline.
- If you worked in a worktree, remove it right after the push: `git worktree remove <path>`.

## 3. Open the PR

- Base: `main`. Title: `AKP-11: <ticket title>`.
- If the repo has a PR template (`.github/pull_request_template.md` or `.github/PULL_REQUEST_TEMPLATE/`), use it. Otherwise the body has:
  - **Ticket** - link to the Linear issue.
  - **What changed** - a few bullets.
  - **Notes** - anything out of scope you noticed, open questions, how it was checked.
- Write the body to a file in the scratchpad and use `gh pr create --body-file <file>`, or the GitHub connector if `gh` is not available.
- If `gh` fails with "must be a collaborator", see the GitHub CLI note in CLAUDE.md.

## 4. Update Linear

- Move the ticket to `In Review`.
- Comment the PR link on the ticket.

## 5. Review

- Hand the PR to the `pr-reviewer` subagent with the PR number and the ticket identifier. Do not review it yourself.
- It posts its findings as a review on the PR and returns the verdict.
- Do not fix its findings automatically. List the must-fix ones in your report; the user decides.
