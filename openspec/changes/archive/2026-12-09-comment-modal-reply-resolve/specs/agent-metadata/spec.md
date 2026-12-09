# Spec Delta

## ADDED Requirements

### Requirement: Reply appears in the replies paste
After a successful reply on Replies to my reviews, copying that card SHALL include the new comment in the conversation slice. Comments on my PRs copy SHALL still use only the comment on the card.

#### Scenario: Copy after a reply
- **WHEN** the user replies on Replies to my reviews and then copies that card
- **THEN** the paste contains the new comment in time order with the rest of that slice
