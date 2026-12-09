# Spec Delta

## MODIFIED Requirements

### Requirement: Single board page
The board SHALL be one page with four tabs in this order: "Approved PRs", "Open PRs", "Comments on my PRs", and "Replies to my reviews". Settings SHALL NOT be a tab. The page SHALL NOT show "Needs my review", "Team PRs", or "Replies to my comments".

#### Scenario: Open the board
- **WHEN** the user opens the board
- **THEN** the page shows those four tabs in that order and "Approved PRs" is selected

### Requirement: Retro card grid
Each tab SHALL list its items as a grid of large white cards under a purple header, except while that tab is grouped into sections. A sectioned tab SHALL stack full-width sections down the page, and the cards inside a section SHALL be large white cards. Card text SHALL be cool grey rather than black, and cards SHALL have a visible border.

#### Scenario: A tab has items
- **WHEN** a tab has at least one item and that tab is not sectioned
- **THEN** those items appear as large white cards in a grid with cool grey text

#### Scenario: Sectioned tab
- **WHEN** "Approved PRs" is grouped by author and has cards from two creators
- **THEN** those creators appear as two sections stacked down the page, and the cards inside a section are large white cards

### Requirement: Failed reload keeps the last result
After items are showing, a failed reload SHALL keep those items and SHALL show the failure in the fetch notice, not in a banner above the tabs. The notice SHALL NOT contain the access token. A failed first load SHALL show that notice and no cards.

#### Scenario: Refresh fails after items loaded
- **WHEN** a reload fails after items were shown
- **THEN** the previous items remain and the fetch notice lists the failure without the token

#### Scenario: First load fails
- **WHEN** the first load fails
- **THEN** the board shows the failure in the fetch notice without the token and shows no cards

#### Scenario: No banner
- **WHEN** a reload fails
- **THEN** the page has no error banner above the tabs

### Requirement: Partial project failure
When one project cannot be read and another can, the board SHALL show the items it loaded and SHALL name the failed project as its own line in the fetch notice.

#### Scenario: One project fails
- **WHEN** project Alpha cannot be read and project Beta can
- **THEN** Beta's matching cards appear and the fetch notice lists "Could not read project Alpha."

### Requirement: Count follows the list
The number SHALL change when that tab's card list changes. It SHALL be the length of the list on the tab, not a separate tally.

#### Scenario: List grows
- **WHEN** "Open PRs" changes from 0 cards to 2 cards
- **THEN** its corner number changes from 0 to 2

### Requirement: Refresh progress uses the same corner
While a tab is showing a loading mark or a green check for refresh progress, that corner SHALL show the mark instead of the number. When the progress marks clear, the corner SHALL show the number again, including 0.

#### Scenario: Tab is loading
- **WHEN** "Replies to my reviews" is showing its loading mark
- **THEN** its corner shows the loading mark and does not show the number

#### Scenario: Progress has cleared
- **WHEN** the refresh progress marks have cleared and "Replies to my reviews" has no cards
- **THEN** its corner shows 0

### Requirement: Pull-request tabs become ready first
On a full load, "Approved PRs" and "Open PRs" SHALL show a green check, and SHALL show their new cards, when the pull requests and their work items have been read. They SHALL NOT wait for comment threads.

#### Scenario: Work items are in and threads are not
- **WHEN** pull requests and work items have been read on a full load and comment threads have not
- **THEN** "Approved PRs" and "Open PRs" show a green check and their new cards, and the two comment tabs still show a loading mark

### Requirement: Comment tabs become ready after threads
On a full load, "Comments on my PRs" and "Replies to my reviews" SHALL show a green check, and SHALL show their new cards, when the comment threads for the included pull requests have been read.

#### Scenario: Threads arrive
- **WHEN** the comment threads have been read after the pull-request tabs are already ready
- **THEN** the two comment tabs show a green check and their new cards

### Requirement: Previous cards stay until that tab is ready
While a tab shows a loading mark, its previous cards SHALL stay visible. On a first load, that tab SHALL show no cards and SHALL NOT say "Nothing matches." A failed project SHALL NOT stop the tab from becoming ready, and the fetch notice SHALL name that project.

#### Scenario: Refresh keeps the last cards
- **WHEN** a tab already has cards and a full load is in progress
- **THEN** those cards remain until that tab shows its check

#### Scenario: First load is blank
- **WHEN** the board is opening and a tab still shows a loading mark
- **THEN** that tab shows no cards and does not say "Nothing matches."

#### Scenario: One project fails
- **WHEN** one project cannot be read and the rest of that tab's phase finishes
- **THEN** the tab shows its check and the fetch notice names the failed project

### Requirement: Checks clear together
On a full load, each green check SHALL stay visible until all four card tabs show one. The checks SHALL then remain visible together and SHALL clear together. After they clear, no loading mark remains and the icon's accessible name is "Refresh". A refresh of one tab SHALL clear that tab's check on its own.

#### Scenario: Last tab turns ready
- **WHEN** the fourth card tab shows its green check on a full load
- **THEN** all four checks are visible before the icon's accessible name is "Refresh"

#### Scenario: Progress ends
- **WHEN** the full-load checks clear
- **THEN** no tab shows a loading mark or a check, and the icon's accessible name is "Refresh"

## ADDED Requirements

### Requirement: Fetch notice
A fetch failure SHALL be listed by a dark yellow exclamation button placed immediately before the Settings gear. The button's accessible name SHALL be "Fetch problems". The button SHALL be absent when there is no failure. Activating it SHALL show each failure message on its own line and SHALL NOT open Settings. Activating it again SHALL hide that list. The page SHALL NOT show those messages in a banner above the tabs.

#### Scenario: Several projects fail
- **WHEN** a refresh cannot read Example.Core and Example.LoganProject
- **THEN** the exclamation is visible and activating it lists "Could not read project Example.Core." and "Could not read project Example.LoganProject." on separate lines

#### Scenario: No failure
- **WHEN** the latest load reports no failure
- **THEN** the header has no "Fetch problems" button and no error banner above the tabs

## REMOVED Requirements

### Requirement: Needs my review is corrected when threads arrive
**Reason**: The "Needs my review" tab is removed.
**Migration**: "Open PRs" does not drop a card because the current user commented. "Approved PRs" still keeps the list published before threads are read.
