# Spec Delta

## ADDED Requirements

### Requirement: Reply and Resolve on Replies to my reviews
The Replies to my reviews modal SHALL include Resolve in the header and a Reply textarea plus a Reply button under the comments. Enter SHALL insert a newline. Reply SHALL post. Resolve SHALL mark the thread `fixed` and SHALL NOT post. On a successful reply, the returned comment SHALL append to the open conversation and the card SHALL stay, still showing the latest other person. On a successful Resolve, the modal SHALL close and the thread SHALL leave the tab. On failure, the modal and card SHALL stay and the page SHALL show the error.

#### Scenario: Reply keeps the card
- **WHEN** the user replies from Replies to my reviews
- **THEN** the modal shows the new comment at the end and the card remains with the latest other person's face

#### Scenario: Resolve removes the card
- **WHEN** Resolve succeeds on Replies to my reviews
- **THEN** the modal closes and that thread is not on the tab

#### Scenario: Copy still does not open the modal
- **WHEN** the user activates the copy control
- **THEN** the modal stays closed
