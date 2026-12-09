# Tasks

## 1. Rank and cap

- [x] 1.1 Add `displayedWorkItems` in `src/modules/board-policy/board-policy.ts`. Rank Feature, Story (`User Story` and `Story`), Bug, Task, then unknown, case-insensitive, stable within a rank. Return all sorted items when length is 0–3. When length is greater than 3, return the first two and `hiddenCount = length - 2`. Do not mutate the input array. Verify `src/modules/board-policy/board-policy.spec.ts` for empty, 1, 2, exactly 3 (two user stories then a bug), 4, two features among five (`...3 more` count), one feature and one bug among seven (`...5 more` count), User Story vs Story as the same rank, and Task above Epic when both fit.

## 2. Card display

- [x] 2.1 Render `displayedWorkItems` from `WorkItems`. Keep “No linked work items” when the list is empty. Show type, id, and title for returned items. When `hiddenCount` is greater than 0, add a third line whose text is exactly `...{X} more` with no Work label. Verify `src/features/board/work-items.spec.ts` for the empty copy, exactly three rows with no overflow, and five items showing two features plus `...3 more`.
- [x] 2.2 If the overflow line needs a class on `.work`, add it in `src/styles/app.css` next to `.work` only. Do not edit `.copy-meta`. Verify `src/styles/app.spec.ts` only if a new overflow class exists.
