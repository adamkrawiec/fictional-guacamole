---

name: write-ticket
description: Write a Linear ticket for this project - problem, scope, acceptance criteria, out of scope, related tickets. Use when asked to add, create or write a ticket or a follow-up ticket.
---

## Before writing

- Search Linear (`list_issues` with a query) for an existing ticket on the same thing. Update or link it instead of creating a duplicate.
- Read the code involved, so the ticket names real files, functions and current behaviour.

## Ticket

- Team `Akprivate`, project `fictional-guacamole`.
- Title: short, says what changes.
- Description:
  - **The problem or goal:** what's wrong or missing today, with file paths.
  - **Scope:** what to change, in sections when there are several parts.
  - **Out of scope / possible follow-ups:** what this ticket deliberately leaves out.
  - **Acceptance criteria:** checkable statements, e.g. "the list request has `status=overdue`", "API tests pass".
  - Decisions the user still has to make, and risks (new dependencies, infra, CI) that the plan must raise.
- Link related tickets (`relatedTo`), e.g. the ticket or PR the follow-up came from.
- Status `Backlog`, unless the user asks to start the work; then follow `ticket-to-pr`.

## Report

Reply with the identifier, the link and a one-line summary. Don't start work unless asked.
