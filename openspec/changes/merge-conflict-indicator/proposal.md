# Proposal

## Why

A pull request with unresolved merge conflicts looks like any other card. The list payload already has `mergeStatus`; the board never shows it, so conflicts stay invisible until someone opens Azure DevOps.

## What Changes

- On every tab whose cards are pull-request articles (live names: Open PRs and Approved PRs), a PR with unresolved merge conflicts shows a red exclamation point and the exact text `*Has merge conflicts` at the bottom right of the card, on the same row as the author photo and name when that row exists.
- Approved PRs still have no creator photo or name. The mark still appears on an empty-left footer row.
- Comment cards do not get the mark. Tab membership, fetch notices, and agent paste do not change.
- No extra Azure DevOps round trip: use list `mergeStatus` only.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `team-pull-requests`: the shared PR article shows the conflict mark on the author row when `mergeStatus` is conflicts.
- `approved-pull-requests`: the same mark on Approved PRs without adding a creator row.
- `brand`: a red token for that mark; Draft stays yellow.

## Impact

- `src/server/ado` pull-request schema and mapper (`mergeStatus` string and number).
- `PullRequest` / `PullRequestCard` / `pullRequestCard()` / `pull-request-card.tsx` and `.who` CSS.
- Tests for mapper, Open PRs with author, Approved PRs without author, comment cards unchanged.
- `src/styles` brand red. No constitution or GETTING_STARTED change.
