# Design

## Context

See proposal.md. Comment tabs already share `grouped` for Group by pull request. `groupCommentsByPullRequest` walks the current newest-first list and keys `project:repositoryId:pullRequestId`. Approved PRs and Open PRs have their own `approvedGroupByAuthor` / `openGroupByAuthor` signals and `groupPullRequestsByAuthor` keyed by `creatorId`. A comment card has `comment.authorId` and `comment.authorName` for the person drawn on the card, and `creatorName` for the pull request creator. Tab panels stay mounted with `hidden`. Main `openspec/specs` has no `comment-grouping` yet; the completed change `group-comments-by-pr` still holds an unsynced delta under that name.

## Goals / Non-Goals

**Goals:**

- One shared Group by author signal on both comment tabs, beside `grouped`.
- Four layouts: mixed, author-only, pull-request-only, nested (author outer, pull request inner).
- Walk the current list. Do not sort again. Do not reload.

**Non-Goals:**

- Changing Approved/Open author grouping.
- Grouping comment tabs by pull request creator.
- Storing the checkboxes.
- Work-item overflow placement, `.copy-meta`, membership, paste.
- Archiving `group-comments-by-pr` or `board-tabs-and-fetch-notices` from this change.

## Decisions

- **Author is the person on the card.** Key `comment.authorId`. Heading `comment.authorName`, or `?` when blank. Pull request creator would collapse Comments on my PRs into one section because those cards are the current user's PRs, and comment cards have no `creatorId`.
- **One shared signal for both comment tabs.** Matches today's pull-request checkbox. Independent per-tab author boxes would disagree with that pattern. Approved and Open stay independent of this signal.
- **New `comment-grouping` capability.** It is absent from main specs. This delta introduces it, including pull-request-only behavior the page already has, plus author and nested layouts. Leave the unarchived `group-comments-by-pr` delta in place; do not archive it from this change.
- **Nested walk.** Author sections first, walking the current list. Inside each author, call `groupCommentsByPullRequest` on that author's cards so the inner key is not global. Same PR under two authors is two inner sections.
- **Chrome.** Both checkboxes in `tab-filters od-cluster`, author then pull request. Reuse `label.group-by-pr` and `.pr-section`. Outer `h2`, inner `h3`, same heading class, no indent or new color.
- **board-shell.** Modify Retro card grid from the current main requirement. Do not rewrite Single board page. Do not touch Linked work items or Work item type rank.

## Risks / Trade-offs

- [Hidden panel disagrees] → Both comment panels read and write the same two signals. Tests check a box on Comments and assert Replies.
- [Spec collision on archive] → Two deltas named `comment-grouping` exist until `group-comments-by-pr` is archived. This change is the one that can create the main spec. Do not copy the old five-tab names into Retro card grid.
- [Counting `.pr-section` counts both levels] → Nested tests query inside the author heading, not every section on the page.
- [Blank `authorId`] → One section, same as blank `creatorId` on pull-request tabs.
- [Pre-existing `dialog.close()` TS2551] → Do not edit that line.

## Migration Plan

No data migration. Removing the new signal and nested markup restores today's pull-request-only grouping.

## Open Questions

None. Overnight apply uses the defaults above.
