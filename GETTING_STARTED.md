# Getting started

This file is the install script. Humans follow it in order. Agents follow the **Agent contract**, then the same steps. When this file and `README.md` disagree, this file wins for how to run the app.

The board is a local, read-only personal Azure DevOps view. It serves at **http://localhost:10001/**. The token never goes to the browser. Do not use `npm` or `yarn`. Do not give secrets a `VITE_` prefix. Do not commit `.env`.

Commands below are **bash / zsh** and **PowerShell 7+ (`pwsh`)**. `pnpm`, `node`, `corepack`, and `git` are the same in both once they are on `PATH`. Only copy, env load, and the port check differ.

## Agent contract

You are setting this repo up so the user can open the board. Do every step you can without them. Stop only when a secret must come from them.

0. **Detect the user's shell before you run anything.** Look at the session, not the OS. Windows can be pwsh or Git Bash. macOS/Linux can be zsh, bash, or pwsh. Use the first signal that is present:
   - `$PSVersionTable` is set, or the parent process is `pwsh` / `powershell` → **pwsh**. Use the pwsh column.
   - `$SHELL` ends in `/zsh` or argv is `zsh` → **zsh**. Use the bash/zsh column.
   - `$SHELL` ends in `/bash` or argv is `bash` → **bash**. Use the bash/zsh column.
   - Cursor/VS Code integrated terminal: the profile name (`zsh`, `bash`, `PowerShell`).
   If it is still unclear, ask once: bash, zsh, or pwsh. Do not mix syntax in one command. Do not assume Windows means pwsh or that Unix means bash.
1. Work in this repository root. Do not assume a machine-specific path.
2. Install anything missing: Node **22**, then pnpm **12.26.0** (see `packageManager` in `package.json`).
3. Run `pnpm install`.
4. If `.env` does not exist, copy `.env.example` to `.env` (command table below). That file must contain empty `CLAUDE_ADO_PAT=` and `ADO_ORGANIZATION=` lines. Do not invent a token or an organization. Do not copy a token from the shell, chat, or another project.
5. Confirm `.env` is gitignored: `git check-ignore -q .env` (exit code 0 in both shells; pwsh: `$LASTEXITCODE -eq 0`). If it is not, stop and tell the user.
6. Load only the first unquoted `CLAUDE_ADO_PAT=` line and the first unquoted `ADO_ORGANIZATION=` line with the env-load snippet for that shell. Do not `source` / `.` / `dot-source` `.env`. Do not print, echo, `Write-Output`, or log the token. Confirm only that each value's length is greater than 0.
7. If either value is missing, **stop**. Tell the user to paste their Azure DevOps PAT after `CLAUDE_ADO_PAT=` and their Azure DevOps organization name after `ADO_ORGANIZATION=` (the `{org}` in `https://dev.azure.com/{org}`), then say when it is there. Do not open a prompt that will echo the token into the transcript if you can avoid it.
8. If anything already listens on TCP **10001**, stop and name that process. Do not steal the port. Use the port-check snippet for that shell.
9. Start with the token in **that process** environment (a stale exported / machine-level `CLAUDE_ADO_PAT` must not win). Use the start snippet for that shell. Do not run `pnpm dev` (that script is port 3000). Do not pick another port.
10. Wait until `http://localhost:10001/` answers. Tell the user that URL. You are done.

Vite 7 vs 8 mismatch noise and `__root.spec.ts` is not a route are non-fatal.

## Commands by shell

Same in both (after Node and pnpm are on `PATH`):

```
node -v
corepack enable
corepack prepare pnpm@12.26.0 --activate
pnpm -v
pnpm install
pnpm lint
pnpm typecheck
pnpm test
```

`node -v` must print `v22.x`. `pnpm -v` must print `12.26.0`.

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
| Node | 22 (developed on 22.22.3) |
| pnpm | 12.26.0 (`packageManager` in `package.json`) |

If Node 22 is missing, install it with what the machine already uses (`nvm`, `fnm`, `n`, Homebrew `node@22`, `winget install OpenJS.NodeJS.LTS`, or [nodejs.org](https://nodejs.org)). Then use Corepack for pnpm. Do not install pnpm with npm if Corepack can provide 12.26.0.

## Azure DevOps PAT and organization

The app reads **`CLAUDE_ADO_PAT`** and **`ADO_ORGANIZATION`** on the server. `ADO_ORGANIZATION` is the `{org}` in `https://dev.azure.com/{org}`.

Create a Personal Access Token in Azure DevOps: User settings → Personal access tokens → New token.

- Organization: the same Azure DevOps org you put in `ADO_ORGANIZATION` (or “All accessible organizations” if that is how you reach it)
- Expiration: your choice
- Scopes, minimum:
  - **Code (Read)** — pull requests and file snippets
  - **Work Items (Read)** — linked work items on those PRs
- Also needed for Settings teammate search: **Identity (Read)**
- Listing org projects uses the same token; if project list fails, add **Project and Team (Read)**

Do not grant write, vote, or work-item edit. This app does not write to Azure DevOps except a local roster file under `data/` (gitignored).

Put both values in `.env`:

```
CLAUDE_ADO_PAT=
ADO_ORGANIZATION=
```

Paste the PAT after the first `=`, and the organization name after the second. No quotes, no `VITE_` prefix, no other secrets on extra lines that are not `NAME=value`. Restart the dev server after either value changes.

If Azure DevOps rejects the token, the board says it needs Code (Read) and Work Items (Read) on that organization.

## Humans, same path

1. Install Node 22 and pnpm 12.26.0 as above.
2. `pnpm install`
3. Copy `.env.example` to `.env` (table above). Paste your PAT after `CLAUDE_ADO_PAT=` and your Azure DevOps organization name after `ADO_ORGANIZATION=`.
4. Start with the start snippet for your shell.
5. Open http://localhost:10001/
