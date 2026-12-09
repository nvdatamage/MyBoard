# Proposal

## Why

The browser tab for MyBoard has no icon, so it disappears among other local tabs. The board already has a navy header and a wordmark. The tab should carry the same mark.

## What Changes

- Add one favicon and point the document head at it.
- The mark is a square in the header navy, `#3b5998`, with a light letter M. Square corners, no extra colors, no remote font.
- No change to the board, the refresh flow, or Azure DevOps calls.

`openspec list --specs` is empty. `personal-ado-board` is complete and not archived, so this does not modify a main spec.

### New Capabilities

- `favicon`: The browser tab shows the MyBoard mark.

### Modified Capabilities

- None.

## Impact

- `src/routes/__root.tsx` head, plus one SVG under `public/`.
- No new packages and no network fetch for the icon.
