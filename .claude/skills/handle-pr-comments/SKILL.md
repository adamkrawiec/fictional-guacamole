---

name: handle-pr-comments
description: Read the review and inline comments on a GitHub PR, give a view on each, fix the ones the user approves on the PR branch, and reply in each thread. Use when asked to check, address, resolve or fix PR comments or review findings.
---

Input: a PR number or link. Without one, use the PR of the current branch, or ask.

## 1. Read the comments

- Reviews: `gh pr view <n> --json reviews,comments`.
- Inline comments, with their ids, files and lines: `gh api repos/{owner}/{repo}/pulls/<n>/comments`.
- Skip threads that already have a reply saying they were handled.
- Read the code each comment points at before judging it.

## 2. Decide with the user

- For each comment: what it says in one line, whether you agree and why, and the fix you'd make.
- If the user asked only to look, stop here and wait for their answer.
- If the user asked to fix the comments, fix the ones you agree with. Raise the ones you disagree with instead of fixing them.

## 3. Fix

- Work on the PR's branch. If the main checkout is busy, use a worktree (see `start-ticket`).
- Keep to what the comments ask; no unrelated changes.
- Run `verify-changes`.
- Commit (`AKP-11: <what the fix does>`) and push, following the push rules in `open-pr`. Remove the worktree after the push.

## 4. Reply

- Reply in each thread with what changed and the commit: `gh api -X POST repos/{owner}/{repo}/pulls/<n>/comments/<id>/replies -F body=@<file>`. Write each reply to a file first (the pre-push hook note in `open-pr`).
- Leave resolving the threads to the user.

## 5. Report

- What was fixed, per comment, with the commit.
- What wasn't fixed, and why.
- The check results.
