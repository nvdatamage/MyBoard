# Spec Delta

## MODIFIED Requirements

### Requirement: Single board page
The board SHALL be one page with five tabs in this order: "Ready to merge", "Review code", "Comments on my PRs", "Replies to my reviews", and "Wounded pipelines". Settings SHALL NOT be a tab. The page SHALL NOT show "Needs my review", "Team PRs", "Approved PRs", "Open PRs", or "Replies to my comments".

#### Scenario: Open the board
- **WHEN** the user opens the board
- **THEN** the page shows those five tabs in that order and "Ready to merge" is selected

## ADDED Requirements

### Requirement: Board tab list name
The tab list's accessible name SHALL be "Board". It SHALL NOT be "My pull requests".

#### Scenario: Tab list name
- **WHEN** the board is shown
- **THEN** the tab list's accessible name is "Board"
