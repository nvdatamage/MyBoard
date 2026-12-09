# Tasks

## 1. Paste text

- [x] 1.1 Carry the paste fields on the cards. Comment cards gain the pull request description, the raw repository name, the thread status, and the creator name. Pull request cards gain the raw repository name and the creator name. Team cards gain whether the current user created the pull request. Approved cards set the creator name and leave the visible author unset. Verify `src/modules/board-policy/board-policy.spec.ts`: a repository whose name matches the project is still on the card, an approved card has the creator name and no author, and a team card records the creator flag.

- [x] 1.2 Add the pure paste builder. Verify `src/modules/board-policy/board-policy.spec.ts` for Needs my review (`Mode: review-others`, org, project, repository, number, title, draft, author, work item, full description), a blank description and no work items (`Description: none`, `Work items: none`), Comments on my PRs (`Mode: own-pr`, thread, Active, file range, full comment text), a thread with no file (`File: none`), Replies (`Mode: resolve-threads`, the user's comment before the later reply), Team PRs for someone else and for the current user, and Approved (`Mode: none`, the creator name, and the approved sentence).

## 2. Copy button

- [x] 2.1 Add the small clipboard button at the end of the card's first fact line, exclude it from the card's pointer and keyboard open handler, and report "Copied" or "Could not copy." Verify `src/features/board/comment-card.spec.ts` and `src/features/board/pull-request-card.spec.ts`: the accessible name and hover text are "Copy Agent Metadata", activating it does not open the modal or a browser tab, a resolved clipboard reports "Copied", a rejected clipboard says "Could not copy." and that text does not contain the title, and an approved card still shows no creator name while its paste contains that name.
