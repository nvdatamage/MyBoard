# Spec Delta

## MODIFIED Requirements

### Requirement: Newest reply first
Cards SHALL be ordered by the publish time of the comment displayed on the card, oldest first. Equal publish times SHALL break by lower pull request id, then lower thread id.

#### Scenario: Two replies
- **WHEN** one displayed reply was published after another
- **THEN** the earlier reply's card appears first

#### Scenario: Equal publish times
- **WHEN** two displayed replies share a publish time and have different pull request ids
- **THEN** the card with the lower pull request id appears first

## ADDED Requirements

### Requirement: Reply sections walk the age list
Group by author and Group by pull request SHALL walk the current oldest-first list. The section of the oldest card SHALL appear first. Cards inside a section SHALL stay oldest-first. Nested author then pull-request sections SHALL follow the same walk. Those checkboxes SHALL NOT sort by name or by newest first.

#### Scenario: Author sections follow the oldest card
- **WHEN** Group by author is checked and Pat's displayed reply is older than Riley's
- **THEN** Pat's section appears first and cards inside each section stay oldest-first

#### Scenario: Pull request sections follow the oldest card
- **WHEN** Group by pull request is checked and pull request 10's displayed reply is older than pull request 12's
- **THEN** pull request 10's section appears first
