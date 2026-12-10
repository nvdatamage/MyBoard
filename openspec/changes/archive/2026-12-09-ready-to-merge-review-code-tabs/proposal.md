# Proposal

## Why

Ready-to-merge work already lives on Approved PRs for the whole team, but the same cards still sit on Open PRs. The first tab should say what it is for, the second tab should be the remaining review work, and a card that is ready to merge should not appear on both.

## What Changes

- **BREAKING:** The first card tab's visible name is `Ready to merge` (was `Approved PRs`). The second card tab's visible name is `Review code` (was `Open PRs`). Tab ids stay `approved` and `team`.
- **BREAKING:** A pull request that belongs on Ready to merge does not appear on Review code. Membership is the approved set (current user or saved teammate, including drafts, `isApproved`), not the Only-mine filtered view.
- Tagged outside-creator cards stay on Review code when that checkbox is on. They are never on Ready to merge, even if the votes would pass `isApproved`.
- Comment tabs, refresh scopes, vote rules, card chrome, copy paste sentences, and oldest-first age order stay. No creator row is added to Ready to merge.
- Constitution section 1 names the two new labels. `GETTING_STARTED.md` names them in the roster sentence.
- Other active change directories are not edited. A later archive of those folders must not restore `Approved PRs` / `Open PRs` or put approved team cards back on Review code.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `approved-pull-requests`: visible name Ready to merge. Keep the vote rule. Restate the live creator rule (current user or saved teammate; outside creator stays off; Only mine narrows to the current user). Oldest-first order stays.
- `team-pull-requests`: this is the Open PRs capability. Visible name Review code, second tab. Exclude any pull request that Ready to merge includes. Tagged inclusion, Only mine, Group by author, and oldest-first order stay. The page has no tab labeled Team PRs.
- `board-shell`: the four live tabs, in live order, with the two new names. Settings stays off the tab row. Do not bring Needs my review back.
- `board-refresh`: rename the two pull-request tabs in the live refresh sentences. Needs my review refresh behavior stays unspecified here.
- `unanswered-comments`: the "Include all active comments" sentence that names the two pull-request tabs.
- `settings-dialog`: the selected-tab scenario that still says Team PRs.
- `agent-metadata`: the visible-tab names only. Mode `none` and the approved-pull-request sentence stay.
- `rich-text`: the Approved PRs description-preview name only.

## Impact

- `src/features/board/board-page.tsx` labels in `boardTabs`.
- `src/modules/board-policy/board-policy.ts`: skip in `teamPullRequests` using the same `isApproved` predicate as `approvedPullRequests`. `openCards()` stays a merge-and-sort. Do not skip in `taggedPullRequests`.
- Tests that find tabs by accessible name (`board-page.spec.ts`, `load-board.spec.ts`, card specs). Policy cases for approved teammate, current-user approved, approved draft, unapproved teammate, and an outside tagged creator who would pass `isApproved`.
- `constitution.md` section 1 and `src/constitution.spec.ts`.
- One roster sentence in `GETTING_STARTED.md`.
- No edit under another active change directory.
- Typecheck keep-debt pair stays unpatched (`close` on HTMLElement in `board-page.spec.ts`, `organization` `string | undefined` in `client.ts`).
