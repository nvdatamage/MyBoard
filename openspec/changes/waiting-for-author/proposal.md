# Proposal

## Why

Review code lists every teammate and tagged pull request that is not Ready to merge. When a reviewer has already voted Waiting for author, those cards sit in the same pile as work that still needs a first review. A checkbox on that tab lets the owner look only at pull requests that are waiting on the author.

## What Changes

- Review code gains a checkbox labeled `Waiting for author`, last in that tab's filter row.
- When the box is checked, the tab keeps only cards that already have at least one Waiting for author vote (`-5`).
- The vote fact is a required boolean on the pull-request card, derived when the card is mapped. Reviewers are not sent to the page.
- The checkbox starts unchecked, stays checked across a refresh, and clears on a full page load. It is not stored. Other tabs do not show it.
- Only mine and Include all PRs I am tagged in still compose with this filter. Age order, grouping, the count notch, and "Nothing matches." follow the filtered list.
- Ready to merge, comment tabs, card chrome, and Azure DevOps reads stay as they are.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `team-pull-requests`: Review code has a Waiting for author checkbox that subsets the current list to cards with at least one mapped reviewer vote of `-5`.

`approved-pull-requests` already keeps any `-5` off Ready to merge. No delta there. `board-shell` tab inventory is unchanged.

## Impact

- `src/modules/board-policy/board-policy.ts`: set `hasWaitingForAuthor` in `pullRequestCard`.
- `src/features/board/board-page.tsx`: checkbox and `openCards()` subset after the existing merge, age order, and Only mine.
- Board-policy, board-page, pull-request card, load-board, and board-functions fixtures that construct `PullRequestCard` by hand.
- No constitution edit. No new Azure DevOps call. Do not patch the known typecheck pair.
