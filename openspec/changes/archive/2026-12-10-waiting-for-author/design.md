# Design

## Context

See proposal.md for why the filter exists. Review code is tab id `team`. Its filter row is Only mine, Group by author, and Include all PRs I am tagged in. Only mine and the tag box are mutually exclusive. `openCards()` merges team and tagged lists, sorts oldest authored date first, then applies Only mine. Count, grouping, and "Nothing matches." already walk that function.

Azure DevOps reviewers are already mapped. `mapReviewers` keeps each reviewer's own `vote` and does not flatten `votedFor`. Vote `-5` is Waiting for author. `isApproved` already rejects any `-5` or `-10`, so those cards are already on Review code rather than Ready to merge. `PullRequestCard` currently drops reviewers. Constitution section 3 keeps domain rules in `src/modules/board-policy`.

## Goals / Non-Goals

**Goals:**

- A required `hasWaitingForAuthor` boolean on the card, set in `pullRequestCard` from mapped reviewer votes.
- One Review code checkbox that subsets `openCards()` after the existing merge, age order, and Only mine.
- Count, grouping, and empty copy follow that list.

**Non-Goals:**

- A new tab, a card badge, or Ready to merge control.
- Sending the reviewer array to the page.
- A new Azure DevOps request when the box is toggled.
- Mutual exclusion with Only mine or the tag box.
- Flattening `votedFor`.
- A stored preference.
- A constitution edit.
- Patching the known typecheck pair.

## Decisions

### Boolean on the card, not votes in the page

Add required `hasWaitingForAuthor` to `PullRequestCard`. Set it in `pullRequestCard` when any mapped reviewer has `vote === -5`. `proxyPullRequestCard` already spreads the card.

A missing flag would hide a real match, so the field is required the same way `hasMergeConflicts` is. Hand-built fixtures set `hasWaitingForAuthor: false` unless the case is about this filter. Cards built through `pullRequestCard()` get the flag from votes.

Alternatives set aside: filtering vote numbers in the page (domain rule in the client); shipping the reviewer list (the checkbox only needs the boolean).

### Filter last in `openCards`

Name a page signal next to `openOnlyMine`, default false. Place the checkbox last in the Review code filter row, label exactly `Waiting for author`. In `openCards()`, after merge, age order, and Only mine, drop cards whose flag is false when the box is on. Do not import the Azure DevOps client into the page.

Do not join the Only mine / tagged exclusive pair. Those combinations stay useful.

### Mapped vote `-5` only

A group reviewer's own vote counts. A `-5` nested under `votedFor` does not. A declined reviewer whose vote is still `-5` counts. Votes `0`, `5`, `10`, and `-10` do not. That matches Ready to merge's mapped-reviewer rule.

## Risks / Trade-offs

- [Filter only the flat board] → Filter inside `openCards()` so grouping, the notch, and the empty line follow.
- [Optional flag] → Required boolean; update every hand-built `PullRequestCard` fixture.
- [Hidden tab panels] → Query by accessible name `Waiting for author`, not the first checkbox.
- [Typecheck keep-debt] → `pnpm typecheck` may exit 2 only on `close` in `board-page.spec.ts` and `organization` in `client.ts`. Do not patch those two.
