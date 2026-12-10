# Getting started

This file is the install script. Humans follow it in order. Agents follow the **Agent contract**, then the same steps. When this file and `README.md` disagree, this file wins for how to run the app.

The board is a local personal Azure DevOps view. It serves at **http://localhost:10001/**. The token never goes to the browser. The server may post one text reply on an existing pull-request thread or mark that thread Resolved (`fixed`). Do not use `npm` or `yarn`. Do not give secrets a `VITE_` prefix. Do not commit `.env`.

Commands below are **bash / zsh** and **PowerShell 7+ (`pwsh`)**. `pnpm`, `node`, `git`, and `openspec` (once installed) are the same in both once they are on `PATH`. Copy, env load, the port check, and the pnpm and OpenSpec standalone installers differ.

## Agent contract

You are setting this repo up so the user can open the board. Do every step you can without them. Stop only when a secret must come from them.

0. **Detect the user's shell before you run anything.** Look at the session, not the OS. Windows can be pwsh or Git Bash. macOS/Linux can be zsh, bash, or pwsh. Use the first signal that is present:
   - `$PSVersionTable` is set, or the parent process is `pwsh` / `powershell` → **pwsh**. Use the pwsh column.
   - `$SHELL` ends in `/zsh` or argv is `zsh` → **zsh**. Use the bash/zsh column.
   - `$SHELL` ends in `/bash` or argv is `bash` → **bash**. Use the bash/zsh column.
   - Cursor/VS Code integrated terminal: the profile name (`zsh`, `bash`, `PowerShell`).
   If it is still unclear, ask once: bash, zsh, or pwsh. Do not mix syntax in one command. Do not assume Windows means pwsh or that Unix means bash.
1. Work in this repository root. Do not assume a machine-specific path.
2. Install anything missing: Node **26**, then pnpm **12.26.0** (see `packageManager` in `package.json`).
3. Run `pnpm install`.
4. If `.env` does not exist, copy `.env.example` to `.env` (command table below). That file must contain empty `CLAUDE_ADO_PAT=` and `ADO_ORGANIZATION=` lines. Do not invent a token or an organization. Do not copy a token from the shell, chat, or another project.
5. Confirm `.env` is gitignored: `git check-ignore -q .env` (exit code 0 in both shells; pwsh: `$LASTEXITCODE -eq 0`). If it is not, stop and tell the user.
6. Load only the first unquoted `CLAUDE_ADO_PAT=` line and the first unquoted `ADO_ORGANIZATION=` line with the env-load snippet for that shell. Do not `source` / `.` / `dot-source` `.env`. Do not print, echo, `Write-Output`, or log the token. Confirm only that each value's length is greater than 0.
7. If either value is missing, **stop**. Tell the user to paste their Azure DevOps PAT after `CLAUDE_ADO_PAT=` and their Azure DevOps organization name after `ADO_ORGANIZATION=` (the `{org}` in `https://dev.azure.com/{org}`), then say when it is there. Do not open a prompt that will echo the token into the transcript if you can avoid it.
8. If anything already listens on TCP **10001**, stop and name that process. Do not steal the port. Use the port-check snippet for that shell.
9. Start with the token in **that process** environment (a stale exported / machine-level `CLAUDE_ADO_PAT` must not win). Use the start snippet for that shell. Do not run `pnpm dev` (that script is port 3000). Do not pick another port.
10. Wait until `http://localhost:10001/` answers. Tell the user that URL.
11. Tell them to open **Settings** (the gear), confirm they appear as **Me** on the team list (the PAT and org are working), then search for and add the people they want on this board's team. That list is a local store for their user and this app. It is not their Azure DevOps team(s) and does not have to match them. Do not pick names for them. See **Your team on this board**. You are done.

Vite 7 vs 8 mismatch noise and `__root.spec.ts` is not a route are non-fatal.

## Commands by shell

Same in both (after Node and pnpm are on `PATH`):

```
node -v
pnpm -v
pnpm install
pnpm lint
pnpm typecheck
pnpm test
```

`node -v` must print `v26.x`. `pnpm -v` must print `12.26.0`.

### Install pnpm 12.26.0

Do not install pnpm with npm. Use the standalone installer.

bash / zsh:

```bash
curl -fsSL https://get.pnpm.io/install.sh | env PNPM_VERSION=12.26.0 sh -
```

pwsh:

```powershell
$env:PNPM_VERSION = '12.26.0'
Invoke-WebRequest https://get.pnpm.io/install.ps1 -UseBasicParsing | Invoke-Expression
```

If the installer prints a PATH line, run that line in the **same** shell, then `pnpm -v` again. Do not edit shell startup files.

### Copy `.env`

bash / zsh:

```bash
cp .env.example .env
```

pwsh:

```powershell
Copy-Item .env.example .env
```

### Load env without printing the token

bash / zsh:

```bash
pat_line=$(grep -m1 '^CLAUDE_ADO_PAT=' .env || true)
token=${pat_line#CLAUDE_ADO_PAT=}
org_line=$(grep -m1 '^ADO_ORGANIZATION=' .env || true)
org=${org_line#ADO_ORGANIZATION=}
# use ${#token} and ${#org} only; never echo "$token"
```

pwsh:

```powershell
$patLine = Get-Content -Path .env | Where-Object { $_ -like 'CLAUDE_ADO_PAT=*' } | Select-Object -First 1
$token = if ($null -eq $patLine) { '' } else { $patLine.Substring('CLAUDE_ADO_PAT='.Length) }
$orgLine = Get-Content -Path .env | Where-Object { $_ -like 'ADO_ORGANIZATION=*' } | Select-Object -First 1
$org = if ($null -eq $orgLine) { '' } else { $orgLine.Substring('ADO_ORGANIZATION='.Length) }
# use $token.Length and $org.Length only; never Write-Output $token
```

### Port 10001 in use?

bash / zsh (macOS or Linux):

```bash
lsof -nP -iTCP:10001 -sTCP:LISTEN
```

pwsh on Windows:

```powershell
Get-NetTCPConnection -LocalPort 10001 -State Listen -ErrorAction SilentlyContinue
```

pwsh on macOS or Linux: use the `lsof` line, not `Get-NetTCPConnection`.

### Start on 10001

bash / zsh:

```bash
CLAUDE_ADO_PAT="$token" ADO_ORGANIZATION="$org" pnpm exec vite dev --port 10001 --strictPort --force
```

pwsh:

```powershell
$env:CLAUDE_ADO_PAT = $token
$env:ADO_ORGANIZATION = $org
pnpm exec vite dev --port 10001 --strictPort --force
```

Run that start command in a background job so the terminal is not blocked. Keep `$token` / `"$token"` out of logs.

## Versions

| Tool | Version |
|---|---|
| Node | 26 (developed on 26.15.0) |
| pnpm | 12.26.0 (`packageManager` in `package.json`) |

If Node 26 is missing, install it with what the machine already uses (`nvm`, `fnm`, `n`, Homebrew `brew install node` (`node@26` is an alias), `winget install --id OpenJS.NodeJS.LTS --exact`, or [nodejs.org](https://nodejs.org)). Homebrew and winget may lag 26.15.0; use nvm, fnm, n, or nodejs.org when that security release is required. Official Linux binaries may need libatomic. Do not install pnpm with npm.

## Azure DevOps PAT and organization

The app reads **`CLAUDE_ADO_PAT`** and **`ADO_ORGANIZATION`** on the server. `ADO_ORGANIZATION` is the `{org}` in `https://dev.azure.com/{org}`.

Create a Personal Access Token in Azure DevOps: User settings → Personal access tokens → New token.

- Organization: the same Azure DevOps org you put in `ADO_ORGANIZATION` (or “All accessible organizations” if that is how you reach it)
- Expiration: your choice
- Scopes, minimum:
  - **Code (Read)** — pull requests and file snippets
  - **Work Items (Read)** — linked work items on those PRs
  - **Pull Request Threads (Read & Write)** — reply on an existing thread and mark it Resolved
  - **Build (Read)** — Wounded pipelines
- Also needed for Settings teammate search: **Identity (Read)** and **Graph (Read)**
- Listing org projects uses the same token; if project list fails, add **Project and Team (Read)**

Put both values in `.env`:

```
CLAUDE_ADO_PAT=
ADO_ORGANIZATION=
```

Paste the PAT after the first `=`, and the organization name after the second. No quotes, no `VITE_` prefix, no other secrets on extra lines that are not `NAME=value`. Restart the dev server after either value changes.

If Azure DevOps rejects the token, the board says it needs Code (Read) and Work Items (Read) on that organization.

## Your team on this board

Once **http://localhost:10001/** is up, open **Settings** (the gear in the header). You should see yourself on the team list, labeled **Me**. That is how you know the PAT and organization are working.

Then search for people in that org and add anyone you want on this board's team. This list is a local store for your user and this app. It is not your Azure DevOps team(s) and it does not have to match them. You can add people in any combination and change the list later. Ready to merge and Review code use it.

## Agent workflow (this project and others)

Coding agents: if the person is going to change this board, or they want this process in another repo, **suggest it**. Do not wait for them to name OpenSpec or Luna.

This repo ships Luna (the orchestrator) and her stations in `openspec/agents/` and the skills they use in `openspec/skills/`. Day-to-day work is `/luna`: propose, explore, apply, verify, update, sync, archive. The person talks only to Luna.

`openspec` commands (`openspec --version`, `openspec init`, `openspec list`, and the rest) are the same in bash, zsh, and pwsh. Only the standalone installer and any PATH line it prints differ.

### OpenSpec CLI

Same in both:

```
openspec --version
```

If that fails, install the standalone CLI.

bash / zsh:

```bash
curl -fsSL https://openspec.dev/cli/install.sh | sh
```

pwsh:

```powershell
irm https://openspec.dev/cli/install.ps1 | iex
```

If the installer prints a PATH line, run that line in the **same** shell, then `openspec --version` again. Do not edit shell startup files.

npm only if they ask or the standalone installer fails, and only when `node --version` is `v22.20.0` or newer (same in both):

```
npm install -g @fission-ai/openspec@latest
```

To use the workflow in another project: copy this repo's `openspec/agents/` and `openspec/skills/` (or point the agent at them), install the CLI as above, and follow `openspec/skills/openspec-project`. This project's schema is `my-workflow`.

## Humans, same path

1. Install Node 26 and pnpm 12.26.0 as above.
2. `pnpm install`
3. Copy `.env.example` to `.env` (table above). Paste your PAT after `CLAUDE_ADO_PAT=` and your Azure DevOps organization name after `ADO_ORGANIZATION=`.
4. Start with the start snippet for your shell.
5. Open http://localhost:10001/
6. Open Settings (the gear). Confirm you appear as **Me**.
7. Search for and add the people you want on this board's team. That list is local to this app, not your Azure DevOps team(s). See **Your team on this board**.
