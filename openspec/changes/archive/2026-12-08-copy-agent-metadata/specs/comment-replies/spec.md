# Spec Delta

## MODIFIED Requirements

### Requirement: Modal shows the conversation
Activating the card, other than its Azure DevOps link and other than its copy control, SHALL open a light modal. The modal SHALL show each human comment from the current user's first human comment through the end of the thread, in time order. Each of those comments SHALL show its author's name, profile icon, Central Time, and full formatted preview. That preview SHALL NOT be clamped to three lines. The modal SHALL include the thread's Azure DevOps link.

#### Scenario: Original comment then the reply
- **WHEN** the user opens a thread where the current user commented and Riley replied, by activating the card outside the copy control
- **THEN** the light modal shows the current user's comment first and Riley's reply after it, with name, icon, Central Time, and the full formatted preview on both

#### Scenario: Copy control
- **WHEN** the user activates the copy control
- **THEN** the modal stays closed

#### Scenario: Close the modal
- **WHEN** the user dismisses the modal
- **THEN** the modal closes and the tab's cards remain
