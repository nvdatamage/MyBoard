# Design

## Context

See proposal.md for why age is the list. List order is built in `src/modules/board-policy/board-policy.ts`. Comment tabs sort the displayed comment's raw ISO `publishedAt` newest-first. Approved PRs sort `createdAt` newest-first. Open PRs sorts each of `teamPullRequests` and `taggedPullRequests` by `pullRequestId` descending. `openPullRequests` and `BoardPage.openCards` concatenate those lists and do not sort the combination. `PullRequestCard` does not keep `createdAt`; `pullRequestCard` drops it. Groupers walk the array they are given. `applyReply` updates a card in place. `formatCentralTime` and `chicago-date-on-timestamps` stay out of this change.

Age keys, locked as first-prompt context: a pull request's age is the date it was authored (`createdAt`, Azure DevOps `creationDate`). A comment card's age is the date of the comment displayed on the card.

## Goals / Non-Goals

**Goals:**

- One oldest-first compare in board-policy for every live tab.
- Authored-date order across the Open PRs team-plus-tagged merge.
- Groupers and filters remain walks and subsets of that list.

**Non-Goals:**

- Last-comment activity as PR age.
- Re-sorting after reply or resolve.
- An age checkbox or stored preference.
- Showing `createdAt` on the card.
- Sorting by formatted Central Time strings.
- Edits to `pending-reviews`, the five-tab `board-shell` inventory, `formatCentralTime`, or other active change directories.
- A constitution edit.

## Decisions

### Flip time compares in board-policy; keep the same keys

Change `b.at.localeCompare(a.at)` to ascending on the raw ISO strings already used, before `formatCentralTime`. Comments use `shown.publishedAt` of the comment passed into `commentCard`. Pull requests use `pr.createdAt`.

After the instant, lower `pullRequestId`, then lower `threadId` for comment cards. Empty `createdAt` values compare equal with other empties so fixtures that omit the field keep given order among themselves.

One shared compare helper in board-policy is enough. The page does not grow its own compare (constitution section 3).

Alternatives set aside: sorting inside groupers, Open PRs by id, PR tabs by latest comment, parsing the Central Time label.

### Keep authored date on the pull-request card, hidden

Add `createdAt` to `PullRequestCard`. Set it in `pullRequestCard`. `proxyPullRequestCard` must copy it through. Do not render it.

`teamPullRequests` and `taggedPullRequests` can keep building cards. `openPullRequests` sorts the merged array with the policy compare. Export that same function so `openCards` can sort `[...team, ...tagged]` after it concatenates. Only mine stays a filter of that sorted list.

### Groupers stay walks; reply stays in place

Leave `groupCommentsByPullRequest`, `groupCommentsByAuthor`, and `groupPullRequestsByAuthor` as walks. An oldest-first input makes the oldest card's section first, including nested author then pull-request sections.

`applyReply` and `dropResolved` keep today's in-place update. The reply payload's `publishedAt` is already a formatted Central Time string, so it cannot be the sort key. The next refresh rebuilds oldest-first.

### Unsynced newest-first deltas

Active changes `group-comments-by-pr`, `nested-comment-grouping`, and `board-tabs-and-fetch-notices` still say sections follow the newer card. Their product is already on main. Do not edit those folders. A later archive of those changes must not restore newest-first over this rule.

## Risks / Trade-offs

- [Open PRs tag merge without `createdAt` on the card] → Store authored date on the card and sort the concatenated list in policy and in `openCards`.
- [Equal `createdAt` on the Open PRs id-descending test] → The id tie-break yields 10, 20, 30. Replace that expectation.
- [Page grouping tests pass pre-ordered arrays] → Leave them when they only prove the walk. Change them only if an assertion still assumes newest-first from the policy list.
- [Later archive of unsynced grouping changes] → Durable specs here are oldest-first. Archive of those folders must not write newest-first back.

## Migration Plan

Nothing stored. The next load shows oldest-first. Rollback is reverting the comparators, the card field, and the expectations that lock them.
