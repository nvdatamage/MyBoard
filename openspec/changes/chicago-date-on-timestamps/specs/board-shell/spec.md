# Spec Delta

## MODIFIED Requirements

### Requirement: Central time
A comment date and time on the board SHALL use the America/Chicago zone and SHALL label CST or CDT for that instant. When that instant's America/Chicago calendar day is neither the current Chicago day nor the previous Chicago calendar day, the label SHALL lead with the month, day, and year.

#### Scenario: Summer instant
- **WHEN** a shown comment was published at 2026-07-15T20:30:00Z and the label is produced at 2026-07-17T17:00:00Z
- **THEN** the board shows Jul 15, 2026, 3:30 PM CDT

#### Scenario: Winter instant
- **WHEN** a shown comment was published at 2026-01-15T20:30:00Z and the label is produced at 2026-01-17T17:00:00Z
- **THEN** the board shows Jan 15, 2026, 2:30 PM CST

#### Scenario: Future day
- **WHEN** a shown comment was published at 2026-07-15T20:30:00Z and the label is produced at 2026-07-14T17:00:00Z
- **THEN** the board shows Jul 15, 2026, 3:30 PM CDT

## ADDED Requirements

### Requirement: Today and Yesterday
When a comment label is produced, it SHALL say Today instead of the calendar date if the comment's America/Chicago calendar day is that moment's Chicago day, and Yesterday if it is the previous Chicago calendar day. The clock time and CST or CDT label SHALL remain. Tomorrow, a weekday name, and a count of days ago SHALL NOT appear.

#### Scenario: Today
- **WHEN** a shown comment was published at 2026-07-15T20:30:00Z and the label is produced at 2026-07-15T21:00:00Z
- **THEN** the board shows Today, 3:30 PM CDT

#### Scenario: Yesterday
- **WHEN** a shown comment was published at 2026-07-15T20:30:00Z and the label is produced at 2026-07-16T17:00:00Z
- **THEN** the board shows Yesterday, 3:30 PM CDT

#### Scenario: Midnight in CST
- **WHEN** the label is produced at 2026-01-16T12:00:00Z
- **THEN** a comment published at 2026-01-16T05:59:00Z shows Yesterday, 11:59 PM CST and a comment published at 2026-01-16T06:01:00Z shows Today, 12:01 AM CST

#### Scenario: Midnight in CDT
- **WHEN** the label is produced at 2026-07-16T12:00:00Z
- **THEN** a comment published at 2026-07-16T04:59:00Z shows Yesterday, 11:59 PM CDT and a comment published at 2026-07-16T05:01:00Z shows Today, 12:01 AM CDT

#### Scenario: Day after spring forward
- **WHEN** a shown comment was published at 2026-03-08T13:30:00Z and the label is produced at 2026-03-09T05:30:00Z
- **THEN** the board shows Yesterday, 8:30 AM CDT
