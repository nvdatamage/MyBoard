# Tasks

## 1. Two-phase read

- [x] 1.1 Add `readPullRequests` and `readThreads` on the Azure DevOps reader. `readPullRequests` stops before threads. `readThreads` loads threads for the pull requests it is given, four at a time. Verify a fixture test shows the pull-request phase making no thread request, and the thread phase requesting threads only for those pull requests.
- [x] 1.2 Publish approved and a provisional pending from phase one. Publish unanswered, replies, and the corrected pending from phase two. Approved stays the phase-one list. Verify a loader test with a fake reader returns the two pull-request tabs before threads are supplied, the comment tabs after, and a vote-0 review that the user already commented on leaves Needs my review only after threads arrive.

## 2. Tab marks

- [x] 2.1 Drive `BoardPage` from a per-tab status. The initial load and Refresh set every tab to loading and the button to "Refreshing". Verify `board-page.spec.ts` shows a loading mark on all four tabs and keeps the selected tab.
- [x] 2.2 When phase one resolves, show a green check and the new cards on "Approved PRs" and "Needs my review" while the comment tabs still show a loading mark. When phase two resolves, check those two, show their cards, and replace "Needs my review" from the second board build. Approved stays the phase-one list. Verify the component test covers that order, that previous cards stay during loading, and that a first load does not say "Nothing matches."
- [x] 2.3 Keep the four checks visible, then clear them together after 700ms and set the button back to "Refresh". Verify the test with fake timers sees all four checks before the button reads "Refresh", and sees no marks afterward. A named project failure still lets the phase finish.
