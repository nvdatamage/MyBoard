# Tasks

## 1. Grouped comment tabs

- [x] 1.1 Add one shared checkbox, "Group by pull request", on Comments on my PRs and Replies to my comments. Off, the cards stay one list. On, walk the current newest-first list into full-width sections keyed by project, repository id, and pull request id, headed by the pull request number and title. Leave Approved PRs, Needs my review, and Team PRs unchanged. Keep the checkbox across a tab switch and do not store it. Verify `src/features/board/board-page.spec.ts`: the checkbox starts unchecked on Comments and is absent on Needs my review, two threads of one pull request share a section, pull request 10 in two repositories stays two sections, the section with the newer comment comes first, checking the box on Comments groups Replies, and an empty comment tab shows the checkbox and "Nothing matches."

- [x] 1.2 Stack those sections down the page and keep the existing card grid inside a section. Verify `src/styles/app.spec.ts` that the section spans the board width, and the page test from 1.1 still shows one heading per pull request.
