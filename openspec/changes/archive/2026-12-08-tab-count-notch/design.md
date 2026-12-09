# Design

## Context

See proposal.md. Tabs are buttons in `src/features/board/board-page.tsx`, styled in `src/styles/app.css`. The selected tab already has a 4px top border of `#3b5998`. The card lists are the four arrays on the board payload. `tab-refresh-progress` puts a loading mark and then a check in this same corner while a load is running.

## Goals / Non-Goals

**Goals:**

- Every tab shows its card count in a navy top-right block, including 0.
- The number is the array length the page is already rendering.

**Non-Goals:**

- A second request to count items.
- Hiding the zero.

## Decisions

- **Markup.** Inside each tab button, a `span` pinned to the top-right. Background `#3b5998`, light text `#ffffff`, square corners. The tab keeps its existing top border. The block is about 22px tall and wide enough for two digits, inset so it reads as a cut corner rather than a floating pill.
- **Value.** `comments` uses `unanswered.length`, `approved` uses `approved.length`, `review` uses `pending.length`, `replies` uses `replies.length`. Before the first payload, the length is 0.
- **Shared corner.** If a tab status from `tab-refresh-progress` is `loading` or `ready`, render that mark in this span and do not render the number. When the status is `idle` or that change is absent, render the number. One occupant, so the corner never shows a check and a number at once.
- **Check.** Extend `board-page.spec.ts` with a selected tab whose list length is 3 and an unselected tab whose list length is 0.

## Risks / Trade-offs

- [A long label plus the corner can wrap the tab] → The tabs already wrap as a row. The corner is part of the tab's padding, not an extra chip beside it.

## Migration Plan

CSS and markup only. Rollback removes the span.
