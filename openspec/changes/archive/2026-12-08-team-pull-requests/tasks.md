# Tasks

Apply `team-roster` first.

## 1. Inclusion

- [x] 1.1 Add `teamPullRequests` in `src/modules/board-policy/board-policy.ts`. Keep active pull requests whose creator is the current user or a saved teammate, including drafts. Set the author on every card. Sort by pull request id descending. Exclude completed, abandoned, and outside creators. Verify `board-policy.spec.ts` for a teammate pull request, the current user's pull request when the roster is empty, an outside creator who has a teammate reviewer, and an abandoned pull request.

## 2. Fetch

- [x] 2.1 Read saved teammate ids at the start of `readPullRequests` and add one active `creatorId` query per id inside each project. Do not add teammate reviewer queries. On a roster read failure, still return the current user's pull requests and name the roster error. Verify `client.spec.ts` with a fake fetch: a teammate creator query is issued, a teammate reviewer query is not, and duplicate ids collapse to one pull request.

## 3. Tab

- [x] 3.1 Insert Team PRs before Settings. Publish it from phase one, proxy the author image, and leave it unchanged when threads arrive. Update the constitution tab sentence to place Team PRs before Settings. Verify `board-page.spec.ts`: the tab order, the notch, a draft badge, the creator name, no "Open this pull request in Azure DevOps" text, the card opens the pull request, a description link does not, and the tab is ready before comment threads return.
