# Proposal

## Why

The tabs do not say how much is waiting in each list. The count is the first thing the board should answer, including when the answer is zero.

## What Changes

- Each tab's top-right corner is a small navy block, the same `#3b5998` as the selected tab's top line. The block is cut into the tab, on every tab, selected or not.
- The block shows the number of cards in that tab. Zero is shown as 0.
- The number is white. It updates when that tab's list updates.
- While `tab-refresh-progress` is showing a loading mark or a green check in that corner, the number waits. When the progress marks clear, the number is back, including 0.

### New Capabilities

- `board-shell`: The count notch on each tab. Main specs have no `board-shell` yet. This delta adds the notch requirements only.

### Modified Capabilities

- None. `openspec list --specs` is empty.

## Impact

- Tab markup and CSS in the board page. The count is the length of the list already on the tab. No new Azure DevOps call.
