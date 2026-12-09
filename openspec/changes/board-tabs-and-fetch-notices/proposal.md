# Proposal

## Why

The pull-request tabs overlap, and a failed project read is a banner above the tabs instead of a notice the user can open. Approved and team lists also cannot be narrowed to the current user or grouped by author.

## What Changes

- **BREAKING** The board has four tabs, in this order: "Approved PRs", "Open PRs", "Comments on my PRs", "Replies to my reviews". Opening the board selects "Approved PRs".
- **BREAKING** "Needs my review" is removed. "Team PRs" is renamed "Open PRs" and moves to second. "Replies to my comments" is renamed "Replies to my reviews".
- "Approved PRs" and "Open PRs" each gain "Only mine" and "Group by author". Both default off and are not stored. Off for "Only mine" shows the current user and saved teammates. Off for "Group by author" is one card grid.
- "Open PRs" also gains "Include all PRs I am tagged in", default off. Off shows only the team's pull requests. On also shows an open pull request where the current user is a direct reviewer, even when the author is outside the team.
- "Only mine" and "Include all PRs I am tagged in" cannot both be on. "Only mine" is the more restrictive filter, so it wins and the other control is shown and stored off.
- Fetch failures from a tab refresh or a full load no longer render as a banner above the tabs. A dark yellow exclamation sits beside the Settings gear and, when activated, lists each message on its own line. The existing sentences stay (`Could not read project Alpha.`). Settings-dialog alerts stay in the dialog.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `board-shell`: four tabs, new order and names, first tab selected, fetch failures move from the page banner to the gear notice. Comment grouping stays.
- `approved-pull-requests`: default list includes saved teammates; "Only mine" restores the current-user-only list; "Group by author" sections that list.
- `team-pull-requests`: the tab is "Open PRs" in second place, with the same two checkboxes plus "Include all PRs I am tagged in".
- `pending-reviews`: the tab and its inclusion rules leave the board. Direct-reviewer membership is reused by "Open PRs", without the vote-0 and no-comment limits.
- `board-refresh`: refresh scopes follow the four tabs. "Open PRs" reads teammate-created pull requests, and also reviewer pull requests while "Include all PRs I am tagged in" is on. The thread correction for "Needs my review" goes away.
- `comment-replies`: the tab label is "Replies to my reviews". The inclusion rule is unchanged.
- `settings-dialog`: the selected-tab scenario uses "Open PRs". The gear stays; the fetch notice is a separate control beside it.
- `rich-text`: description preview no longer names "Needs my review". "Approved PRs" and "Open PRs" cards keep the three-line preview.

## Impact

- `src/features/board/board-page.tsx` and `board-page.spec.ts`: tab order, checkboxes, author sections, notice control.
- `src/modules/board-policy/board-policy.ts`: approved and open filters, tagged inclusion, author grouping. `pending` leaves `buildBoard`.
- `src/features/board/load-board.ts`: phase error becomes a list of messages. Open-tab refresh scope depends on the tagged checkbox.
- `src/styles/app.css`: author sections and the dark yellow exclamation.
- Paste modes lose the review tab. Teammate cards still use `review-others`; the current user's cards still use `own-pr`.
