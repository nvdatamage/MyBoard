# Spec Delta

## MODIFIED Requirements

### Requirement: Card opens the pull request
Activating a card, other than its copy control, SHALL open that pull request in Azure DevOps in a new browser tab. The tab SHALL NOT open a modal. Activating the copy control SHALL NOT open the pull request.

#### Scenario: Activate a card
- **WHEN** the user activates a card outside the copy control
- **THEN** the pull request opens in a new browser tab and no modal appears

#### Scenario: Copy control
- **WHEN** the user activates the copy control
- **THEN** no new browser tab opens

### Requirement: No pull-request text link
A Needs my review card SHALL NOT include the text "Open this pull request in Azure DevOps". Activating the card, other than its copy control, SHALL open that pull request in a new browser tab and SHALL NOT open a modal. Activating a link inside the description SHALL NOT open the pull request from the card. Activating the copy control SHALL NOT open the pull request.

#### Scenario: No text link
- **WHEN** the tab shows a pull request
- **THEN** the card does not show "Open this pull request in Azure DevOps"

#### Scenario: Activate the card
- **WHEN** the user activates the card outside the copy control
- **THEN** the pull request opens in a new browser tab and no modal appears

#### Scenario: Description link
- **WHEN** the user activates a link inside the description
- **THEN** that activation does not open the pull request from the card

#### Scenario: Copy control
- **WHEN** the user activates the copy control
- **THEN** no new browser tab opens
