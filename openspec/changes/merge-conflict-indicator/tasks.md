# Tasks

## 1. Map mergeStatus

- [ ] 1.1 Parse `mergeStatus` as string or number on the pull-request schema and set `hasMergeConflicts` only for `conflicts` / `2` in the mapper and `pullRequestCard()`. Verify mapper tests for numeric `2`, string `conflicts`, omitted, `succeeded`, `queued`, `failure`, and `rejectedByPolicy`, and that comment-card mapping is unchanged.

## 2. Card footer

- [ ] 2.1 On `PullRequestCard`, when `hasMergeConflicts` is true, show a non-interactive red `!` and the exact text `*Has merge conflicts` at the bottom right, on the `.who` row across from the author photo and name. Approved PRs still omit author chrome. Use `#c62828`. `margin-top: auto` on that row. Verify Open PRs fixtures with author, Approved PRs fixtures without author, a non-conflict card has no mark, draft+conflicts shows both badges, activating the mark does not open a tab, copy paste does not include the mark, and comment cards have none.

## Workflow follow-up

- Archive after review. Nightshift does not archive.
