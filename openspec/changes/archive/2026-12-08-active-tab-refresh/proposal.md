# Proposal

## Why

The Refresh control sits in the header as the word "Refresh", and every click reloads every tab. That walks every project for the user's pull requests, the user's reviews, and each teammate, then reads every thread. The tab the user is looking at waits on work it does not show.

## What Changes

- Replace the visible "Refresh" and "Refreshing" words with a refresh icon. The accessible name stays "Refresh", and "Refreshing" while the click is in progress.
- Move that control out of the header to the trailing side of the tab row, in line with the tabs. The Settings gear stays in the header.
- **BREAKING** A click refreshes only the active tab. Only that tab dims, shows the loading mark, then the check, then its counter. The other tabs keep the cards, counts, and notches they already show.
- The first load of the page, including a browser reload, still dims every tab and runs the full progress sequence. There is no in-app control that refreshes every tab.

This supersedes the in-app "refresh every tab" requirement in unarchived `tab-refresh-progress`, and the "gear immediately after Refresh" placement in unarchived `settings-gear`. `openspec/specs` is empty, so this does not edit a main spec.

## Capabilities

### New Capabilities

- `board-refresh`: The refresh icon, which tabs a click reloads, and which tabs show progress.

### Modified Capabilities

- None.

## Impact

- `src/features/board/board-page.tsx` moves the control and limits progress and list updates to the active tab.
- `src/server/ado/client.ts` skips the pull-request queries the active tab does not need.
- `src/features/board/load-board.ts` and `board-functions.ts` take that scope. Threads are requested only for a tab that needs them.
- `src/styles/app.css` places the icon on the tab row.
- `constitution.md` stops saying Settings sits beside Refresh, and stops treating the one control as a refresh of every tab.
- `src/features/board/board-page.spec.ts` currently expects a Refresh click to mark every tab. Those cases change. The first-load cases stay.
- No new package. Inclusion rules, the roster file, and the dim treatment stay as they are.
