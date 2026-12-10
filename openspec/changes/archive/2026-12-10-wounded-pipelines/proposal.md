# Proposal

## Why

The board can show pull requests that need attention, but a pipeline whose latest run failed is invisible unless the user hunts it in Azure DevOps. They need a tab of currently red pipelines, limited to projects they pick, that opens the failed run.

## What Changes

- Add a fifth card tab, last, labeled **Wounded pipelines**. The page still opens on Ready to merge. Settings stays a header gear.
- Settings gains a second section **Manage my projects** after **Your team**, separated by an `hr`. It clones the team section's structure and styling (heading, icon search, results, inner `hr`, saved block). Saved heading is **Your projects**. No Me row. Search accessible name is `Search projects`.
- Selected projects persist in the existing `data/team.sqlite` (new `project` table). Empty saved list: tab count 0 and `Choose projects in Settings.` No org-wide scan and no build API call.
- A wounded pipeline is a build definition in a saved project whose latest build `result` is `failed`. Canceled, partially succeeded, and in-progress latest runs stay off. Definitions that have never run stay off.
- The card opens a new browser tab to the failed run (`/_build/results?buildId={id}&view=results`, or `_links.web.href` when it is on `dev.azure.com`).
- Full page load starts this read immediately so the corner can show a count. Switching tabs does not refetch. Refresh while this tab is selected reloads only this tab. This read does not hold the other four tabs' checks.
- Token needs **Build (Read)**. A 403 on this read names that scope and does not take down pull-request tabs.

Out of scope: header profile picture, Classic Releases, folding complete OpenSpec changes, org-wide scan when nothing is saved, fetching only after the tab is selected, using `PullRequestCard` for pipeline rows.

## Capabilities

### New Capabilities

- `wounded-pipelines`: Which pipelines appear, what "failed" means, card contents and sort, the run URL, empty states, fetch timing, and persistence of selected projects.

### Modified Capabilities

- `settings-dialog`: Second section "Manage my projects" after an `hr` below "Your team", same section styling as the team block, search and remove for projects.
- `board-shell`: Five tabs, Wounded pipelines last, landing tab still Ready to merge, tab list accessible name `Board`.
- `board-refresh`: Full-load and icon refresh for this tab; it does not join the other four tabs' shared check gate; scoped read is saved-project builds only.

`team-roster`, `team-pull-requests`, `approved-pull-requests`, and `pending-reviews` stay as they are.

## Impact

- `src/features/board/board-page.tsx`, `settings-panel.tsx`, `board-functions.ts`, `routes/index.tsx`, a new pipeline card component, `app.css` only if a folder or empty line needs a hook.
- `src/server/roster/team-store.ts` and `roster-actions.ts`: `project` table in the same sqlite file.
- `src/server/ado` schemas, client, mapper: `includeLatestBuilds` per saved project, 403 message for Build (Read).
- `src/modules/board-policy/board-policy.ts`: map, filter `failed`, sort oldest finish time then lower definition id.
- `constitution.md`, `src/constitution.spec.ts`, `GETTING_STARTED.md`: fifth tab, sqlite also stores selected projects, **Build (Read)**.
- Tests: `board-page.spec.ts`, `settings-panel.spec.ts`, `team-store.spec.ts`, `client.spec.ts`, `mapper.spec.ts`, `board-policy.spec.ts`, `constitution.spec.ts`, plus a card spec beside the new component.
- No new package. No second sqlite file. Keep-debt typecheck pair stays. Do not edit `header-profile-picture` or another change directory.
