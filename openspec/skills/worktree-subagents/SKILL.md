---
name: worktree-subagents
description: >
  Default way all code is written. Use before writing or editing source,
  tests, schemas, migrations, manifests, lockfiles, or build and tool config,
  including when the user runs /worktree-subagents, asks for subagents,
  worktrees, or parallel agents, or when spawning a subagent that will edit
  code. The shared checkout is not where that code is written.
---

# Worktree subagents

Code is written by a subagent with `isolation: "worktree"`, not in the shared checkout.

Code means source, tests, schemas, migrations, package manifests, lockfiles, and build or tool config. Reading, searching, planning, and answering stay in the current session.

If this session is already the worker inside an isolated worktree, write the code in that worktree. Do not spawn another worktree for the same change.

Otherwise, before any code edit:

1. Pick the child model for this task. A model the user named wins. Otherwise a narrow or mechanical edit (a new control, a move, a rename, a restyle) uses a lighter model at low effort. Medium is the ceiling for that edit. Design judgment, security care, or a wide refactor can use a stronger model, and high is the ceiling unless the user asked for more. Do not pick a fast variant. On Cursor, pass a listed slug such as `cursor-grok-4.6-low`. On Grok, pass a listed model id; effort is part of that id when the tool lists it, and there is no separate effort argument when it does not. Say the choice and why in one line. OpenSpec stations use Luna's Model and effort table, not this step.
2. Spawn with `isolation: "worktree"` and `model` set to that choice. Do not set `cwd`. The prompt must contain the full task and tell the child it is already in its worktree and must edit there. If this session's spawn tool has no `model` field, say the choice and spawn without it. A rejected `model` is not a reason to skip the worktree. This step is not the OpenSpec line: Luna already has the thread worktree, and a new isolation worktree would drop it.
3. Leave the child's edits in that worktree until they are applied back. Do not retype them into the shared checkout. On the OpenSpec line the apply-back is Luna's merge, and only when that thread's process has concluded. She then removes that thread's worktree.

A direct user instruction to edit the current checkout overrides this.

On the OpenSpec line, Luna owns create and remove. A thread gets one worktree, created before the first writer, and every later station on that thread is spawned with `cwd` set to that path. A new `isolation: worktree` is a new thread, not the next station. Threads may run at the same time even when they touch the same files. She lands a worktree back only when that thread's process has concluded, then she removes that thread's path. Stations do not remove it while they still need it.

Outside that line, each writing task still gets its own `isolation: worktree`. After those edits are applied back, the parent removes that isolation worktree. Do not remove the shared checkout. If remove fails, report the path and the error.

Subagents do not publish to Azure DevOps or `git push`. They return a report; the parent runs `ado-publish-gate`.
