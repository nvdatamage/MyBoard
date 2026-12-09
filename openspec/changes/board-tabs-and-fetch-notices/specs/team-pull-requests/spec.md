# Spec Delta

## MODIFIED Requirements

### Requirement: Team PRs tab
The board SHALL show "Open PRs" as the second card tab, after "Approved PRs". Settings SHALL NOT be a tab. The tab SHALL use the same count notch as the other card tabs, including zero. The page SHALL NOT show a tab labeled "Team PRs".

#### Scenario: Tab order
- **WHEN** the board is shown
- **THEN** "Open PRs" is the second tab and the tab list has no Settings tab

### Requirement: Team inclusion
While "Only mine" and "Include all PRs I am tagged in" are off, the tab SHALL list active pull requests, including drafts, whose creator is the current user or a saved teammate. Completed and abandoned pull requests SHALL stay off. An outside creator SHALL stay off while the tag box is off. An empty roster SHALL still include the current user's active pull requests. While "Only mine" is on, the tab SHALL list only active pull requests the current user created.

#### Scenario: Teammate's active pull request
- **WHEN** a saved teammate created an active pull request and "Only mine" is off
- **THEN** "Open PRs" shows it

#### Scenario: Only mine
- **WHEN** "Only mine" is on and a saved teammate created an active pull request
- **THEN** "Open PRs" does not show it

#### Scenario: Outside creator
- **WHEN** someone outside the team created a pull request, a teammate is a reviewer, and "Include all PRs I am tagged in" is off
- **THEN** "Open PRs" does not show it

#### Scenario: Abandoned
- **WHEN** a teammate's pull request is abandoned or completed
- **THEN** "Open PRs" does not show it

#### Scenario: Empty roster
- **WHEN** no teammate is saved and the current user has an active pull request
- **THEN** "Open PRs" shows that pull request

### Requirement: Team card
Each card SHALL be the same pull-request article used by the other pull-request tabs. It SHALL show the creator's name and profile icon, including when the creator is the current user. A draft SHALL show the yellow Draft badge. The card SHALL NOT include the text "Open this pull request in Azure DevOps". Activating the card SHALL open the pull request in a new tab. Activating a link inside the description SHALL NOT open the pull request from the card.

#### Scenario: Author row
- **WHEN** "Open PRs" shows a pull request
- **THEN** the card shows that creator's name and icon

#### Scenario: Draft
- **WHEN** the pull request is a draft
- **THEN** the card shows the Draft badge

### Requirement: Ready with pull requests
"Open PRs" SHALL become ready when pull requests and work items are read, together with "Approved PRs". It SHALL NOT wait for comment threads. Refresh SHALL replace the list. A project that fails SHALL be named in the fetch notice, and pull requests from other projects SHALL still appear.

#### Scenario: Threads still loading
- **WHEN** pull requests are read and comment threads are not
- **THEN** "Open PRs" shows its cards and a ready check

### Requirement: Empty team tab
When no pull request matches, the tab SHALL show "Nothing matches." The tab's checkboxes SHALL stay visible.

#### Scenario: Nobody has an active pull request
- **WHEN** the shown set has no active pull requests
- **THEN** the tab shows "Nothing matches." and still shows its checkboxes

## ADDED Requirements

### Requirement: Only mine on Open PRs
"Open PRs" SHALL show a checkbox labeled "Only mine". It SHALL be unchecked when the page opens, and the choice SHALL NOT be stored. Its state SHALL be independent of the "Only mine" checkbox on "Approved PRs".

#### Scenario: Starts off
- **WHEN** the user selects "Open PRs"
- **THEN** "Only mine" is unchecked

#### Scenario: Separate from Approved PRs
- **WHEN** the user checks "Only mine" on "Approved PRs" and then selects "Open PRs"
- **THEN** "Only mine" on "Open PRs" is still unchecked

### Requirement: Group Open PRs by author
"Open PRs" SHALL show a checkbox labeled "Group by author". It SHALL be unchecked when the page opens, and the choice SHALL NOT be stored. While it is unchecked, the tab SHALL show one card grid and no author heading. While it is checked, the tab SHALL walk the current list into one full-width section per creator, headed by that creator's display name, with the card grid inside the section. A missing display name SHALL use "?".

#### Scenario: Starts off
- **WHEN** the user opens "Open PRs"
- **THEN** "Group by author" is unchecked and the cards are one grid

#### Scenario: Two creators
- **WHEN** the checkbox is checked and the tab shows pull requests by two creators
- **THEN** the page shows two stacked sections, each headed by that creator's name

### Requirement: Include tagged pull requests
"Open PRs" SHALL show a checkbox labeled "Include all PRs I am tagged in". It SHALL be unchecked when the page opens, and the choice SHALL NOT be stored. While it is on and "Only mine" is off, the tab SHALL also include an active pull request the current user is directly reviewing and has not declined. A group reviewer SHALL NOT count. A pull request already on the team list SHALL appear once.

#### Scenario: Starts off
- **WHEN** the user opens "Open PRs"
- **THEN** "Include all PRs I am tagged in" is unchecked

#### Scenario: Outside author, user is tagged
- **WHEN** the checkbox is on and someone outside the team created an active pull request that lists the current user as a reviewer who has not declined
- **THEN** "Open PRs" shows that pull request

#### Scenario: Group tag does not count
- **WHEN** the checkbox is on and the current user is only a member of a group reviewer
- **THEN** "Open PRs" does not show that pull request for the tag

#### Scenario: Already on the team list
- **WHEN** the checkbox is on and the current user both created the pull request and is a reviewer on it
- **THEN** the tab shows that pull request once

### Requirement: Restrictive filter wins
"Only mine" and "Include all PRs I am tagged in" SHALL NOT both be on. "Only mine" is the more restrictive filter. Turning "Only mine" on SHALL turn "Include all PRs I am tagged in" off. Turning "Include all PRs I am tagged in" on while "Only mine" is on SHALL leave "Only mine" on and leave "Include all PRs I am tagged in" off. The control that is off SHALL be shown unchecked.

#### Scenario: Only mine clears the tag filter
- **WHEN** "Include all PRs I am tagged in" is on and the user checks "Only mine"
- **THEN** "Only mine" is checked, "Include all PRs I am tagged in" is unchecked, and the tab shows only the current user's pull requests

#### Scenario: Tag filter does not clear Only mine
- **WHEN** "Only mine" is on and the user checks "Include all PRs I am tagged in"
- **THEN** "Only mine" stays checked and "Include all PRs I am tagged in" stays unchecked
