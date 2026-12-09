# Proposal

## Why

Tab lists still put the newest card first, and Open PRs concatenates team and tagged lists without one age order. Age should be the list itself: oldest at the top, youngest at the bottom. Existing section checkboxes and filters should narrow or section that order, not replace it.

## What Changes

- **BREAKING:** Cards on every live tab are ordered oldest at the top, youngest at the bottom. Newest-first list order is gone.
- PR age is the date the pull request was authored (`createdAt` / Azure DevOps `creationDate`). Comment age is the date of the comment displayed on the card.
- Comments on my PRs and Replies to my reviews order by that displayed comment's publish instant. Approved PRs and Open PRs order by authored date.
- Open PRs team cards and tagged cards share one authored-date list. A tagged card can sit above a team card when it is older.
- Equal instants break by lower pull request id, then lower thread id on comment cards.
- Group by author, Group by pull request, Only mine, Include all active comments, and Include all PRs I am tagged in stay. They filter or walk the oldest-first list. They do not sort again. There is no age checkbox and no stored preference.
- A reply or resolve does not reshuffle the list. The next refresh rebuilds oldest-first.
- Pull-request cards keep `createdAt` as data for that merge. The field is not shown.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `unanswered-comments`: Comments on my PRs list order is oldest-first on the displayed comment's publish time. Group by author and Group by pull request walk that list. Filters keep relative order.
- `comment-replies`: Replies to my reviews list order is oldest-first on the displayed replier's publish time. Group by author and Group by pull request walk that list.
- `approved-pull-requests`: Approved PRs list order is oldest-first on authored date. Group by author and Only mine walk or filter that list.
- `team-pull-requests`: Open PRs list order is oldest-first on authored date for the merged team-plus-tagged list. Group by author, Only mine, and the tagged-inclusion checkbox walk or filter that list.

`board-shell` tab inventory and `pending-reviews` stay as they are. Timestamp formatting stays with `chicago-date-on-timestamps`.

## Impact

- Comparators in `src/modules/board-policy/board-policy.ts`. The page calls the Open PRs merge sort and does not grow its own compare.
- `createdAt` on `PullRequestCard`, set in `pullRequestCard` and passed through `proxyPullRequestCard`. Not rendered.
- `board-policy.spec.ts` newest-first and Open PRs id-descending expectations, plus one tagged-above-team merge case. Page grouping tests only where they still assume newest-first from the policy list.
- No constitution edit. List order stays in the pure board module.
- No edit under another active change directory. Those folders still say newest-first; a later archive must not restore it.
- `formatCentralTime` and comment-card display strings are not sort keys.
