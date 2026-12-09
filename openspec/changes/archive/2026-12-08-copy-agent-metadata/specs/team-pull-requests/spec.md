# Spec Delta

## MODIFIED Requirements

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
