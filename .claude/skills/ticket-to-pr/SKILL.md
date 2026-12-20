---

name: ticket-to-pr
description: Take a Linear ticket (e.g. AKP-11) all the way to an open, reviewed GitHub PR. Use when asked to start, work on, pick up, implement or "do" a ticket.
model: opus
---

Input: a Linear ticket identifier, e.g. `AKP-11`. If none is given, ask for one.

Run the steps in order. Each skill says when to stop and ask; stop there too. Do not skip verification.

Models: planning runs in the `ticket-planner` subagent (Sonnet), the PR review in the `pr-reviewer` subagent (Sonnet), coding in this session on Opus. Typing `/ticket-to-pr` switches to Opus only for that turn; once the flow stops to ask the user, the next turn runs on the session model again, so `/model opus` is the reliable way.

1. **Start** - follow `start-ticket`: read the ticket, plan, create the branch, move the ticket to `In Progress`.
2. **Implement**
   - Follow `backend-work` for `apps/api` and `frontend-work` for `apps/web`. A ticket touching both: say so in the plan.
   - Stay inside the ticket's scope. Note unrelated problems for the PR description instead of fixing them.
   - Add or update tests for the behaviour the ticket describes.
   - Follow CLAUDE.md (no comments unless asked, local environment notes).
3. **Verify** - follow `verify-changes` for the apps you touched.
4. **Open the PR** - follow `open-pr`: commit, push, PR, ticket to `In Review`, hand the PR to the `pr-reviewer` subagent.
5. **Report back**
   - Reply with the PR link, a one-line summary, and the reviewer's verdict with its must-fix findings. Mention anything that needs a human decision.
   - Do not fix review findings automatically; the user decides. When asked to fix them, follow `handle-pr-comments`.
