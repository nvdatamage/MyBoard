# Proposal

## Why

The copy control is a borderless icon. Its name, "Copy Agent Metadata", exists only as a tooltip and an accessible name, so the card does not say what the button does.

## What Changes

- On every card the same clipboard icon is followed, inside the button border, by the visible words "Copy Agent Context". Hover text and the accessible name use that same string.
- The button stays on the first fact line when it fits. When it does not fit, it sits on its own row under the facts instead of wrapping to the right of that line.
- The label uses 12px type. The control uses the same chrome as the header refresh and settings gear (`var(--link)` color, `var(--card)` background, `1px solid var(--line)` with a 4px bottom border, hover that keeps the card fill) without the 48px minimum size, and with tighter padding and gap so it stays smaller than those header controls on the fact line.
- On success the visible words, tooltip, and accessible name become "Copied", and a green check replaces the clipboard icon for that same interval, then the idle icon and "Copy Agent Context" return.
- Failure stays "Could not copy." The paste, the modes, and "activating the control does not open the card" stay.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `agent-metadata`: the copy control gains a visible label, compact header-gear chrome without the 48px minimum, a wrap-to-its-own-row rule, and a green check while it reports "Copied". The paste text does not change.

## Impact

- `src/features/board/copy-agent-metadata.tsx` and `.copy-meta` in `src/styles/app.css`.
- `src/features/board/comment-card.spec.ts` and `src/features/board/pull-request-card.spec.ts`.
- No paste-builder change. `board-tabs-and-fetch-notices` also edits `app.css`; this work stays inside `.copy-meta`.
