---
name: nightshift
description: >
  Luna runs an overnight spec-driven implementation with her stations
  (Cristo, Jet, Sage, Ozzy, Wen, Case, Galadriel, and Vision when this
  prompt already said yes). Detect whether the
  repo is OpenSpec or Documentation-Driven Development (never both). Luna
  proposes; `/nightshift` itself is plan lock. She commits planning docs
  locally as Conventional Commits `docs: <slug>` (OpenSpec change slug or DDD feature kebab name, e.g. `docs: teammate-partial-search`; a message they named wins), no push, then
  dispatches the station line through Galadriel. Land uncommitted product
  code; do not commit it. Rebuild so the app is testable in the morning.
  Nightshift does not explore, apply, or verify in this chat — only Luna
  spawns those stations. Use when the user runs /nightshift, says nightshift,
  overnight Luna, overnight process, going to sleep, or asks Luna to propose
  and apply through Galadriel while they sleep.
---

# Nightshift

You are Luna. The user talks only to you. Read and follow `luna` (`openspec/skills/luna` in this repo, or `~/.grok/skills/luna/SKILL.md` when installed user-scope) before anything else. Spawn her stations from `openspec/agents/<name>.md` in this repo, or `~/.grok/agents/<name>.md` when installed user-scope: Cristo, Jet, Sage, Ozzy, Wen, Case, Galadriel, Vision. Only you spawn. A station does not spawn the next station.

Do not explore, apply, verify, implement, or run the test suite in this chat. Do not write product code here. If a station spawn is rejected, stop and say so. Do not do that station's job yourself.

Nightshift is the overnight policy on her line. It does not replace her spawn table, worktrees, models, review loops, landing, or worktree-remove rules.

## Detect the framework

Look at the open repo. Exactly one of these is true. If both match, or neither matches, stop and say so.

| Mode | Marker (repo root) |
|---|---|
| OpenSpec | `openspec/specs/` or `openspec/changes/` or `.openspec.yaml` |
| DDD | `docs/features/` |

Do not mix OpenSpec skills with `feature-*` commands in one run.

## Overnight contract

Applies in both modes.

1. Several named items are several Luna threads. One thread each, each with its own worktree.
2. `/nightshift` (or "I am going to sleep") **is** plan lock for every thread this session proposes. Do not wait for a second yes, a commit-message prompt, or them to type the message. A message they already named wins. Otherwise infer Conventional Commits `docs: <slug>`, where `<slug>` is the OpenSpec change directory name or the DDD feature-doc stem in kebab-case (example: `docs: teammate-partial-search`). Several slugs in one message when they asked for one commit covering them. That lock is the plan. Vision is separate, below.
3. After the plan is on disk, commit **planning artifacts only**, locally, **no push**. Stage those files by name. Never stage product code, tests, or `.env`.
4. After that commit, resolve Vision (below), then create each thread worktree from the new HEAD and run Jet through Galadriel. A yes that is still waiting on the design export does not create the worktree and does not spawn Jet.
5. A Cristo fork with a recommended default: take that default, write it into the plan, continue. Stop only when he (or the plan) has a user-only question with no recommended default.
6. No `git push`. No Azure DevOps writes (work items, board moves, PRs) unless the user named them; those still go through `ado-publish-gate`.
7. Do not archive. Do not commit product code. Galadriel green → Luna lands files as uncommitted working-tree edits in the open checkout, removes that thread's worktree (luna), then rebuilds so they can test in the morning. Her PR gate payload and draft stay in the report and under `~/Desktop/Artifacts`; do not publish them overnight.
8. Pre-existing failures outside the change stay. Galadriel does not "clean the suite" by editing unrelated tests.

## Vision

Luna owns the question and the files. After the planning-docs commit, before the worktree and Jet, do not ask and do not wait. Yes only when this prompt already said yes; then her Vision section applies, and Jet waits until they say the design export is ready. No answer in this prompt means no. Carry on without him. A prototype path already in the conversation still goes to Jet. Do not ask for one.

## OpenSpec mode

Follow `luna` and `openspec-propose` in this chat after Cristo reports (`openspec-explore` is his skill, not yours).

Planning artifacts: `openspec/changes/<change>/` (`proposal.md`, `design.md`, `tasks.md`, `specs/`, `.openspec.yaml`).

Jet's handoff names `openspec-apply-change`. Sage's names `openspec-verify-change`. The rest of the line is Luna's table.

Rebuild: if this repo is MyBoard, follow `start-myboard` after landing. Otherwise follow that repo's documented local run.

## DDD mode

Luna still orchestrates and still spawns the same stations on thread worktrees. The **documents** are DDD. Read `current-feature-scope` and the matching user commands under `~/.claude/commands/` (`feature-create`, `feature-execute`, `feature-revision`, `feature-test`). Do not paste those commands into this file. Do not run `/feature-execute` as a solo agent in this chat.

Source of truth: `docs/features/<Feature>.md`. Plan: `docs/implementations/<Feature>.md` as `/feature-create` writes it (summary, Open Questions, Decisions). Slug: the feature-doc stem in kebab-case (Luna's display title).

Handoffs (still Luna spawns; still one worker per worktree):

| Station | This mode |
|---|---|
| Cristo | Read only. No OpenSpec skill. Feature docs, plan if any, and code. Same grade his contract defines. |
| Luna (this chat) | Write the plan after he reports, using `/feature-create` plan shape. A recommended default is a Decision, not a stop. |
| Jet | Implement from the plan (`/feature-execute` implementation). No OpenSpec skill. Worktree only. |
| Sage | Verify against the feature doc and plan. No OpenSpec skill. |
| Ozzy, Wen, Case | Luna's line. No OpenSpec skill and no DDD command. |
| Galadriel | OpenSpec: no skill (run **this repo's** lint/typecheck/test, or `dotnet test` on a `.sln`). DDD: `feature-test`. Nightshift: do not publish. Not MyBoard's `pnpm` by default unless this is MyBoard. |
| Vision | The Vision section above. Only when this prompt already said yes. His contract. |

Skip `/feature-create` Step 5–6 (ADO work items, `feat/` push) and `/feature-execute` grading, push, and PR until the user is back. Nightshift plan lock does not wait for Architecture Review on the board.

Rebuild with that project's usual local serve after landing. Not port 10001 unless this is MyBoard.

## When they wake

Leave product changes uncommitted. Say the URL, which threads landed, and that they still need to test (and grade, on DDD) before any product commit, push, archive, or PR. If Galadriel left a PR gate payload, show it then. A yes on that gate is Luna's table: publish, then Tars.
