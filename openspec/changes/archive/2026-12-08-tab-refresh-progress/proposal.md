# Proposal

## Why

Refresh waits on a scan of every example project, and the page shows one "Refreshing" label until the entire scan finishes. The four tabs do not need the same data, and the wait gives no sign of which tab is done.

## What Changes

- The initial load and Refresh use the same per-tab progress. The page starts in that progress state, so the button reads "Refreshing" before the first click too.
- Each tab shows a loading mark as soon as a load starts. When that tab's data is ready, the mark becomes a green check. Approved PRs and Needs my review become ready when pull requests and their work items are in. Comments on my PRs and Replies to my comments become ready after the comment threads for those pull requests are in.
- A tab's new cards replace the previous cards when that tab becomes ready. While it is loading, the previous cards stay. On the first load, the panel stays blank until that tab is ready, and "Nothing matches." waits until then.
- A failed project still lets the tab become ready. The existing banner names the project.
- When all four tabs show a check, those checks stay visible together, then they clear together. The button reads "Refresh" again and the loading marks are gone.
- The status mark sits in the tab's top-right corner. If the count notch from `tab-count-notch` is present, this progress uses that same corner and gives it back when the checks clear.

### New Capabilities

- `board-shell`: Per-tab loading and ready marks during the initial load and Refresh. Main specs have no `board-shell` yet. This delta adds the progress requirements. It does not restate the rest of the board.

### Modified Capabilities

- None. `openspec list --specs` is empty.

## Impact

- The Azure DevOps reader gains a pull-request phase and a thread phase so the two pull-request tabs can finish before the comment tabs.
- `src/features/board/board-page.tsx` replaces the single loading flag with a status per tab.
- One extra round of thread requests after the pull-request phase. The project walk is not repeated.
