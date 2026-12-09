# Spec Delta

## Purpose

Shows the pull request creator on Needs my review, and opens the pull request from the card without a separate text link.

## ADDED Requirements

### Requirement: Creator on the card
Each Needs my review card SHALL show the pull request creator's display name and profile icon. The icon SHALL be the creator's avatar when an image is available, and initials from the display name when it is not. A missing display name SHALL use "?".

#### Scenario: Creator with an image
- **WHEN** the tab shows a pull request whose creator has a display name and an image
- **THEN** the card shows that name and that image

#### Scenario: Creator without an image
- **WHEN** the creator has a display name and no image
- **THEN** the card shows that name and initials from the display name

#### Scenario: Missing display name
- **WHEN** the creator has no display name
- **THEN** the card shows "?"

### Requirement: No pull-request text link
A Needs my review card SHALL NOT include the text "Open this pull request in Azure DevOps". Activating the card SHALL open that pull request in a new browser tab and SHALL NOT open a modal. Activating a link inside the description SHALL NOT open the pull request from the card.

#### Scenario: No text link
- **WHEN** the tab shows a pull request
- **THEN** the card does not show "Open this pull request in Azure DevOps"

#### Scenario: Activate the card
- **WHEN** the user activates the card
- **THEN** the pull request opens in a new browser tab and no modal appears

#### Scenario: Description link
- **WHEN** the user activates a link inside the description
- **THEN** that activation does not open the pull request from the card
