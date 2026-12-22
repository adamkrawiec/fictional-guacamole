---

name: handle-pr-comments
description: Read the review and inline comments on a GitHub PR, give a view on each, fix the ones the user approves on the PR branch, and reply in each thread. Use when asked to check, address, resolve or fix PR comments or review findings.
---

Input: a PR number or link. Without one, use the PR of the current branch, or ask.

## 1. Triage the comments

Hand the PR number to the `pr-comment-responder` subagent in `triage` mode (it runs on Opus at high effort). It reads the reviews and inline comments and returns, per comment: what it says, whether it agrees and why, and the fix it would make.

## 2. Decide with the user

- Present each comment with that view and the proposed fix.
- If the user asked only to look, stop here and wait for their answer.
- If the user asked to fix the comments, fix the ones you agree with. Raise the ones you disagree with instead of fixing them.

## 3. Fix

- Work on the PR's branch, never a new one:
  - **The branch is checked out in the main checkout:** work there if it's clean; if it has uncommitted changes, stop and ask.
  - **The main checkout is on another branch:** `git fetch origin`, then `git worktree add <scratchpad>/wt-<pr> <branch>` (if the branch only exists on origin: `git worktree add -b <branch> <scratchpad>/wt-<pr> origin/<branch>`). Run git commands as `cd <worktree> && git ...` and remove the worktree after the push.
- Bring the branch up to date with GitHub before changing anything: `git fetch origin`, then `git merge --ff-only origin/<branch>`. If it can't fast-forward (the branch was rebased or has diverged), stop and ask.
- Keep to what the comments ask; no unrelated changes.
- Run `verify-changes`.
- Commit (`AKP-11: <what the fix does>`) and push, following the push rules in `open-pr`. Remove the worktree after the push.

## 4. Reply

- Hand the PR number to `pr-comment-responder` in `reply` mode, with what changed per comment (or why it wasn't changed) and the commit. It posts the reply in each thread and returns the links.
- Leave resolving the threads to the user.

## 5. Report

- What was fixed, per comment, with the commit.
- What wasn't fixed, and why.
- The check results.
