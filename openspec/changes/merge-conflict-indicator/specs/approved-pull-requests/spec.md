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

### Requirement: Card opens the pull request
Activating a card, other than its copy control, a link inside the description, or the merge-conflict mark, SHALL open that pull request in Azure DevOps in a new browser tab. The tab SHALL NOT open a modal. Activating the copy control SHALL NOT open the pull request. The merge-conflict mark SHALL NOT open a tab or a modal.

#### Scenario: Activate a card
- **WHEN** the user activates a card outside the copy control, a link inside the description, or the merge-conflict mark
- **THEN** the pull request opens in a new browser tab and no modal appears

#### Scenario: Copy control
- **WHEN** the user activates the copy control
- **THEN** no new browser tab opens

#### Scenario: Conflict mark
- **WHEN** the user activates the merge-conflict mark
- **THEN** no new browser tab opens

### Requirement: No pull-request text link
An Approved PRs card SHALL NOT include the text "Open this pull request in Azure DevOps". Activating the card, other than its copy control, a link inside the description, or the merge-conflict mark, SHALL open that pull request in a new browser tab and SHALL NOT open a modal. Activating a link inside the description SHALL NOT open the pull request from the card. Activating the copy control SHALL NOT open the pull request. Activating the merge-conflict mark SHALL NOT open the pull request from the card.

#### Scenario: No text link
- **WHEN** the tab shows a pull request
- **THEN** the card does not show "Open this pull request in Azure DevOps"

#### Scenario: Activate the card
- **WHEN** the user activates the card outside the copy control, a link inside the description, or the merge-conflict mark
- **THEN** the pull request opens in a new browser tab and no modal appears

#### Scenario: Description link
- **WHEN** the user activates a link inside the description
- **THEN** that activation does not open the pull request from the card

#### Scenario: Copy control
- **WHEN** the user activates the copy control
- **THEN** no new browser tab opens

#### Scenario: Conflict mark
- **WHEN** the user activates the merge-conflict mark
- **THEN** no new browser tab opens
