# team-pull-requests Specification

## Purpose

Lists the active pull requests created by the current user or a saved teammate, including drafts, on a Team PRs tab.

## Requirements

### Requirement: Team PRs tab
The board SHALL show a Team PRs tab after "Replies to my comments". It SHALL be the fifth card tab. Settings SHALL NOT be a tab. The tab SHALL use the same count notch as the other card tabs, including zero.

#### Scenario: Tab order
- **WHEN** the board is shown
- **THEN** Team PRs is the fifth tab and the tab list has no Settings tab

### Requirement: Team inclusion
The tab SHALL list active pull requests, including drafts, whose creator is the current user or a saved teammate. Completed and abandoned pull requests SHALL stay off. A pull request created by someone outside the team SHALL stay off even when a teammate is a reviewer. An empty roster SHALL still include the current user's active pull requests.

#### Scenario: Teammate's active pull request
- **WHEN** a saved teammate created an active pull request
- **THEN** Team PRs shows it

#### Scenario: Outside creator
- **WHEN** someone outside the team created a pull request and a teammate is a reviewer
- **THEN** Team PRs does not show it

#### Scenario: Abandoned
- **WHEN** a teammate's pull request is abandoned or completed
- **THEN** Team PRs does not show it

#### Scenario: Empty roster
- **WHEN** no teammate is saved and the current user has an active pull request
- **THEN** Team PRs shows that pull request

### Requirement: Team card
Each card SHALL be the same pull-request article used by the other pull-request tabs. It SHALL show the creator's name and profile icon, including when the creator is the current user. A draft SHALL show the yellow Draft badge. The card SHALL NOT include the text "Open this pull request in Azure DevOps". Activating the card, other than its copy control or a link inside the description, SHALL open the pull request in a new tab.

#### Scenario: Author row
- **WHEN** Team PRs shows a pull request
- **THEN** the card shows that creator's name and icon

#### Scenario: Draft
- **WHEN** the pull request is a draft
- **THEN** the card shows the Draft badge

#### Scenario: Copy control
- **WHEN** the user activates the copy control
- **THEN** no new browser tab opens

### Requirement: Ready with pull requests
Team PRs SHALL become ready when pull requests and work items are read, together with the other pull-request tabs. It SHALL NOT wait for comment threads. Refresh SHALL replace the list. A project that fails SHALL be named, and pull requests from other projects SHALL still appear.

#### Scenario: Threads still loading
- **WHEN** pull requests are read and comment threads are not
- **THEN** Team PRs shows its cards and a ready check

### Requirement: Empty team tab
When no pull request matches, the tab SHALL show "Nothing matches."

#### Scenario: Nobody has an active pull request
- **WHEN** the team has no active pull requests
- **THEN** the tab shows "Nothing matches."
