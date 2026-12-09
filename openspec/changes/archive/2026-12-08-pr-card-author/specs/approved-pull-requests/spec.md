# Spec Delta

## Purpose

Opens an approved pull request from the card itself, without a creator row or a separate text link.

## ADDED Requirements

### Requirement: No creator row
An Approved PRs card SHALL NOT show the pull request creator's name or profile icon.

#### Scenario: Own pull request
- **WHEN** the tab shows one of the current user's pull requests
- **THEN** the card shows no creator name and no creator icon

### Requirement: No pull-request text link
An Approved PRs card SHALL NOT include the text "Open this pull request in Azure DevOps". Activating the card SHALL open that pull request in a new browser tab and SHALL NOT open a modal. Activating a link inside the description SHALL NOT open the pull request from the card.

#### Scenario: No text link
- **WHEN** the tab shows a pull request
- **THEN** the card does not show "Open this pull request in Azure DevOps"

#### Scenario: Activate the card
- **WHEN** the user activates the card
- **THEN** the pull request opens in a new browser tab and no modal appears

#### Scenario: Description link
- **WHEN** the user activates a link inside the description
- **THEN** that activation does not open the pull request from the card
