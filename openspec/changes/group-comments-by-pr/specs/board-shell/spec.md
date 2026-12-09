# Spec Delta

## MODIFIED Requirements

### Requirement: Retro card grid
Each tab SHALL list its items as a grid of large white cards under a purple header, except a comment tab while it is grouped by pull request. A grouped comment tab SHALL stack one full-width section per pull request down the page, and the cards inside a section SHALL be large white cards. Card text SHALL be cool grey rather than black, and cards SHALL have a visible border.

#### Scenario: A tab has items
- **WHEN** a tab has at least one item and that tab is not a grouped comment tab
- **THEN** those items appear as large white cards in a grid with cool grey text

#### Scenario: Grouped comment tab
- **WHEN** "Comments on my PRs" is grouped and has cards from two pull requests
- **THEN** those pull requests appear as two sections stacked down the page, and the cards inside a section are large white cards
