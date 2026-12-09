# Spec Delta

## Purpose

Lists open pull requests where the current user is a direct reviewer and has not yet reviewed them by comment, vote, or decline.

## ADDED Requirements

### Requirement: Review not started
"Needs my review" SHALL include an active pull request, including a draft, when the current user's identity is a reviewer on that pull request, the user has no human comment on it, the user's vote is 0, and the user has not declined.

#### Scenario: Tagged and not started
- **WHEN** an active pull request lists the current user as a reviewer with vote 0, the user has not declined, and the user has no human comment on it
- **THEN** the tab shows that pull request

#### Scenario: Draft review
- **WHEN** that same reviewer state is on a draft
- **THEN** the tab shows that pull request

#### Scenario: Own pull request still counts when tagged
- **WHEN** the current user created the pull request and is also a direct reviewer who has not voted, declined, or commented
- **THEN** the tab shows that pull request

### Requirement: Started reviews and indirect tags stay off the tab
The tab SHALL omit a pull request when the user is not a direct reviewer, when the user has a human comment on it, when the user's vote is 10, 5, -5, or -10, or when the user has declined. Membership in a group reviewer, without the user's own reviewer entry, SHALL NOT count as being tagged.

#### Scenario: Already approved
- **WHEN** the current user's vote is 10 or 5
- **THEN** the tab does not show that pull request

#### Scenario: Waiting or rejected
- **WHEN** the current user's vote is -5 or -10
- **THEN** the tab does not show that pull request

#### Scenario: Commented without voting
- **WHEN** the current user has a human comment on the pull request and vote 0
- **THEN** the tab does not show that pull request

#### Scenario: Only a system comment
- **WHEN** the current user's only comment is a system comment and the vote is still 0
- **THEN** the tab shows that pull request

#### Scenario: Declined
- **WHEN** the current user has declined the review
- **THEN** the tab does not show that pull request

#### Scenario: Group reviewer only
- **WHEN** a group the user belongs to is the reviewer and the user has no reviewer entry
- **THEN** the tab does not show that pull request

#### Scenario: Completed pull request
- **WHEN** the pull request is completed or abandoned
- **THEN** the tab does not show it

### Requirement: Pull request card
Each card SHALL be an article. It SHALL show the pull request number, title, project and repository labels, and linked work items. When the description is non-empty, it SHALL show that description as a formatted preview clamped to three lines. It SHALL NOT show a commenter, a snippet, or a thread number.

#### Scenario: Card fields
- **WHEN** the tab shows a pull request with a non-empty description
- **THEN** the card shows its number, title, project label, work items, and a three-line formatted description, and shows no commenter or snippet

#### Scenario: Empty description
- **WHEN** the description is empty or whitespace
- **THEN** the card shows no description preview

### Requirement: Card opens the pull request
Activating a card SHALL open that pull request in Azure DevOps in a new browser tab. The tab SHALL NOT open a modal.

#### Scenario: Activate a card
- **WHEN** the user activates a card
- **THEN** the pull request opens in a new browser tab and no modal appears

### Requirement: Newest pull request first
Cards SHALL be ordered by pull request creation time, newest first.

#### Scenario: Two pull requests
- **WHEN** one displayed pull request was created after another
- **THEN** the newer pull request's card appears first
