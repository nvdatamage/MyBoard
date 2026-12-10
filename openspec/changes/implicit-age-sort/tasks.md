# Tasks

## 1. Age compare in board-policy

- [x] 1.1 Add `createdAt` to `PullRequestCard`, set it in `pullRequestCard`, and keep it through `proxyPullRequestCard`. Do not render it. Verify TypeScript still types the card and `pull-request-card.tsx` has no time element.
- [x] 1.2 Flip unanswered, active-comments, replies, and approved list builders to oldest-first on the existing keys (displayed comment ISO `publishedAt`, pull request authored `createdAt`), with ties broken by lower `pullRequestId` then lower `threadId`. Verify `board-policy.spec.ts`: "orders newest unanswered comment first", the wider-list sort, "orders newest pull request first", and "orders newest reply first" now expect oldest-first.
- [x] 1.3 Sort Open PRs by authored date after merging team and tagged cards. Use one policy function from `openPullRequests` and from `BoardPage.openCards`. Replace "sorts by pull request id descending" with authored-date order (those three fixtures share one `createdAt`, so the id tie-break is 10, 20, 30). Add a case where an older tagged pull request sits above a younger team pull request. Verify those `board-policy.spec.ts` assertions pass.

## 2. Page walk and filters

- [x] 2.1 Keep groupers as walks of the list they are given. Change a page grouping test only when it still assumes newest-first from the policy list. Add a `board-page.spec.ts` case whose `createdAt` values put a tagged card above a team card when Include all PRs I am tagged in is on. Verify that case and the remaining grouping tests pass.
- [x] 2.2 Leave `applyReply` and `dropResolved` in-place. Verify existing reply and resolve page tests still pass without a reshuffle.

## 3. Checks

- [x] 3.1 Run `pnpm lint`, `pnpm typecheck`, and `pnpm test`. Lint and test exit 0. Typecheck may exit 2 only on the known keep-debt pair (`close` on HTMLElement in `board-page.spec.ts`, `organization` `string | undefined` in `client.ts`). Do not patch those two. Do not edit another change directory.

## Workflow follow-up

- Archive this change only after the user asks, once the work has been reviewed and landed.
