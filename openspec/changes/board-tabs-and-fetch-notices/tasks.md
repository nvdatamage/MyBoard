# Tasks

## 1. Four tabs

- [x] 1.1 Show "Approved PRs", "Open PRs", "Comments on my PRs", and "Replies to my reviews" in that order, with "Approved PRs" selected on open. Remove "Needs my review" and the "Team PRs" label. Verify `src/features/board/board-page.spec.ts`: the tab order, the selected tab, and that "Needs my review" and "Team PRs" are absent. The "Group by pull request" checkbox stays on the two comment tabs and is absent on "Approved PRs".

- [x] 1.2 Rename the reply tab in policy and refresh behavior, and drop the pending-review list from the board. Full-load checks wait for four tabs. "Approved PRs" and "Open PRs" become ready before comment threads and do not change when threads arrive. Verify `src/modules/board-policy/board-policy.spec.ts` that a vote-0 review is not its own tab list, and `src/features/board/board-page.spec.ts` that the two pull-request tabs show their ready check before the comment tabs.

## 2. Approved PRs filters

- [x] 2.1 Default "Approved PRs" to the current user and saved teammates, using the existing approval rule. "Only mine" starts unchecked, is not stored, and limits the list to the current user's pull requests. Verify `src/modules/board-policy/board-policy.spec.ts`: a teammate's approved pull request is included while the filter is off, omitted while it is on, and an outside creator stays omitted. Verify `src/features/board/board-page.spec.ts` that the checkbox starts unchecked and remains on an empty tab.

- [x] 2.2 Add "Group by author" on "Approved PRs", unchecked by default and not stored. Off is one card grid. On walks the current list into full-width sections headed by the creator's name, or "?", with the newer creator's section first. Verify `src/features/board/board-page.spec.ts` for one section per creator and section order, and `src/styles/app.spec.ts` that a section spans the board width.

## 3. Open PRs filters

- [x] 3.1 Add "Only mine" and "Group by author" on "Open PRs" with the same off defaults and the same section rules as "Approved PRs". The two tabs do not share those checkboxes. Verify `src/features/board/board-page.spec.ts`: checking "Only mine" on "Approved PRs" leaves "Open PRs" unchecked, and a teammate's open pull request disappears from "Open PRs" only when that tab's box is checked.

- [x] 3.2 Add "Include all PRs I am tagged in", unchecked by default. On, and while "Only mine" is off, add an active pull request where the current user is a direct reviewer who has not declined, including another author's pull request, and show a team pull request that is also tagged only once. A group reviewer does not count. Checking "Only mine" unchecks the tag box and shows only the current user's pull requests. Checking the tag box while "Only mine" is on leaves "Only mine" checked and the tag box unchecked. Verify `src/modules/board-policy/board-policy.spec.ts` for the tagged inclusion, the duplicate, and the group reviewer, and `src/features/board/board-page.spec.ts` for both conflict clicks.

- [x] 3.3 Refresh "Approved PRs" from the current user and saved teammates, without comment threads. Refresh "Open PRs" from that creator set, and also from reviewer pull requests only while the tag box is on. Changing the tag box refreshes "Open PRs". "Only mine" and "Group by author" do not. Verify `src/features/board/load-board.spec.ts` for those scopes.

## 4. Fetch notice

- [x] 4.1 Replace the banner above the tabs with a dark yellow exclamation immediately before the Settings gear. Its accessible name is "Fetch problems". It is absent when there is no failure. Activating it lists each existing failure sentence on its own line, including "Could not read project Example.Core." and "Could not read project Example.LoganProject.", and does not open Settings. Activating it again hides the list. The text does not contain the token. Verify `src/features/board/board-page.spec.ts` for the missing banner, the two project lines, and the toggle, and `src/styles/app.spec.ts` that the icon is dark yellow.
