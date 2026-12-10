# Spec Delta

## MODIFIED Requirements

### Requirement: Approved pull request with no blocking vote
"Ready to merge" SHALL include an active pull request, including a draft, when at least one reviewer vote is 10, every required reviewer vote is 10, no reviewer vote is -5 or -10, and no required reviewer has declined. While "Only mine" is off, the creator SHALL be the current user or a saved teammate. While "Only mine" is on, the creator SHALL be the current user.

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

### Requirement: No creator row
A Ready to merge card SHALL NOT show the pull request creator's name or profile icon.

#### Scenario: Own pull request
- **WHEN** the tab shows one of the current user's pull requests
- **THEN** the card shows no creator name and no creator icon

#### Scenario: Teammate pull request
- **WHEN** the tab shows a saved teammate's pull request
- **THEN** the card shows no creator name and no creator icon
