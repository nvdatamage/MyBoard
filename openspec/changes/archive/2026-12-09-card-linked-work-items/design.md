# Design

## Context

See proposal.md. `CommentCard` and `PullRequestCard` both render `WorkItems`. That component lists every `card.workItems` entry in array order. `System.WorkItemType` is a free string (`Bug`, `User Story`, `Feature`, `Task`, and process-template extras). `board-shell` currently requires listing each item. `agent-metadata` paste still lists each item and stays that way. Ranking is domain logic, so it lives in `src/modules/board-policy`.

## Goals / Non-Goals

**Goals:**

- One pure helper returns the rows the card should show and the hidden count.
- `WorkItems` only renders that result. It does not rank.
- Overflow is a third text row `...{X} more` with no Work label and no click-to-expand.

**Non-Goals:**

- Mutating `card.workItems`, sorting paste, fetching fewer items, the comment dialog, `.copy-meta`.

## Decisions

1. Helper `displayedWorkItems(items)` returns `{ items, hiddenCount }`. Sort by type rank, stable within a rank. If `length <= 3`, return all sorted items and `hiddenCount = 0`. If `length > 3`, return the first two of the sorted list and `hiddenCount = length - 2`.
2. Rank keys, case-insensitive trim: `feature` → 0; `user story` and `story` → 1; `bug` → 2; `task` → 3; anything else → 4. Product Backlog Item is not treated as a story unless a later change says so.
3. Overflow markup is a full-width row under the two shown items (grid-column 1 / -1 or a sibling class). Copy is exactly `...` + X + ` more` with no extra words.
4. Tests: unit cases for the three user examples plus 0, 1, 2, 4, unknown-type rank, and User Story vs Story. `work-items.spec.ts` asserts the overflow string. Paste tests still expect every item.

Alternatives set aside: ranking only in the Solid component (domain logic in the client); dropping items in the mapper (would shrink paste); making `...N more` expand.

## Risks / Trade-offs

- [A process template uses Product Backlog Item instead of User Story] → Ranked as unknown (after Task). Call that out if a board uses PBI as the story type.
- [`.work` is a 3-column grid] → Overflow is not a work item; give it a class so it does not sit in the type/id columns.
- [`copy-agent-context` also edits board CSS] → This change touches `.work` / overflow only, not `.copy-meta`.

## Migration Plan

No stored data. The next board load shows the ranked, capped list.

## Open Questions

None. Type matching, unknown types, stable ties, paste, and overflow copy follow Cristo’s recommended package.
