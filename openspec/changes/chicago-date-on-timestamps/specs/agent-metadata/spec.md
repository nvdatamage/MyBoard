# Spec Delta

## MODIFIED Requirements

### Requirement: Full comment text
Comments on my PRs SHALL include the full text of the comment on the card, with the commenter's name and Central Time. Replies to my comments SHALL include each human comment from the current user's first human comment through the end of the thread, in time order, each with its author's name, Central Time, and full text. The paste SHALL NOT use the three-line clamp or the 100-character snippet. The Central Time in that paste SHALL be the same label the board shows for that comment.

#### Scenario: Long comment
- **WHEN** the user copies a Comments on my PRs card whose comment text is longer than three lines
- **THEN** the paste contains that full comment text, the commenter's name, and the Central Time

#### Scenario: Reply conversation
- **WHEN** the user copies a Replies to my comments card where the current user commented and Riley replied later
- **THEN** the paste contains `Mode: resolve-threads`, the current user's full comment before Riley's full reply, and both authors and Central Times

#### Scenario: Dated label
- **WHEN** the user copies a comment whose board label is Jul 15, 2026, 3:30 PM CDT
- **THEN** the paste contains Jul 15, 2026, 3:30 PM CDT

#### Scenario: Today label
- **WHEN** the user copies a comment whose board label is Today, 3:30 PM CDT
- **THEN** the paste contains Today, 3:30 PM CDT
