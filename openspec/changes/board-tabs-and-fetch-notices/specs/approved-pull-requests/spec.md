# Spec Delta

## MODIFIED Requirements

### Requirement: Approved pull request with no blocking vote
"Approved PRs" SHALL include an active pull request, including a draft, when at least one reviewer vote is 10, every required reviewer vote is 10, no reviewer vote is -5 or -10, and no required reviewer has declined. While "Only mine" is off, the creator SHALL be the current user or a saved teammate. While "Only mine" is on, the creator SHALL be the current user.

#### Scenario: Required reviewers approved
- **WHEN** the current user created an active pull request, every required reviewer voted 10, and no reviewer voted -5 or -10
- **THEN** the tab shows that pull request

#### Scenario: Teammate while Only mine is off
- **WHEN** "Only mine" is off and a saved teammate created an active pull request with that vote pattern
- **THEN** the tab shows that pull request

#### Scenario: Teammate while Only mine is on
- **WHEN** "Only mine" is on and a saved teammate created that same pull request
- **THEN** the tab does not show that pull request

#### Scenario: Draft that is approved
- **WHEN** that same vote pattern is on a draft the current user created
- **THEN** the tab shows that pull request

#### Scenario: No required reviewers, one approval
- **WHEN** the pull request has no required reviewers, one reviewer voted 10, and no reviewer voted -5 or -10
- **THEN** the tab shows that pull request

#### Scenario: Optional suggestion does not block
- **WHEN** every required reviewer voted 10 and an optional reviewer voted 5
- **THEN** the tab shows that pull request

#### Scenario: Failing build does not remove it
- **WHEN** the vote pattern matches and a build on the pull request has failed
- **THEN** the tab still shows that pull request

### Requirement: Blocking votes and incomplete approval stay off the tab
The tab SHALL omit the pull request when any reviewer voted -5 or -10, when a required reviewer voted 0 or 5, when a required reviewer declined, when no reviewer voted 10, or when the creator is outside the current user and the saved teammates. A group's vote SHALL be the reviewer entry's vote. Votes nested under that group SHALL NOT be judged as extra reviewers.

#### Scenario: Waiting for author
- **WHEN** any reviewer, required or optional, voted -5
- **THEN** the tab does not show that pull request

#### Scenario: Rejected
- **WHEN** any reviewer voted -10
- **THEN** the tab does not show that pull request

#### Scenario: Required reviewer only suggested
- **WHEN** a required reviewer voted 5 and every other required reviewer voted 10
- **THEN** the tab does not show that pull request

#### Scenario: Required reviewer has not voted
- **WHEN** a required reviewer voted 0
- **THEN** the tab does not show that pull request

#### Scenario: Someone else's pull request
- **WHEN** a saved teammate created the pull request and "Only mine" is off
- **THEN** the tab shows it

#### Scenario: Outside the team
- **WHEN** someone who is not the current user and not a saved teammate created the pull request
- **THEN** the tab does not show it

#### Scenario: Completed pull request
- **WHEN** the pull request is completed or abandoned
- **THEN** the tab does not show it

## ADDED Requirements

### Requirement: Only mine on Approved PRs
"Approved PRs" SHALL show a checkbox labeled "Only mine". It SHALL be unchecked when the page opens, and the choice SHALL NOT be stored. The checkbox SHALL stay visible when the tab has no cards.

#### Scenario: Starts off
- **WHEN** the user opens the board
- **THEN** "Only mine" on "Approved PRs" is unchecked

#### Scenario: Empty tab
- **WHEN** "Approved PRs" has no cards
- **THEN** "Only mine" is still shown

### Requirement: Group Approved PRs by author
"Approved PRs" SHALL show a checkbox labeled "Group by author". It SHALL be unchecked when the page opens, and the choice SHALL NOT be stored. While it is unchecked, the tab SHALL show one card grid and no author heading. While it is checked, the tab SHALL walk the current list into one full-width section per creator, headed by that creator's display name, with the card grid inside the section. A missing display name SHALL use "?".

#### Scenario: Starts off
- **WHEN** the user opens "Approved PRs"
- **THEN** "Group by author" is unchecked and the cards are one grid

#### Scenario: Two creators
- **WHEN** the checkbox is checked and the tab shows pull requests by two creators
- **THEN** the page shows two stacked sections, each headed by that creator's name

#### Scenario: Newer card first
- **WHEN** the checkbox is checked and one creator's newer pull request is ahead of another creator's card in the current list
- **THEN** the section for the newer card's creator comes first
