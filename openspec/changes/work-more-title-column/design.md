# Design

## Context

See proposal.md. `.work` is `grid-template-columns: auto auto minmax(0, 1fr)`: Work label, type/id, title. Overflow is `<p class="work-more">` with `grid-column: 1 / -1`. Archived `card-linked-work-items` Decision 3 chose that full-width span. `WorkItems` is shared on comment and PR cards. Rank and cap live in `displayedWorkItems`.

## Goals / Non-Goals

**Goals:**

- Place `.work-more` in column 3 (title / `.work-name`).
- Keep markup, copy, rank, and cap.

**Non-Goals:**

- Nested comment grouping.
- Placeholder cells, PR-only split, subgrid.
- `.copy-meta`, paste, `displayedWorkItems`.

## Decisions

- **CSS-only.** `grid-column: 3` (same look as `3 / -1` with three columns). Replace archived Decision 3.
- **Shared `WorkItems`.** Comment cards get the same alignment. A PR-only split is out of scope.
- **Start of the title column.** Not right-aligned or centered.
- **board-shell.** Add Overflow line column. Do not rewrite Linked work items or Work item type rank.

## Risks / Trade-offs

- [`app.spec.ts` locks `1 / -1`] → Update that assertion.
- [Fourth column later] → `3` and `3 / -1` would diverge; today they match.
- [`dialog.close()` TS2551] → Do not edit that line.

## Migration Plan

Set `.work-more` back to `grid-column: 1 / -1` to restore full-width overflow.

## Open Questions

None. Overnight apply uses the defaults above.
