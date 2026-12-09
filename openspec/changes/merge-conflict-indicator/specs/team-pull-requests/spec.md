# Spec Delta

## MODIFIED Requirements

### Requirement: Team card
Each card SHALL be the same pull-request article used by the other pull-request tabs. It SHALL show the creator's name and profile icon, including when the creator is the current user. A draft SHALL show the yellow Draft badge. The card SHALL NOT include the text "Open this pull request in Azure DevOps". Activating the card, other than its copy control, a link inside the description, or the merge-conflict mark, SHALL open the pull request in a new tab. When the pull request has unresolved merge conflicts, the article SHALL show a non-interactive red exclamation point and the exact text `*Has merge conflicts` on the right of the same row as the creator photo and name, at the bottom of the card. The mark SHALL NOT open a tab or a modal. A pull request that is not in conflict SHALL NOT show that mark. Comment cards SHALL NOT show it.

#### Scenario: Author row
- **WHEN** Team PRs shows a pull request
- **THEN** the card shows that creator's name and icon

#### Scenario: Draft
- **WHEN** the pull request is a draft
- **THEN** the card shows the Draft badge

#### Scenario: Copy control
- **WHEN** the user activates the copy control
- **THEN** no new browser tab opens

#### Scenario: Conflict mark
- **WHEN** the user activates the merge-conflict mark
- **THEN** no new browser tab opens

#### Scenario: Open PRs with conflicts
- **WHEN** Open PRs shows a pull request whose merge status is conflicts
- **THEN** the card shows a red exclamation point and `*Has merge conflicts` on the right of the author row

#### Scenario: Open PRs without conflicts
- **WHEN** Open PRs shows a pull request whose merge status is not conflicts
- **THEN** the card does not show `*Has merge conflicts`

#### Scenario: Draft and conflicts
- **WHEN** that pull request is a draft and has merge conflicts
- **THEN** the card shows the yellow Draft badge and the red conflict mark
