# Spec Delta

## MODIFIED Requirements

### Requirement: Single board page
The board SHALL be one page with four tabs in this order: "Ready to merge", "Review code", "Comments on my PRs", and "Replies to my reviews". Settings SHALL NOT be a tab. The page SHALL NOT show "Needs my review", "Team PRs", "Approved PRs", "Open PRs", or "Replies to my comments".

#### Scenario: Open the board
- **WHEN** the user opens the board
- **THEN** the page shows those four tabs in that order and "Ready to merge" is selected
