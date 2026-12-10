# Design

## Context

See proposal.md for why. The live board is four git tabs loaded by `loadPullRequests` then `loadThreads`. `readPullRequests` lists every org project and reads git four at a time. Settings **Manage your team** is `settings-panel.tsx`: heading, icon search, results, `hr`, `.settings-team` block. People live in `data/team.sqlite` table `teammate` via `openTeamStore`. Constitution allows that one sqlite file. Documented PAT scopes do not include Build (Read). `request()` maps 401 to Code (Read) and Work Items (Read); 403 is special-cased only on thread writes. There is no pipeline URL in the app. Card click is `window.open(url, "_blank", "noopener")` on `article.card`.

`header-profile-picture` is a sibling change. Do not edit that directory.

## Goals / Non-Goals

**Goals:**

- Fifth tab last, own reader, own server function, own check.
- Clone the team settings section for projects.
- One sqlite file, new `project` table.
- Latest-build fail filter via `includeLatestBuilds`.
- Open the failed run, not the definition history.

**Non-Goals:**

- Classic Releases or Release (Read).
- Folding this read into `readPullRequests`.
- Fetch-on-select.
- Org-wide scan when no projects are saved.
- Reusing `PullRequestCard`.
- Header avatar work.
- Patching the keep-debt typecheck pair.
- Rewriting stale board-shell / board-refresh sentences that still say Approved PRs or Needs my review, except the inventory and refresh rules this tab needs.

## Decisions

### Separate reader and loader

Add `readWoundedPipelines` in `src/server/ado` and `loadWoundedPipelines` beside `loadPullRequests` / `loadThreads`. Wire it from `board-functions.ts` and `routes/index.tsx`. `BoardPage` gets a fifth `BoardTabId` `wounded`.

On `reload("full")`, start the pipeline read immediately (do not wait for git). Do not join `allLoading()`'s four-key check-clear. Extend `BoardTabId` / status maps so this tab dims and counts on its own. Icon refresh while `selected() === "wounded"` calls only this loader.

Set aside: folding into `readPullRequests` (walks every org project and would stall Ready to merge); fetch-only-when-selected (empty corner until a visit).

### includeLatestBuilds per saved project

For each saved project, concurrency 4:

`GET https://dev.azure.com/{org}/{project}/_apis/build/definitions?includeLatestBuilds=true&api-version=7.1`

Zod-parse `value[]` with `id`, `name`, `path`, `project.name` or the path project, `latestBuild` (`id`, `buildNumber`, `result`, `finishTime`, `_links.web.href`). Map in board-policy. Keep a definition when `latestBuild.result === "failed"`. Skip missing `latestBuild`, in-progress (no failed result), `canceled`, `partiallySucceeded`. Include paused definitions if latest is failed.

Empty saved list: return success, empty cards, no HTTP. Deleted saved project: treat as a named project failure; keep the row until the user removes it. Refresh stored `name` when the project list returns that id.

Set aside: listing recent failed builds (an older fail after a later success would still show); per-pipeline runs API.

### Click the run URL

Prefer `latestBuild._links.web.href` when the host is `dev.azure.com`. Otherwise:

`https://dev.azure.com/{org}/{project}/_build/results?buildId={id}&view=results`

New `WoundedPipelineCard` on `article.card` with the same `window.open` behavior. Title is the pipeline name. Fact lines: Project, run number, Central Time `formatCentralTime(finishTime)`, folder when `path` is more than `\`. No author, work items, description, copy.

Set aside: definition page `/_build?definitionId=`.

### 403 is this tab's banner

This reader maps 403 to a message that names **Build (Read)** and does not fail the git loaders. Per-project errors stay `Could not read project {name}.` plus any successes. 401 stays the existing Code / Work Items message from the shared `request()` helper only if this reader uses it; do not let a pipelines 403 be rewritten into a generic per-project line that hides the scope.

### Same sqlite file

`CREATE TABLE IF NOT EXISTS project (id TEXT PRIMARY KEY, name TEXT NOT NULL)` in `openTeamStore`. List/add/remove next to teammate operations. Constitution section 1 and 5: this file also stores selected projects. Section 6 still forbids a second library or file.

Settings: after Your team, `<hr />`, then a clone of the team section (`settings-heading`, `settings-search-section`, `settings-search`, `settings-list`, `settings-person`, `settings-team`). Accessible name `Search projects`. Two-character floor, generation guard, prefix match on `GET /_apis/projects` names, cap 20, hide saved. The avatar slot shows the project image, not the default team image. For each shown project id, resolve its graph descriptor (`GET /_apis/graph/descriptors/{projectId}` on the identity host; the project id is the storage key) and use that descriptor’s `GraphProfile/MemberAvatars` image through the avatar proxy. That is the project picture, including a custom upload. Initials from the project name when the descriptor or image is missing or the image fails to load. Do not request `getDefaultTeamImageUrl`. No Me row. Team heading stays Manage your team. The logo is not stored; the project table stays `id` and `name`.

### Constitution and GETTING_STARTED

Section 1 product sentence adds Wounded pipelines last. Section 5 notes selected projects in the roster file. GETTING_STARTED lists **Build (Read)** for this tab. `constitution.spec.ts` updates the locked sentence and the PAT assertions.

Tab list `aria-label` becomes `Board`.

## Risks / Trade-offs

- [Build (Read) missing] → Dedicated 403 copy; other tabs stay up.
- [Large definition lists] → Saved projects only, concurrency 4, no log download.
- [Stale full-load specs still say five old tabs] → New independent-check requirement; do not copy the stale sentence onto this tab.
- [boardTabs loops in board-page.spec.ts] → Update every status map and loading-mark loop for `wounded`.
- [Project rename] → Store id and name; refresh name from the project list.
- [Settings add/remove does not refetch] → Same as the team roster; next full load or this-tab refresh.

## Migration Plan

Users add **Build (Read)** and pick projects in Settings. Empty project list is a prompt, not a scan. Rollback is reverting the tab, store table, reader, and docs. The `project` table can remain unused in sqlite if the code is reverted.
