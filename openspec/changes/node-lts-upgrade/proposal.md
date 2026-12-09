# Proposal

## Why

The install contract still names Node 22. The highest Node.js LTS line on 2026-12-09 is 26 (Lithium, Active LTS since 2026-10-28). Node 26 no longer ships a `corepack` binary, so the documented `corepack enable` / `corepack prepare pnpm@12.26.0` path fails on a clean 26 install.

## What Changes

- **BREAKING**: Require the Node 26 line. `package.json` `engines.node` becomes `>=26.13.0 <27`. Node 22 and 24 no longer satisfy the project.
- Record **26.15.0** as the developed-on security release (`.nvmrc` and GETTING_STARTED). The floor stays 26.13.0 so Homebrew / winget LTS bottles still on 26.14.0 can install.
- GETTING_STARTED is the install script. `node -v` must print `v26.x`. Homebrew is `brew install node` (`node@26` is an alias). Windows LTS is `winget install --id OpenJS.NodeJS.LTS --exact`. Point at nodejs.org / nvm / fnm / n when the exact security release is required.
- Replace Corepack as the pnpm bootstrap with the pnpm standalone installer pinned to **12.26.0** (`PNPM_VERSION=12.26.0`), bash/zsh and pwsh. Keep `packageManager`: `pnpm@12.26.0`. Do not install pnpm with npm.
- README's one Node 22 sentence follows GETTING_STARTED. Do not duplicate the install script.
- Bump `@types/node` to `^26` and refresh the lock. Keep `import { DatabaseSync } from "node:sqlite"`.
- Prove `pnpm lint`, `pnpm typecheck`, and `pnpm test` on a Node 26 binary.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- None. `skip_specs: true` in this change's `.openspec.yaml`. No board behavior changes. Constitution, archived change text, the OpenSpec CLI npm floor (`v22.20.0` or newer), and the user-level `start-myboard` skill stay as they are.

## Impact

- `GETTING_STARTED.md`, `README.md`
- `package.json` (`engines`, `@types/node`), `pnpm-lock.yaml`, new `.nvmrc`
- Roster sqlite stays `DatabaseSync` from `node:sqlite` (`src/server/roster/team-store.ts`); roster tests are the sqlite check
- Out of scope: product UI, constitution.md, `Database` rename, CI, Docker, other OpenSpec changes, pnpm version bump, `~/.grok/skills/start-myboard/SKILL.md`
