# Design

## Context

See proposal.md - Why. This checkout still runs v22.22.3 with bundled Corepack 0.34.6. `package.json` has `packageManager` `pnpm@12.26.0` and no `engines`. `@types/node` is `^24.10.1`. There is no `.nvmrc`, Volta, Docker, or CI. GETTING_STARTED is the install script and wins over README. Constitution forbids npm/yarn for the app; the OpenSpec CLI npm fallback stays at `node --version` `v22.20.0` or newer. Direct deps already allow Node 26 (Vite, Nitro, Vitest, pnpm). Node 26 dropped the bundled `corepack` executable (gone from the dist starting with 25). `node:sqlite` on 26 is Stability 1.2; `DatabaseSync` remains a documentation-only alias for `Database` (DEP0210). Official Linux binaries since 25 link against libatomic.

Schedule sources (2026-12-09): Node 26 Lithium Active LTS since 2026-10-28; newest 26 in nodejs.org dist index is v26.15.0 (`lts: "Lithium"`, security: true). Node 24 and 22 are Maintenance LTS. Homebrew `node` / `node@26` and winget `OpenJS.NodeJS.LTS` were observed at 26.14.0; `OpenJS.NodeJS` tracks Current.

## Goals / Non-Goals

**Goals:**

- One install contract: Node 26 line, pnpm 12.26.0, GETTING_STARTED canonical
- Bootstrap pnpm without Corepack and without npm
- Engines and `.nvmrc` so package managers and nvm/fnm see the line
- Types and suite proven on a Node 26 binary, including roster sqlite tests

**Non-Goals:**

- Changing board behavior, constitution text, or `DatabaseSync` to `Database`
- Bumping pnpm, adding CI or Docker, editing archived changes or `start-myboard`
- Switching this Mac's default `node` as a required product outcome (the suite must still run under a 26 binary during apply)

## Decisions

1. **Floor `>=26.13.0 <27`, developed-on 26.15.0.** Lithium LTS starts at 26.13.0. The security release is 26.15.0 (`.nvmrc` and the Versions table). Homebrew/winget at 26.14.0 still satisfy engines. Rejected: `>=26.15.0 <27` (breaks those bottles until they catch up). Rejected: Node 22 or 24 so Corepack stays bundled (not the highest LTS).

2. **Standalone pnpm 12.26.0, not Corepack-via-npm.** Node 26 has no `corepack` binary. Installing Corepack with npm would restore the old two commands and use npm for toolchain setup, against the constitution's "pnpm only" for this app. `packageManager` stays the pin of record.

   bash / zsh:

   ```bash
   curl -fsSL https://get.pnpm.io/install.sh | env PNPM_VERSION=12.26.0 sh -
   ```

   pwsh:

   ```powershell
   $env:PNPM_VERSION = '12.26.0'
   Invoke-WebRequest https://get.pnpm.io/install.ps1 -UseBasicParsing | Invoke-Expression
   ```

   If the installer prints a PATH line, run that line in the same shell, then `pnpm -v` again. Do not edit shell startup files. Do not label shared `pnpm` / `node` fences as bash.

3. **GETTING_STARTED install ids.** `nvm` / `fnm` / `n` / nodejs.org when the machine already uses them or when 26.15.0 is required. Homebrew: `brew install node` (`node@26` is an alias; do not document `node@22`). Windows: `winget install --id OpenJS.NodeJS.LTS --exact` (not `OpenJS.NodeJS`, which tracks Current). Say Homebrew and winget may lag the security patch. Agent contract step 2 and the shared command block drop `corepack enable` / `corepack prepare`. `node -v` must print `v26.x`. `pnpm -v` must print `12.26.0`.

4. **`engines` plus `.nvmrc`.** Docs-only would leave Node 22 installable. `engines.node` is `>=26.13.0 <27`. `.nvmrc` is `26.15.0` (developed-on pin, not the floor).

5. **Keep `DatabaseSync`.** Rename is a types-only churn unless `@types/node@26` drops the alias. If typecheck fails on the alias, that is a Jet finding, not a product rename in this design.

6. **Proof on Node 26.** Apply must run `pnpm lint`, `pnpm typecheck`, and `pnpm test` with `node -v` printing `v26.x` (nvm/fnm/n or a downloaded binary). Recording that version in the apply notes is enough; changing the operator's default Node is optional.

## Risks / Trade-offs

- [Homebrew/winget lag] → Floor 26.13.0; docs say nodejs.org for 26.15.0. Do not claim `brew install node` always yields 26.15.0.
- [`@types/node@26` drops `DatabaseSync`] → Typecheck on 26 is the gate; switch the import only if the alias is gone.
- [SQLite defensive mode default on 26] → Roster only owns `data/team.sqlite`; `team-store.spec.ts` is the check.
- [Linux official tarball needs libatomic] → One GETTING_STARTED sentence for official Linux binaries; this machine is macOS.
- [Stale patch in `.nvmrc`] → Engines stay a range. Update `.nvmrc` only when this change is applied, not on every later security release unless the user asks.
- [Apply on Node 22] → Tasks require a 26 binary; do not treat a green suite on 22 as proof.
- [Pre-existing typecheck] → `pnpm typecheck` may exit 2 on `board-page.spec.ts` `close` and `client.ts` `organization`. That pair is known debt. Lint and test on v26.15.0 are the Node 26 proof. Do not patch those files in this change.

## Migration Plan

1. Install Node 26 (`v26.x`), then pnpm 12.26.0 via the standalone installer.
2. `pnpm install` under that Node (lock refresh for `@types/node@^26`).
3. Run lint, typecheck, test; record `node -v`.
4. Rollback: restore Node 22 docs and drop `engines` / `.nvmrc`; the board itself has no data migration.

## Open Questions

None. Floor, engines vs docs, and pnpm bootstrap were decided before this file.
