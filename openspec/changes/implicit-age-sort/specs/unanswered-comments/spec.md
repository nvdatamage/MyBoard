# Spec Delta

## MODIFIED Requirements

### Requirement: Newest unanswered comment first
Cards SHALL be ordered by the publish time of the comment displayed on the card, oldest first. Equal publish times SHALL break by lower pull request id, then lower thread id.

#### Scenario: Two comments
- **WHEN** one displayed comment was published after another
- **THEN** the earlier comment's card appears first

#### Scenario: Equal publish times
- **WHEN** two displayed comments share a publish time and have different pull request ids
- **THEN** the card with the lower pull request id appears first

## ADDED Requirements

### Requirement: Comment filters keep age order
Only mine does not apply on this tab. Include all active comments SHALL keep the relative oldest-first order of the cards it shows. Checking it SHALL NOT sort by a different key.

#### Scenario: Wider list stays oldest first
- **WHEN** Include all active comments is checked and two displayed comments have different publish times
- **THEN** the earlier comment's card still appears first

### Requirement: Comment sections walk the age list
Group by author and Group by pull request SHALL walk the current oldest-first list. The section of the oldest card SHALL appear first. Cards inside a section SHALL stay oldest-first. Nested author then pull-request sections SHALL follow the same walk. Those checkboxes SHALL NOT sort by name or by newest first.

#### Scenario: Author sections follow the oldest card
- **WHEN** Group by author is checked and Pat's displayed comment is older than Riley's
- **THEN** Pat's section appears first and cards inside each section stay oldest-first

#### Scenario: Pull request sections follow the oldest card
- **WHEN** Group by pull request is checked and pull request 10's displayed comment is older than pull request 12's
- **THEN** pull request 10's section appears first

#### Scenario: Nested sections follow the oldest card
- **WHEN** both Group by author and Group by pull request are checked and Pat's older comment is on pull request 12
- **THEN** Pat's section appears first and that inner pull-request section follows the walked list
