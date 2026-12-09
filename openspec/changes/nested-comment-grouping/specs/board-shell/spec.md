# Spec Delta

## MODIFIED Requirements

### Requirement: Retro card grid
Each tab SHALL list its items as a grid of large white cards under a purple header. Card text SHALL be cool grey rather than black, and cards SHALL have a visible border. A comment tab that is grouping MAY stack full-width sections, including a section that contains sections. Cards inside a section SHALL keep that grid.

#### Scenario: A tab has items
- **WHEN** a tab has at least one item
- **THEN** those items appear as large white cards in a grid with cool grey text

#### Scenario: Nested comment sections
- **WHEN** a comment tab groups by author and by pull request
- **THEN** author sections stack down the page, each contains pull-request sections, and cards inside those inner sections stay a card grid
