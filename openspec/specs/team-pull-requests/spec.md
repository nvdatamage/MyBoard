# team-pull-requests Specification

## Purpose

Lists the active pull requests created by the current user or a saved teammate, including drafts, on a Team PRs tab.

## Requirements

### Requirement: Team PRs tab
The board SHALL show "Review code" as the second card tab, after "Ready to merge". Settings SHALL NOT be a tab. The tab SHALL use the same count notch as the other card tabs, including zero. The page SHALL NOT show a tab labeled "Team PRs".

#### Scenario: Tab order
- **WHEN** the board is shown
- **THEN** "Review code" is the second tab and the tab list has no Settings tab

### Requirement: Team inclusion
The tab SHALL list active pull requests, including drafts, whose creator is the current user or a saved teammate, except a pull request that Ready to merge includes. Completed, abandoned, and outside-creator pull requests SHALL stay off while the tag box is off. Only mine SHALL keep only the current user's remaining cards.

#### Scenario: Teammate's active pull request
- **WHEN** a saved teammate created an active pull request that is not approved and "Only mine" is off
- **THEN** "Review code" shows it

#### Scenario: Approved teammate stays off
- **WHEN** a saved teammate created an active pull request that Ready to merge includes
- **THEN** "Review code" does not show it

#### Scenario: Only mine
- **WHEN** "Only mine" is on and a saved teammate created an active unapproved pull request
- **THEN** "Review code" does not show it

#### Scenario: Outside creator
- **WHEN** someone outside the team created a pull request, a teammate is a reviewer, and "Include all PRs I am tagged in" is off
- **THEN** "Review code" does not show it

#### Scenario: Abandoned
- **WHEN** a teammate's pull request is abandoned or completed
- **THEN** "Review code" does not show it

#### Scenario: Empty roster
- **WHEN** no teammate is saved and the current user has an active unapproved pull request
- **THEN** "Review code" shows that pull request

### Requirement: Team card
Each card SHALL be the same pull-request article used by the other pull-request tabs. It SHALL show the creator's name and profile icon, including when the creator is the current user. A draft SHALL show the yellow Draft badge. The card SHALL NOT include the text "Open this pull request in Azure DevOps". Activating the card, other than its copy control or a link inside the description, SHALL open the pull request in a new tab.

#### Scenario: Author row
- **WHEN** "Review code" shows a pull request
- **THEN** the card shows that creator's name and icon

#### Scenario: Draft
- **WHEN** the pull request is a draft
- **THEN** the card shows the Draft badge

#### Scenario: Copy control
- **WHEN** the user activates the copy control
- **THEN** no new browser tab opens

### Requirement: Ready with pull requests
"Review code" SHALL become ready when pull requests and work items are read, together with "Ready to merge". It SHALL NOT wait for comment threads. Refresh SHALL replace the list. A project that fails SHALL be named, and pull requests from other projects SHALL still appear.

#### Scenario: Threads still loading
- **WHEN** pull requests are read and comment threads are not
- **THEN** "Review code" shows its cards and a ready check

### Requirement: Empty team tab
When no pull request matches, the tab SHALL show "Nothing matches."

#### Scenario: Nobody has an active pull request
- **WHEN** the shown set has no active pull requests
- **THEN** the tab shows "Nothing matches."

### Requirement: Ready to merge cards stay off Review code
Review code SHALL omit every pull request that Ready to merge includes. Checking Only mine on Ready to merge SHALL NOT put those cards onto Review code. An outside creator the current user reviews SHALL stay on Review code when Include all PRs I am tagged in is on, even when the votes would match Ready to merge.

#### Scenario: Current user's approved pull request
- **WHEN** the current user created an active approved pull request
- **THEN** Ready to merge shows it and Review code does not

#### Scenario: Approved draft
- **WHEN** that same vote pattern is on a draft a teammate created
- **THEN** Ready to merge shows it and Review code does not

#### Scenario: Only mine on Ready to merge
- **WHEN** Only mine is on for Ready to merge and a teammate's approved pull request is hidden there
- **THEN** Review code still does not show that pull request

#### Scenario: Tagged outside creator stays
- **WHEN** Include all PRs I am tagged in is on and an outside creator's pull request would pass the approval votes
- **THEN** Review code shows it and Ready to merge does not
