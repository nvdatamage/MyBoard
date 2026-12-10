# Tasks

## 1. Card flag

- [x] 1.1 Add required `hasWaitingForAuthor` to `PullRequestCard`, set it in `pullRequestCard` when any mapped reviewer has `vote === -5`, and keep it through `proxyPullRequestCard`. Verify `board-policy.spec.ts` covers: one `-5` is true; two `-5` is true; votes `0`, `5`, `10`, and `-10` are false; nested `votedFor` `-5` is false; a declined reviewer with `-5` is true. Do not send `reviewers` on the card.
- [x] 1.2 Set `hasWaitingForAuthor: false` on every hand-built `PullRequestCard` fixture in `board-policy.spec.ts`, `board-page.spec.ts`, `pull-request-card.spec.ts`, `load-board.spec.ts`, and `board-functions.spec.ts` unless that case asserts the flag. Verify those files typecheck against the required field.

## 2. Review code checkbox

- [x] 2.1 Add a Review code signal next to `openOnlyMine`, default false, not stored, kept across refresh. Put a checkbox labeled `Waiting for author` last in that tab's filter row. Verify `board-page.spec.ts`: the control is last on Review code, starts unchecked, is absent from Ready to merge and both comment tabs, stays checked after refresh, and is unchecked after a full remount.
- [x] 2.2 In `openCards()`, after merge, age order, and Only mine, keep only cards with `hasWaitingForAuthor` when the box is on. Do not make it mutually exclusive with Only mine or Include all PRs I am tagged in. Verify `board-page.spec.ts`: a `-5` card remains; `0`/`5`/`10`/`-10` cards drop; Only mine intersection; tagged intersection; oldest-first still holds; Group by author omits an author with no remaining cards; the Review code notch matches the remaining count; zero remaining cards show "Nothing matches." Query by the name `Waiting for author`.

## 3. Checks

- [x] 3.1 Run `pnpm lint`, `pnpm typecheck`, and `pnpm test`. Lint and test exit 0. Typecheck may exit 2 only on the known keep-debt pair (`close` on HTMLElement in `board-page.spec.ts`, `organization` `string | undefined` in `client.ts`). Do not patch those two. Do not edit another change directory. Do not add a badge, a new Azure DevOps call, or a constitution edit.

## Workflow follow-up

- Archive this change only after the user confirms the landed work is good.
