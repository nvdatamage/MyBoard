# Proposal

## Why

In a ~50–100px tablet / small-desktop band, two-column cards are still ~440px wide, so Copy Agent Context wraps to `own-row` and stretches across the card. A little narrower, `auto-fit` is already one column and the button would have fit. Full-width wrap is fine at true mobile. Stack the board to one column through that band instead.

## What Changes

- `.board` uses a single column at viewport `max-width: 1024px` (above the two-column floor ~928px). Wide layouts keep `repeat(auto-fit, minmax(min(100%, 440px), 1fr))`.
- Measured `own-row` / `flex-basis: 100%` stays for actually narrow (mobile) cards.
- Section inner grids use the same `.board` rule.
- Out of scope: nested comment grouping, `.work-more`, paste, copy chrome, `copyMetaNeedsOwnRow` rewrite, `dialog.close()`, other slugs.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `board-shell`: Tablet and small-desktop boards SHALL be one card column. Wide boards keep the existing 440px auto-fit grid.

## Impact

- `src/styles/app.css` a media query on `.board` only.
- `src/styles/app.spec.ts` locks that rule and keeps the 440px string for the default grid.
- Do not edit `.copy-meta`, `copy-agent-metadata.tsx`, grouping markup, or `.work-more`.
