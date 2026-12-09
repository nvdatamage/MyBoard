# Spec Delta

## MODIFIED Requirements

### Requirement: Card opens a light comment modal
Activating the card, other than its Azure DevOps link and other than its copy control, SHALL open a light modal with the full formatted preview of the latest human comment and the same Azure DevOps link. That preview SHALL NOT be clamped to three lines. The modal surface SHALL be light rather than a dark panel. Activating the link SHALL NOT be required in order to open the modal. Activating the copy control SHALL NOT open the modal.

#### Scenario: Open the comment
- **WHEN** the user activates the card outside the Azure DevOps link and outside the copy control
- **THEN** a light modal opens with the full formatted comment and the thread link

#### Scenario: Copy control
- **WHEN** the user activates the copy control
- **THEN** the modal stays closed

#### Scenario: Close the modal
- **WHEN** the user dismisses the modal
- **THEN** the modal closes and the tab's cards remain
