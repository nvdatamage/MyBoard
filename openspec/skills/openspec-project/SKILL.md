---
name: openspec-project
description: >
  Install and use the OpenSpec CLI in a development project: install the
  openspec binary, run openspec init, fork the spec-driven schema to
  my-workflow. Use when the user wants OpenSpec in a repo, a custom schema
  or new workflow step in schema.yaml, or runs /openspec-project. Day-to-day
  propose, explore, apply, verify, update, sync, and archive go through /luna.
---

# OpenSpec in a development project

Follow this sheet in the project the user is building. Do not run it inside a clone of the OpenSpec source repo unless the user says that repo is the project.

The CLI is installed once per machine. Skills are installed once per machine. The schema is per project, and that is the file to edit when the workflow needs a new step.

Detect bash vs zsh vs pwsh from the user's session. `openspec …` is the same in every shell. Split snippets only for the standalone installer, PATH, and home-directory paths.

## 1. Install the CLI

Check first (same in both):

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

If the installer prints a PATH line, run that line in the same shell, then run `openspec --version` again. Stop and show the error if it still fails. Do not edit shell startup files.

Use npm only when the user asks for it or the standalone installer fails, and only when `node --version` is `v22.20.0` or newer (same in both):

```
npm install -g @fission-ai/openspec@latest
```

## 2. Initialize the project

From the project root (same in both):

```
openspec init --scope global --tools grok,claude
```

That writes the skill files to `~/.agents/skills/` and links them into `~/.grok/skills/` and `~/.claude/skills/`. It also creates `openspec/config.yaml`, `openspec/specs/`, and `openspec/changes/`.

Change `--tools` when the user names different tools. Use `--scope project` only when they want the skill files committed in the repo.

`--tools` skips the picker and removes old OpenSpec command files without asking. If the user has edited those files and wants to keep them, run `openspec init` with no flags and let them pick the tools.

Tell the user to restart Grok and Claude, then run `/luna` for propose, explore, apply, verify, update, sync, and archive. The installed set is the `openspec` router plus explore, propose, apply, update, sync, and archive. This machine's profile is custom and also includes verify, so `openspec update` keeps `openspec-verify-change`. There is no `openspec verify` subcommand. `/luna` is the entry for that work.

## 3. Start my-workflow

Do this once per project, after init. Skip it when `openspec schema which` already reports a project schema the user wants to keep.

```
openspec schema fork spec-driven my-workflow
```

That copies the built-in workflow to `openspec/schemas/my-workflow/schema.yaml` and `openspec/schemas/my-workflow/templates/`.

Set the project to use it. In `openspec/config.yaml`:

```yaml
schema: my-workflow
```

Then check it:

```
openspec schema validate my-workflow
openspec schema which my-workflow
```

`which` must say `Source: project` and show `openspec/schemas/my-workflow`. Commit the `openspec/` directory with the project. Leave the skills in the home directory uncommitted.

To reuse this same schema in another repo, copy `openspec/schemas/my-workflow/` into the OpenSpec data dir and set `schema: my-workflow` in that repo's `openspec/config.yaml`. A copy inside the project wins over the home copy.

bash / zsh: `~/.local/share/openspec/schemas/my-workflow`, or `$XDG_DATA_HOME/openspec/schemas/my-workflow` when that variable is set.

pwsh: the same `$HOME/.local/share/openspec/schemas/my-workflow` on macOS/Linux; on Windows, `$env:LOCALAPPDATA\openspec\schemas\my-workflow`, or `$env:XDG_DATA_HOME\openspec\schemas\my-workflow` when that variable is set.

## 4. Use it

Work happens in the project root.

| Intent | What to run |
|---|---|
| Plan, explore, implement, verify, update, sync, or archive | `/luna` |
| Check the plan files | `openspec validate` |
| See active changes | `openspec list` |
| See the schema in use | `openspec schema which` |

A new change follows `schema` in `openspec/config.yaml`. A change that already exists keeps the schema it started with.

## 5. Add or change a step

Edit `openspec/schemas/my-workflow/schema.yaml`. Each artifact is one step. `requires` lists the artifact ids that must exist first. Put the list in the order the files should be written.

For a new step:

1. Add an artifact entry with `id`, `generates`, `description`, `template`, `instruction`, and `requires`.
2. Add the matching file under `openspec/schemas/my-workflow/templates/`. Keep a `#` title on the first line of the template.
3. Run `openspec schema validate my-workflow`.

Numbered items such as `1.1` are checkbox lines inside `tasks.md`. Change those in the tasks artifact's `instruction` and `templates/tasks.md`. There is no nested step type.

Leave the installed `openspec-*` skill files alone. `openspec update` replaces them. New steps belong in `schema.yaml`.

Refresh skills after a CLI upgrade with `openspec update`, run from outside a project for the machine-wide copies, and inside a project that keeps its own skills.
