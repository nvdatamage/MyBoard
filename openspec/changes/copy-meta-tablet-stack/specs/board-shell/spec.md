# Spec Delta

## MODIFIED Requirements

### Requirement: Retro card grid
Each tab SHALL list its items as a grid of large white cards under a purple header. Card text SHALL be cool grey rather than black, and cards SHALL have a visible border. At a tablet or small-desktop viewport of 1024px or less, the board SHALL use a single card column. Wider viewports SHALL keep the existing auto-fit grid with a 440px minimum track.

#### Scenario: A tab has items
- **WHEN** a tab has at least one item
- **THEN** those items appear as large white cards in a grid with cool grey text

#### Scenario: Tablet board is one column
- **WHEN** the viewport is 1024px wide or narrower
- **THEN** `.board` is one card column
