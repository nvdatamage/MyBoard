# Proposal

## Why

While a tab is loading, it looks the same as an idle tab except for a white circle in the corner. That circle does not read as motion, so the wait looks stuck.

## What Changes

- A loading tab's face is slightly dimmer than an idle tab. The navy corner stays full strength.
- The corner shows a moving loading mark, not a complete still circle. Reduced motion pulses that mark instead of freezing it into a ring.
- When that tab is ready, its face returns to full brightness and the corner shows the green check. The checks still hold, then clear together, and the count returns as it does today.
- The Refresh label, the order of the two phases, and which cards stay on screen do not change.

## Capabilities

### New Capabilities

- `board-shell`: How a tab looks while it is loading and when it becomes ready. Main specs are empty. The same capability name is already used by the unarchived tab-count and refresh changes.

### Modified Capabilities

- None.

## Impact

- `src/features/board/board-page.tsx`, `src/features/board/board-page.spec.ts`, and `src/styles/app.css`. No new dependency. The reduced-motion rule in `app.css` currently stops the spin and paints the right border white, which closes the mark into a still circle.
