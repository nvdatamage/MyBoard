# Design

## Context

See proposal.md. `.board` is `repeat(auto-fit, minmax(min(100%, 440px), 1fr))` with 16px gap. Two columns hold until board inner width is about 896px (viewport ~928px). Near that floor, cards are ~440px and `copyMetaNeedsOwnRow` applies `.copy-meta.own-row` (`flex-basis: 100%`). Visual source locks 440px. `768px` only pads the header. Unarchived `copy-agent-context` wrap is measured, not a breakpoint. Sibling `work-more-title-column` also edits `app.css` but only `.work-more`.

## Goals / Non-Goals

**Goals:**

- One `.board` column through the tablet squeeze so two-column cards never sit in the wrap band.
- Keep 440px auto-fit on wide desktops.
- Keep measured `own-row` at true mobile.

**Non-Goals:**

- Raising 440 globally, factline column, unstretched own-row, JS breakpoint wrap.
- Nested grouping, `.work-more`, paste, copy chrome, `copyMetaNeedsOwnRow` rewrite.

## Decisions

- **Mechanism:** `@media (max-width: 1024px) { .board { grid-template-columns: 1fr; } }`. ~100px above the two-column drop. Constitution §2 still uses 440px on wide desktops; this is a tablet exception, not a rewrite of the minmax formula.
- **Grouped inner grids:** same `.board` selector, including `.pr-section > .board`.
- **Wrap:** leave `copyMetaNeedsOwnRow` and `.copy-meta.own-row` for phone-narrow cards.
- **Tests:** stylesheet strings in `app.spec.ts`. No jsdom pixel layout test.

## Risks / Trade-offs

- [Parallel `app.css` with work-more-title-column] → Only add a `.board` media query; do not touch `.work-more`.
- [Long PR/thread + Draft] → wrap on a true ~440px 1-col card remains `own-row`.
- [Do not reopen copy-agent-context] → new slug; do not “fix” stale icon-only main `agent-metadata`.
- [`dialog.close()` TS2551] → out of the diff.

## Migration Plan

Remove the 1024px `.board` rule to restore two-column tablets.

## Open Questions

None. Overnight apply uses 1024px / `.board { 1fr }` / keep mobile `own-row`.
