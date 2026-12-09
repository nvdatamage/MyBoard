# Spec Delta

## ADDED Requirements

### Requirement: Overflow line column
When a card shows `...{X} more` under linked work items, that line SHALL sit in the title column of the work-item grid. It SHALL NOT sit in the type column or the Work-label column.

#### Scenario: Overflow under titles
- **WHEN** a card has more than three linked work items
- **THEN** the `...{X} more` line aligns with the work-item titles
