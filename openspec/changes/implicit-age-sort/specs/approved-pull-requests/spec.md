# Spec Delta

## MODIFIED Requirements

### Requirement: Newest pull request first
Cards SHALL be ordered by the pull request's authored date, oldest first. Equal authored dates SHALL break by lower pull request id.

#### Scenario: Two pull requests
- **WHEN** one displayed pull request was authored after another
- **THEN** the older pull request's card appears first

#### Scenario: Equal authored dates
- **WHEN** two displayed pull requests share an authored date
- **THEN** the card with the lower pull request id appears first

## ADDED Requirements

### Requirement: Approved filters keep age order
Only mine SHALL keep the relative oldest-first order of the cards it shows. Checking it SHALL NOT sort by a different key.

#### Scenario: Only mine stays oldest first
- **WHEN** Only mine is checked and two of the current user's displayed pull requests have different authored dates
- **THEN** the older pull request's card still appears first

### Requirement: Approved sections walk the age list
Group by author SHALL walk the current oldest-first list. The section of the oldest card SHALL appear first. Cards inside a section SHALL stay oldest-first. The checkbox SHALL NOT sort by name or by newest first.

#### Scenario: Author sections follow the oldest card
- **WHEN** Group by author is checked and Pat's displayed pull request is older than Riley's
- **THEN** Pat's section appears first and cards inside each section stay oldest-first
