# board-shell Specification

## Purpose

Gives the current user one local page that holds the pull-request tabs and presents every card in the same retro layout.

## Requirements

### Requirement: Single board page
The board SHALL be one page with five tabs in this order: "Ready to merge", "Review code", "Comments on my PRs", "Replies to my reviews", and "Wounded pipelines". Settings SHALL NOT be a tab. The page SHALL NOT show "Needs my review", "Team PRs", "Approved PRs", "Open PRs", or "Replies to my comments".

#### Scenario: Open the board
- **WHEN** the user opens the board
- **THEN** the page shows those five tabs in that order and "Ready to merge" is selected

### Requirement: Switching tabs does not reload
Selecting a tab SHALL show that tab's latest loaded items and SHALL NOT start another Azure DevOps reload.

#### Scenario: Switch after a load
- **WHEN** the user selects "Approved PRs" after a load has finished
- **THEN** that tab's items appear and no new reload starts

### Requirement: Retro card grid
Each tab SHALL list its items as a grid of large white cards under a purple header. Card text SHALL be cool grey rather than black, and cards SHALL have a visible border.

#### Scenario: A tab has items
- **WHEN** a tab has at least one item
- **THEN** those items appear as large white cards in a grid with cool grey text

### Requirement: Empty tab
A tab whose reload finishes with no matches SHALL say that nothing matches, and SHALL NOT show another tab's cards.

#### Scenario: No matches
- **WHEN** "Approved PRs" finishes loading with no matches
- **THEN** that tab shows an empty message and no cards

### Requirement: Failed reload keeps the last result
After items are showing, a failed reload SHALL keep those items and SHALL show an error that does not contain the access token. A failed first load SHALL show that error and no cards.

#### Scenario: Refresh fails after items loaded
- **WHEN** a reload fails after items were shown
- **THEN** the previous items remain and an error appears without the token

#### Scenario: First load fails
- **WHEN** the first load fails
- **THEN** the board shows an error without the token and shows no cards

### Requirement: Missing token
When no Azure DevOps token is configured, the board SHALL tell the user to set `CLAUDE_ADO_PAT` in the environment and restart. The page SHALL NOT include a field for a token.

#### Scenario: Token is unset
- **WHEN** the user opens the board and no token is configured
- **THEN** the page tells them to set `CLAUDE_ADO_PAT` and restart, and it has no token field

### Requirement: Read only and token stays on the server
The board SHALL NOT send the access token to the browser. The only Azure DevOps write controls on the page SHALL be Reply and Resolve (`fixed`). The page SHALL NOT offer a control that votes or edits a work item.

#### Scenario: Loaded page
- **WHEN** the board has loaded
- **THEN** the page contains no access token and no control that votes or edits a work item

### Requirement: Current user comes from the token
The board SHALL treat the Azure DevOps identity that owns the token as the current user. It SHALL NOT ask for a user name or id.

#### Scenario: Reload with a valid token
- **WHEN** a reload starts with a valid token
- **THEN** the board uses that token's identity as the current user and shows no identity form

### Requirement: Partial project failure
When one project cannot be read and another can, the board SHALL show the items it loaded and SHALL name the project that failed.

#### Scenario: One project fails
- **WHEN** project Alpha cannot be read and project Beta can
- **THEN** Beta's matching cards appear and the error names Alpha

### Requirement: Central time
A comment date and time on the board SHALL use the America/Chicago zone and SHALL label CST or CDT for that instant.

#### Scenario: Summer instant
- **WHEN** a shown comment was published at 2026-07-15T20:30:00Z
- **THEN** the board shows 3:30 PM CDT

#### Scenario: Winter instant
- **WHEN** a shown comment was published at 2026-01-15T20:30:00Z
- **THEN** the board shows 2:30 PM CST

### Requirement: Project and repository labels
A card SHALL always show the project name. It SHALL show the repository name only when that name differs from the project name, ignoring case.

#### Scenario: Names differ only by case
- **WHEN** the project is "MyBoard" and the repository is "myboard"
- **THEN** the card shows the project and does not show a separate repository

#### Scenario: Names differ
- **WHEN** the project is "Platform" and the repository is "api"
- **THEN** the card shows Platform and api

### Requirement: Linked work items
A card SHALL list linked work items by type priority. When none are linked, the card SHALL say that no work items are linked. When three or fewer are linked, the card SHALL show each of those after ranking. When more than three are linked, the card SHALL show the first two of that ranked list and a third line `...{X} more`, where X is how many are not shown.

#### Scenario: Two linked work items
- **WHEN** a pull request links bug 10 "Login fails" and user story 12 "Save draft"
- **THEN** the card shows both numbers, titles, and types, with the user story above the bug

#### Scenario: No linked work items
- **WHEN** a pull request has no linked work items
- **THEN** the card says that no work items are linked

#### Scenario: Two features among five
- **WHEN** a pull request has five linked work items and two of them are features
- **THEN** the card shows those two features and a third line `...3 more`

#### Scenario: Feature and bug among seven
- **WHEN** a pull request has seven linked work items: one feature, one bug, and five tasks
- **THEN** the card shows the feature, then the bug, then a third line `...5 more`

#### Scenario: Exactly three
- **WHEN** a pull request has three linked work items: two user stories and one bug
- **THEN** the card shows both user stories, then the bug, and does not show `...{X} more`

### Requirement: Work item type rank
Feature SHALL rank first, then Story, then Bug, then Task. Matching SHALL be case-insensitive. Story SHALL include `User Story` and `Story`. Types that are not in that list SHALL rank after Task. Items of the same rank SHALL keep their original order.

#### Scenario: User Story before Bug
- **WHEN** a card lists a Bug and a User Story
- **THEN** the User Story appears above the Bug

#### Scenario: Unknown type after Task
- **WHEN** a card lists a Task and an Epic and there is room for both
- **THEN** the Task appears above the Epic

### Requirement: Azure DevOps links open a new tab
Activating an Azure DevOps link SHALL open that URL in a new browser tab and SHALL leave the board in place.

#### Scenario: Activate a link
- **WHEN** the user activates an Azure DevOps link on a card or in a detail view
- **THEN** the browser opens that URL in a new tab and the board stays where it is

### Requirement: Count corner
Each tab SHALL have a small top-right block filled with `#563373`, on a selected tab and on an unselected tab. The block SHALL show the number of cards in that tab in a light color. The number SHALL include 0.

#### Scenario: Selected tab with items
- **WHEN** "Comments on my PRs" is selected and has 3 cards
- **THEN** its top-right block is `#563373` and shows 3

#### Scenario: Unselected empty tab
- **WHEN** "Approved PRs" is not selected and has no cards
- **THEN** its top-right block is `#563373` and shows 0

### Requirement: Count follows the list
The number SHALL change when that tab's card list changes. It SHALL be the length of the list on the tab, not a separate tally. On Comments on my PRs the number SHALL be the length of the visible list, including the extra threads while `Include all active comments` is checked.

#### Scenario: List grows
- **WHEN** "Needs my review" changes from 0 cards to 2 cards
- **THEN** its corner number changes from 0 to 2

#### Scenario: Checkbox widens Comments on my PRs
- **WHEN** Comments on my PRs shows 1 unanswered card and the user checks Include all active comments and one extra thread appears
- **THEN** that tab's corner shows 2

### Requirement: Refresh progress uses the same corner
While a tab is showing a loading mark or a green check for refresh progress, that corner SHALL show the mark instead of the number. When the progress marks clear, the corner SHALL show the number again, including 0.

#### Scenario: Tab is loading
- **WHEN** "Replies to my comments" is showing its loading mark
- **THEN** its corner shows the loading mark and does not show the number

#### Scenario: Progress has cleared
- **WHEN** the refresh progress marks have cleared and "Replies to my comments" has no cards
- **THEN** its corner shows 0

### Requirement: Full load starts progress on every card tab
Opening the board, including a browser reload, SHALL share one progress sequence. As soon as it starts, the refresh icon's accessible name SHALL be "Refreshing", the icon SHALL be unavailable, and every card tab SHALL show a loading mark in its top-right corner. The icon SHALL NOT display the words "Refresh" or "Refreshing". An icon click SHALL NOT start this full load.

#### Scenario: First paint
- **WHEN** the user opens the board and the load has not finished
- **THEN** the icon's accessible name is "Refreshing" and each card tab shows a loading mark

#### Scenario: Browser reload
- **WHEN** the user reloads the page in the browser
- **THEN** every card tab shows a loading mark and the selected tab stays selected

### Requirement: Pull-request tabs become ready first
On a full load, "Approved PRs", "Needs my review", and "Team PRs" SHALL show a green check, and SHALL show their new cards, when the pull requests and their work items have been read. They SHALL NOT wait for comment threads.

#### Scenario: Work items are in and threads are not
- **WHEN** pull requests and work items have been read on a full load and comment threads have not
- **THEN** "Approved PRs", "Needs my review", and "Team PRs" show a green check and their new cards, and the two comment tabs still show a loading mark

### Requirement: Comment tabs become ready after threads
On a full load, "Comments on my PRs" and "Replies to my comments" SHALL show a green check, and SHALL show their new cards, when the comment threads for the included pull requests have been read.

#### Scenario: Threads arrive
- **WHEN** the comment threads have been read after the pull-request tabs are already ready
- **THEN** the two comment tabs show a green check and their new cards

### Requirement: Needs my review is corrected when threads arrive
When comment threads have been read on a full load, "Needs my review" SHALL be replaced using the same inclusion rule on those threads. A pull request that phase one showed because its threads were still empty SHALL leave the tab when those threads contain a human comment by the current user. "Approved PRs" SHALL stay on the phase-one list.

#### Scenario: A vote-0 review already has the user's comment
- **WHEN** phase one included a pull request on "Needs my review" and phase two finds a human comment by the current user on it
- **THEN** "Needs my review" no longer shows that pull request

#### Scenario: Approved list is stable
- **WHEN** comment threads have been read on a full load
- **THEN** "Approved PRs" still shows the cards phase one published

### Requirement: Previous cards stay until that tab is ready
While a tab shows a loading mark, its previous cards SHALL stay visible. On a first load, that tab SHALL show no cards and SHALL NOT say "Nothing matches." A failed project SHALL NOT stop the tab from becoming ready, and the banner SHALL name that project.

#### Scenario: Refresh keeps the last cards
- **WHEN** a tab already has cards and a full load is in progress
- **THEN** those cards remain until that tab shows its check

#### Scenario: First load is blank
- **WHEN** the board is opening and a tab still shows a loading mark
- **THEN** that tab shows no cards and does not say "Nothing matches."

#### Scenario: One project fails
- **WHEN** one project cannot be read and the rest of that tab's phase finishes
- **THEN** the tab shows its check and the banner names the failed project

### Requirement: Checks clear together
On a full load, each green check SHALL stay visible until all five card tabs show one. The checks SHALL then remain visible together and SHALL clear together. After they clear, no loading mark remains and the icon's accessible name is "Refresh". A refresh of one tab SHALL clear that tab's check on its own.

#### Scenario: Last tab turns ready
- **WHEN** the fifth card tab shows its green check on a full load
- **THEN** all five checks are visible before the icon's accessible name is "Refresh"

#### Scenario: Progress ends
- **WHEN** the full-load checks clear
- **THEN** no tab shows a loading mark or a check, and the icon's accessible name is "Refresh"

### Requirement: Loading tab is dim
While a tab shows its loading mark, that tab's fill and label SHALL be slightly dimmer than the same tab when it is idle. The count corner SHALL stay at full strength. A selected loading tab SHALL stay selected and SHALL still be dimmer than a selected idle tab.

#### Scenario: One tab is still loading
- **WHEN** "Comments on my PRs" shows a loading mark and "Approved PRs" is idle
- **THEN** the Comments fill and label are dimmer than the Approved fill and label, and both count corners are the same strength

#### Scenario: The selected tab is loading
- **WHEN** the selected tab shows a loading mark
- **THEN** that tab stays selected and its fill and label are dimmer than they are after the mark becomes a check

### Requirement: Loading mark moves
The loading mark SHALL be an open arc that moves. It SHALL NOT be a complete circle that sits still. When the user prefers reduced motion, the arc SHALL pulse instead of spinning, and it SHALL NOT close into a complete circle.

#### Scenario: Motion is allowed
- **WHEN** a tab shows a loading mark and the user has not requested reduced motion
- **THEN** the mark is an open arc that keeps turning

#### Scenario: Reduced motion
- **WHEN** a tab shows a loading mark and the user prefers reduced motion
- **THEN** the mark pulses and is not a complete still circle

### Requirement: Ready tab lights up
When a tab becomes ready, its fill and label SHALL return to the idle brightness at the same time the green check appears. On a full load, the check SHALL stay until every card tab is ready, and the checks SHALL clear together. On a refresh of one tab, that tab's check SHALL clear on its own. After a tab's check clears, the corner SHALL show that tab's count, including 0.

#### Scenario: This tab is ready and another is not
- **WHEN** a full load shows a green check on "Approved PRs" and a comment tab still shows a loading mark
- **THEN** "Approved PRs" is at idle brightness with the green check, and the comment tab stays dim with its moving mark

#### Scenario: Progress ends
- **WHEN** the checks clear
- **THEN** every tab that was in that load is at idle brightness and each of those corners shows its count

### Requirement: Header owner icon
When the token owner's identity is known, the header SHALL show a 48px square profile icon immediately left of the "MyBoard" heading. The icon SHALL use the same square picture-or-initials treatment as other profile icons on the board.

#### Scenario: Loaded board with known owner
- **WHEN** the board has loaded with a valid token owner
- **THEN** a square profile icon sits immediately left of the "MyBoard" heading

#### Scenario: Same square as other photos
- **WHEN** the header shows the owner icon and Settings shows Me
- **THEN** both icons are square and the same size

### Requirement: Header owner icon omitted when unknown
When the token owner's identity is not known, the header SHALL NOT show a profile icon. The "MyBoard" heading and Settings gear SHALL remain.

#### Scenario: Identity unknown
- **WHEN** the board cannot identify the token owner
- **THEN** the header has no profile icon and still shows "MyBoard" and the Settings gear

### Requirement: Header owner photo fallback
When the header shows the owner icon and the photo cannot load, the icon SHALL show initials from the owner's display name. When that name is empty, the icon SHALL show "?".

#### Scenario: Missing photo
- **WHEN** the owner is known and the photo fails to load
- **THEN** the header icon shows initials

#### Scenario: Empty name
- **WHEN** the owner is known and the display name is empty
- **THEN** the header icon shows "?"

### Requirement: Header owner icon is decorative
The header profile icon SHALL NOT open Settings or any other control. The Settings gear SHALL remain the control that opens Settings. The header SHALL NOT add the owner's display name next to the wordmark.

#### Scenario: Icon is not a control
- **WHEN** the header shows the owner icon
- **THEN** the icon is not a button and the Settings gear still opens Settings

#### Scenario: Wordmark stays MyBoard
- **WHEN** the header shows the owner icon
- **THEN** the heading text is still "MyBoard" with no display name beside it

### Requirement: Board tab list name
The tab list's accessible name SHALL be "Board". It SHALL NOT be "My pull requests".

#### Scenario: Tab list name
- **WHEN** the board is shown
- **THEN** the tab list's accessible name is "Board"
