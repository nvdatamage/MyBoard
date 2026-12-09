# Proposal

## Why

Comments on my PRs and Replies to my comments mix every thread into one list. Several threads on the same pull request are hard to read as one review.

## What Changes

- Those two tabs gain a checkbox, "Group by pull request". It is off by default, which keeps today's mixed list.
- Turning it on stacks one full-width section per pull request down the page. Each section heads with the pull request number and title, then that pull request's comment cards.
- Approved PRs, Needs my review, and Team PRs stay one card per pull request and do not gain the checkbox.
- The choice is shared by the two comment tabs. It survives switching tabs and refreshing one tab. A browser reload starts mixed again.

## Capabilities

### New Capabilities

- `comment-grouping`: The checkbox, the mixed and grouped layouts, and which tabs they belong to.

### Modified Capabilities

- `unanswered-comments`: Newest-first order applies to the mixed view. The grouped view orders sections by the newest comment in the section.
- `comment-replies`: Newest-reply order applies to the mixed view. The grouped view orders sections the same way.
- `board-shell`: A grouped comment tab stacks sections down the page. A mixed comment tab and the pull-request tabs stay a card grid.

## Impact

- `src/features/board/board-page.tsx` renders the checkbox and groups comment cards by project, repository, and pull request id.
- `src/styles/app.css` stacks the sections. Cards inside a section keep the existing card grid.
- No new package, no roster write, and no Azure DevOps call. Refresh still replaces the cards and leaves the checkbox as the user set it.
