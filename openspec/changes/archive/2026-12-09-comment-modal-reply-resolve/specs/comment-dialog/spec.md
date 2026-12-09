# Spec Delta

## ADDED Requirements

### Requirement: Composer stays inside the modal
The Reply field, the Reply button, and Resolve SHALL sit in the comment modal's existing scroll area. They SHALL NOT sit outside the 24px inset cap. On Replies to my reviews the order SHALL be code, comments, composer. On Comments on my PRs the order SHALL be comments, composer, code.

#### Scenario: Tall thread
- **WHEN** the modal is open and the thread is taller than the raised center
- **THEN** the composer scrolls with the comments inside the modal and the modal stays at least 24px inside every viewport edge
