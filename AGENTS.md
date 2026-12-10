# MyBoard agent instructions

## Writing code

`constitution.md` is the source of truth for stack, architecture, and coding rules.

`/worktree-subagents` is the default way all application code is written in this repo. This applies to Grok and to every other agent.

Code means source, tests, schemas, package manifests, lockfiles, and build or tool config.

- From the shared checkout the user opened, do not write that code. Spawn a subagent with `isolation: "worktree"` and give it the full task. Do not set a separate `cwd` on that spawn. Tell the child it is already in its worktree and must edit there.
- From inside that isolated worktree, write the code there. Do not spawn another worktree for the same change.
- Application code is written from an isolated worktree.
- Do not retype the child's edits into the shared checkout. Leave them in the worktree until they are applied back.
- Do not `git push` from a code-writing subagent.
- A direct instruction from the user to edit the current checkout overrides this.

When the `worktree-subagents` skill is available, follow it for the spawn checklist. Reading, searching, planning, and answering stay in the current session.

## User-config copies

If `openspec/SYNC.md` exists, follow it when copying or editing `openspec/skills` or `openspec/agents`. It is local (gitignored). Absence means skip it.

## Files and tests

- Filenames are kebab-case. Example: `hello-world.spec.ts`.
- Test files are `*.spec.ts`.
- A test file sits next to the source it tests.
