# Spec Delta

## MODIFIED Requirements

### Requirement: Count follows the list
The number SHALL change when that tab's card list changes. It SHALL be the length of the list on the tab, not a separate tally. On Comments on my PRs the number SHALL be the length of the visible list, including the extra threads while `Include all active comments` is checked.

#### Scenario: List grows
- **WHEN** "Needs my review" changes from 0 cards to 2 cards
- **THEN** its corner number changes from 0 to 2

#### Scenario: Checkbox widens Comments on my PRs
- **WHEN** Comments on my PRs shows 1 unanswered card and the user checks Include all active comments and one extra thread appears
- **THEN** that tab's corner shows 2

### Requirement: Read only and token stays on the server
The board SHALL NOT send the access token to the browser. The only Azure DevOps write controls on the page SHALL be Reply and Resolve (`fixed`). The page SHALL NOT offer a control that votes or edits a work item.

#### Scenario: Loaded page
- **WHEN** the board has loaded
- **THEN** the page contains no access token and no control that votes or edits a work item
