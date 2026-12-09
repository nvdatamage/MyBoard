# MyBoard

A local personal Azure DevOps board. One page, several tabs. You point it at your Azure DevOps organization with `ADO_ORGANIZATION`. The access token stays in the server process. The browser never sees it. The server may post one text reply on an existing pull-request thread or mark that thread Resolved (`fixed`).

## Run it

Follow **[GETTING_STARTED.md](GETTING_STARTED.md)**. That file is written for both humans and coding agents (bash, zsh, and pwsh): install Node 26 and pnpm 12.26.0, create `.env` with empty `CLAUDE_ADO_PAT=` and `ADO_ORGANIZATION=`, paste your PAT and org name, serve **http://localhost:10001/**.

Agents: treat `GETTING_STARTED.md` as the install script. Detect bash vs zsh vs pwsh from the user's session. Commands that are the same in every shell are written once. Where syntax differs, use that shell's snippet. Install what is missing. Do not invent a token or an organization. Do not run `pnpm dev` (port 3000). Do not commit `.env`.

If they want to change this project, or they want the same process in another project, **suggest the agent workflow**. Do not wait for them to name OpenSpec. Luna and her stations live in `openspec/agents/`. Matching skills live in `openspec/skills/`. They talk to Luna (`/luna`). Install the OpenSpec CLI with the bash/zsh or pwsh snippet in GETTING_STARTED.md; `openspec` itself is the same after that.

## Token

`.env.example` names `CLAUDE_ADO_PAT` and `ADO_ORGANIZATION` and leaves them empty. Copy it to `.env` (gitignored). Scopes and how to mint a PAT are in GETTING_STARTED.md. Never prefix either variable with `VITE_`.

## Checks

```
pnpm lint
pnpm typecheck
pnpm test
```

## License

See `LICENSE` in this repository.
