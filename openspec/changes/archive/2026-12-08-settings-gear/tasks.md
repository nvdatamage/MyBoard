# Tasks

## 1. Gear and modal

- [x] 1.1 Remove the Settings tab. Add a gear button with accessible name "Settings" immediately after Refresh. Open a light modal with the existing roster panel, using the comment dialog's placement. Close it from Close, the backdrop, and Escape without changing the selected pull-request tab. Drop Settings from the constitution tab sentence. Verify `board-page.spec.ts`: there is no Settings tab, the gear follows Refresh, opening it leaves Team PRs selected, and Close returns to that tab.

## 2. Separate lists

- [x] 2.1 Hide saved ids from the search results. Choosing a result only adds that person and removes them from the results. Head the search area "Manage your team", with the heading, then the search field, then the results. Put an `<hr>` after that whole section, after the results, so the rule ends the section and does not sit under the heading. After the rule, put saved teammates in a "Your team" block that is visually separate from the results, with the secondary mauve mix as its fill. Keep "Your pull requests are always included." Replace the test that removes a person by clicking the search result again. Verify `settings-panel.spec.ts`: a saved person is absent from results, choosing a result adds them and hides them, Remove still drops them from "Your team", and the modal order is the "Manage your team" heading, the search field, the results, a horizontal rule, then "Your team".
