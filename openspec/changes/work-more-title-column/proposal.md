# Proposal

## Why

The overflow line `...{X} more` under linked work items spans the whole `.work` grid, so it lines up with the Work label and type, not with the title. The overflow should sit in the title column.

## What Changes

- `.work-more` moves to the title column of the existing three-column `.work` grid (`grid-column: 3`). Copy, rank, and cap stay the same.
- Comment cards and PR cards share `WorkItems`, so both pick up the alignment.
- Out of scope: nested comment grouping, `.copy-meta`, `displayedWorkItems` rank/cap, paste, mapper, expanding overflow.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `board-shell`: The overflow line shares the title column, not the type or Work-label columns.

## Impact

- `src/styles/app.css` `.work-more` only.
- `src/styles/app.spec.ts` assertion off `grid-column: 1 / -1`.
- Do not edit `board-policy`, paste tests, or `.copy-meta`.
