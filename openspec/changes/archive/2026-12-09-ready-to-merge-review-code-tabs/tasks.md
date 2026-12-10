# Tasks

## 1. Membership skip

- [x] 1.1 In `teamPullRequests`, skip a pull request that `approvedPullRequests` would include: active, creator is the current user or a saved teammate, and `isApproved`. Do not skip in `taggedPullRequests` or `openCards()`. Do not retune `orderPullRequestsByAge`. Verify `board-policy.spec.ts`: an approved teammate, the current user's approved pull request, and an approved draft are on the approved list and absent from the team list; an unapproved teammate stays on the team list; an outside creator who is a direct reviewer and would pass `isApproved` stays on the tagged list and off the approved list.

## 2. Labels

- [x] 2.1 Change `boardTabs` labels to `Ready to merge` and `Review code`. Keep ids `approved` and `team`. Update tests that find those tabs by accessible name in `board-page.spec.ts`, `load-board.spec.ts`, and pull-request card specs. Add one `board-page.spec.ts` case: a card present on the approved list and absent from the team list is not rendered under Review code. Do not add a client-side skip. Verify those tests pass.

- [x] 2.2 Update constitution section 1 and the matching string in `src/constitution.spec.ts` so the product sentence names Ready to merge and Review code. Update the one roster sentence in `GETTING_STARTED.md`. Verify `constitution.spec.ts` still matches section 1.

## 3. Checks

- [x] 3.1 Run `pnpm lint`, `pnpm typecheck`, and `pnpm test`. Lint and test exit 0. Typecheck may exit 2 only on the known keep-debt pair (`close` on HTMLElement in `board-page.spec.ts`, `organization` `string | undefined` in `client.ts`). Do not patch those two. Do not edit another change directory.

## Workflow follow-up

- Archive this change only after the user asks, once the work has been reviewed and landed.
- A later archive of `board-tabs-and-fetch-notices`, `implicit-age-sort`, or `merge-conflict-indicator` must not restore `Approved PRs` / `Open PRs` or put approved team cards back on Review code.
