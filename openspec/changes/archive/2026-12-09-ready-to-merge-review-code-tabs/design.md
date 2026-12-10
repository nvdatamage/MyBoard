# Design

## Context

See proposal.md for why the labels and the skip change. Tab labels live in `boardTabs` in `src/features/board/board-page.tsx` (`approved` / `Approved PRs`, `team` / `Open PRs`). `approvedPullRequests` already includes the current user and saved teammates when `isApproved` is true. `teamPullRequests` lists the same creator set with no vote check, so an approved team pull request is on both tabs. `taggedPullRequests` is the opposite creator set; those cards never appear on Approved PRs. `openCards()` concatenates `team` and `tagged` and sorts with `orderPullRequestsByAge`. A `PullRequestCard` has no reviewer votes. Constitution section 3: the client does not re-filter. Main specs still describe the five-tab board; the live four-tab names are in `board-tabs-and-fetch-notices`. Implicit age order is already on main.

## Goals / Non-Goals

**Goals:**

- Visible names `Ready to merge` and `Review code` with ids unchanged.
- One skip in `teamPullRequests` so Ready-to-merge membership does not appear on Review code.
- Review code count notch follows the reduced list.
- Constitution section 1 and the GETTING_STARTED roster sentence match the labels.

**Non-Goals:**

- Skipping in `openCards()` or `taggedPullRequests`.
- Treating Only mine on Ready to merge as the exclusion set.
- Adding a creator row to Ready to merge.
- Renaming tab ids, paste `Mode: none`, or comment-tab labels.
- Retuning `orderPullRequestsByAge`.
- Editing another change directory, `pending-reviews`, or deleting every dead Needs my review scenario.

## Decisions

### Skip in `teamPullRequests` with the existing `isApproved` predicate

After the creator-set check, continue when `isApproved(pr)` is true. That is the same predicate `approvedPullRequests` already uses, so membership cannot drift. `openPullRequests` and `openCards()` then see a team list that is already reduced. The Review code notch is `openCards().length`.

Set aside: skipping only inside `openPullRequests` (the page never calls it). Skipping in `openCards()` by pull request id (no votes on the card; ids can collide across projects; constitution section 3). Filtering tagged cards by `isApproved` (those cards are not on Ready to merge).

### Exclusion uses the approved membership set, not the filtered view

A teammate's approved pull request stays off Review code when Only mine is on for Ready to merge. Checking that box must not move cards between tabs.

### Labels only in `boardTabs`; tests match accessible names

Keep ids `approved` and `team`. Replace the two strings. Tests that query `getByRole("tab", { name: "Approved PRs" })` or `"Open PRs"` follow the new names, including count-notch queries that include the number.

### Restate teammate inclusion in the approved delta

A delta copied from `openspec/specs/approved-pull-requests` would forbid teammate cards the code already shows. The approved delta restates current-user-or-teammate, outside creator off, Only mine narrows. That is not a new product rule.

### Leave other change directories alone

`board-tabs-and-fetch-notices`, `implicit-age-sort`, and `merge-conflict-indicator` still say Approved PRs and Open PRs. A later archive of those folders must not restore those labels or put approved team cards back on Review code.

## Risks / Trade-offs

- [Main specs still say five tabs / someone else's PR stays off Approved] → Deltas for the listed capabilities restate the live four tabs and teammate inclusion. Do not sync the whole stale shell in this change.
- [Later archive of unsynced changes restores old labels] → Durable specs here win; archive of those folders must not overwrite them.
- [Empty-reviewer fixtures stay on Review code] → New policy cases set a real approving vote.
- [Approved cards hide the author; the duplicate Open PRs card was the only creator row] → Leave Ready to merge without a creator row. Group by author still heads a section from card data.
- [Typecheck keep-debt pair] → Do not patch `close` on HTMLElement or `organization` `string | undefined`.

## Migration Plan

Nothing stored. The next load shows the new labels and the reduced Review code list. Rollback is reverting the skip, the two strings, the constitution sentence, and the tests that lock them.
