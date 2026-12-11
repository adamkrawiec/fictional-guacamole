# Project

This is a simple project based on Node JS.
it is composed of two apps:
- backend, in apps/api
- frontend, in apps/web
  Backend is using express and TS.
  Hosted in AWS, deployed using terraform and github actions as CI/CD.
  Docker image built and hosted on ECR used for deploys.
  Backend is a standard JSON REST API.

Frontend is built using react.

Skip comments unless asked to add some.

## Local environment

- **Node:** use the version in `.nvmrc`. If `node -v` shows v14, the shell picked up an old Node from `/usr/local/bin`; put the matching `~/.nvm/versions/node/<version>/bin` first on `PATH` for your commands.
- **pnpm:** corepack's pnpm can differ from `packageManager` in `package.json`. Scripts that call `pnpm` inside them (e.g. the web `build`) then fail with `ERR_PNPM_BAD_PM_VERSION`; run their steps directly instead (e.g. the typecheck, then `npx vite build` in `apps/web`).
- **Never run `tsc -b` in `apps/web`:** it creates an untracked `tsconfig.tsbuildinfo`. Use `pnpm --filter @guacamole/web typecheck`.
- **GitHub CLI:** a SessionStart hook (`.claude/hooks/gh-account.sh`) makes `gh` in Claude's commands use the `adamkrawiec` account, which can write to this repo. If `gh` still fails with "must be a collaborator", prefix the command with `GH_TOKEN="$(gh auth token -u adamkrawiec)"`. Never run `gh auth switch`: it changes the account for the whole machine.
- **Worktrees:** when the main checkout is busy, work in a git worktree in the session scratchpad. Run git commands for it as `cd <worktree> && git ...` (the commit and push hooks check that directory), and remove the worktree as soon as the branch is pushed.
