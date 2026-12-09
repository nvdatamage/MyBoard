# Tasks

## 1. Install contract

- [x] 1.1 Rewrite GETTING_STARTED so Node is 26 (developed on 26.15.0), `node -v` must print `v26.x`, Homebrew is `brew install node` (`node@26` alias), Windows is `winget install --id OpenJS.NodeJS.LTS --exact`, and nvm/fnm/n/nodejs.org are listed for the security release. Drop every Corepack step. Document the standalone pnpm 12.26.0 installer (`PNPM_VERSION=12.26.0`) for bash/zsh and pwsh, then a PATH line in the same shell. Keep the OpenSpec npm fallback at `v22.20.0` or newer. Note Homebrew/winget may lag 26.15.0, and official Linux binaries may need libatomic. Verify the Versions table, agent contract step 2, the shared command block, and the humans step 1 no longer mention Node 22 or `corepack`.

- [x] 1.2 Change README's one Node 22 sentence to Node 26 and pnpm 12.26.0 without copying the install script. Verify README still points at GETTING_STARTED and no longer says Node 22.

## 2. Engine pin and types

- [x] 2.1 Set `package.json` `engines.node` to `>=26.13.0 <27` and add `.nvmrc` containing `26.15.0`. Verify those two files and that `packageManager` is still `pnpm@12.26.0`.

- [x] 2.2 Bump `@types/node` to `^26` and refresh `pnpm-lock.yaml` under Node 26. Keep `import { DatabaseSync } from "node:sqlite"` unless that typecheck fails. Verify `pnpm typecheck` on `v26.x` and that `src/server/roster/team-store.ts` still uses `DatabaseSync` if the alias exists.

## 3. Proof on Node 26

- [x] 3.1 With `node -v` printing `v26.x` and `pnpm -v` printing `12.26.0`, run `pnpm lint`, `pnpm typecheck`, and `pnpm test`. Verify lint and test exit 0 (including roster sqlite specs) on **v26.15.0**. Typecheck may still exit 2 on the known pre-existing pair (`board-page.spec.ts` `close` on `HTMLElement`; `client.ts` `organization` `string | undefined`). Do not patch those files. Do not treat a Node 22 run as done. Do not edit other change directories, constitution.md, or `start-myboard`.
