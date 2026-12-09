# Proposal

## Why

Every card lists every linked work item in fetch order. A PR with many links buries features under tasks. The board needs a shared display rule: type priority, at most three rows, and an overflow line when more than three exist.

## What Changes

- On every tab, the shared work-item block ranks linked items Feature, then Story (`User Story` and `Story`), then Bug, then Task. Unknown types rank after Task. Same-type order stays fetch order.
- Exactly three linked items: show all three after ranking. More than three: show the first two of that ranked list, then a third line `...{X} more` where X is how many are not shown. Zero stays “No linked work items”.
- The card model still holds the full list. Copy Agent Context paste still includes each linked item in original order.
- Out of scope: comment dialog, Azure DevOps fetch or mapper changes, expanding the overflow line, copy-control CSS.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `board-shell`: Linked work items becomes a ranked, capped card display instead of listing every item. Empty copy stays.

## Impact

- `src/modules/board-policy/board-policy.ts` and `board-policy.spec.ts` for a pure display helper.
- `src/features/board/work-items.tsx` and a new `work-items.spec.ts`.
- Overflow row CSS on `.work` only if the more-line needs a class. Do not restyle `.copy-meta`.
- `agent-metadata` is unchanged.
