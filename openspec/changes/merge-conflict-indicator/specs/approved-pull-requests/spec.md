# Spec Delta

## MODIFIED Requirements

### Requirement: Pull request card
Each card SHALL be an article. It SHALL show the pull request number, title, project and repository labels, and linked work items. When the description is non-empty, it SHALL show that description as a formatted preview clamped to three lines. It SHALL NOT show a commenter, a snippet, or a thread number. When the pull request has unresolved merge conflicts, the article SHALL show a non-interactive red exclamation point and the exact text `*Has merge conflicts` at the bottom right of the card. It SHALL NOT show the creator name or creator icon. A pull request that is not in conflict SHALL NOT show that mark.

#### Scenario: Card fields
- **WHEN** the tab shows a pull request with a non-empty description
- **THEN** the card shows its number, title, project label, work items, and a three-line formatted description, and shows no commenter or snippet

#### Scenario: Empty description
- **WHEN** the description is empty or whitespace
- **THEN** the card shows no description preview

#### Scenario: Approved PRs with conflicts
- **WHEN** Approved PRs shows a pull request whose merge status is conflicts
- **THEN** the card shows a red exclamation point and `*Has merge conflicts` at the bottom right and still shows no creator name or creator icon

#### Scenario: Approved PRs without conflicts
- **WHEN** Approved PRs shows a pull request whose merge status is not conflicts
- **THEN** the card does not show `*Has merge conflicts` and still shows no creator name or creator icon
