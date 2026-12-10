# Tasks

## 1. Project store and settings

- [x] 1.1 Add `project` (`id`, `name`) to `openTeamStore` in the same `data/team.sqlite`, with list/add/remove. Refresh the stored name when the same id is saved again. Verify `team-store.spec.ts` covers add, remove, persist, and that teammate operations still work on the same file.
- [x] 1.2 Expose list/add/remove/search for projects through roster actions. Search uses `GET /_apis/projects`, two-character floor, prefix match, cap 20, hide saved. Verify action tests stub `fetch` the way `client.spec.ts` already does and never call the network.
- [x] 1.3 Clone the Manage your team section as Manage my projects after an `hr` below Your team. Same classes and search rhythm. Heading `Manage my projects`, saved heading `Your projects`, accessible name `Search projects`, project logo in the avatar slot and initials when that logo is missing, Remove on saved rows, no Me row. Verify `settings-panel.spec.ts` for order, add, remove, hidden saved results, and that Manage your team remains first.

## 2. Build read and policy

- [x] 2.1 Zod-parse build definitions with `includeLatestBuilds`. Map 403 to a Build (Read) message that does not fail the git loaders. Per-project failures name the project and keep other projects' cards. Empty saved list returns no HTTP. Verify `client.spec.ts` and `mapper.spec.ts` for failed latest, succeeded latest, canceled, in-progress, never-run, 403, one-project failure, and empty saved list.
- [x] 2.2 In board-policy, keep only `latestBuild.result === "failed"`, sort oldest `finishTime` then lower definition id, and set the run URL (`_links.web.href` on `dev.azure.com`, else `/_build/results?buildId={id}&view=results`). Verify `board-policy.spec.ts` for the filter, sort, folder path, and URL.

## 3. Tab, card, and loaders

- [x] 3.1 Add `WoundedPipelineCard` as `article.card` with pipeline name, project, run number, Central Time finish, folder when not `\`, and `window.open` to the run URL. No author, work items, description, or copy. Verify a sibling `*.spec.ts` for click, fields, and folder.
- [x] 3.2 Add tab id `wounded`, label `Wounded pipelines`, last in `boardTabs`. Accessible name `Board`. Landing tab stays Ready to merge. Own loader started on full load and on refresh of this tab only. Independent check. Empty copy `Choose projects in Settings.` vs `Nothing matches.` Dim and count like the others. Verify `board-page.spec.ts` inventory, landing tab, refresh scope, empty states, dim/count, and that a slow pipeline read does not hold Ready to merge.

## 4. Constitution and getting started

- [x] 4.1 Update `constitution.md` section 1 to name five tabs with Wounded pipelines last, and section 5 so the roster file also stores selected projects. Verify `constitution.spec.ts` matches the new product sentence and still rejects Approved PRs / Open PRs / Team PRs / Needs my review.
- [x] 4.2 Document **Build (Read)** in `GETTING_STARTED.md` for this tab. Verify `constitution.spec.ts` PAT assertions include Build (Read) and still include Code, Work Items, Pull Request Threads, Identity, and Graph.

## 5. Checks

- [x] 5.1 Run `pnpm lint`, `pnpm typecheck`, and `pnpm test`. Lint and test exit 0. Typecheck may exit 2 only on the known keep-debt pair (`close` on HTMLElement in `board-page.spec.ts`, `organization` `string | undefined` in `client.ts`). Do not patch those two. Do not edit `header-profile-picture` or another change directory. No test calls the network.

## Workflow follow-up

- Archive this change only after the user asks, once the work has been reviewed and landed.
