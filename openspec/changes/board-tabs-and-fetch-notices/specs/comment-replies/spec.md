# Spec Delta

## MODIFIED Requirements

### Requirement: Reply still blocking on someone else's pull request
"Replies to my reviews" SHALL include one card per thread on an active pull request the current user did not create, including a draft, when the thread status is Active or Pending, the current user has a human comment in the thread, and a later human comment is by someone else.

#### Scenario: Someone replied
- **WHEN** another person created an active pull request, the current user left a human comment, and someone else left a later human comment in an Active thread
- **THEN** the tab shows one card for that thread

#### Scenario: Pending thread
- **WHEN** that thread's status is Pending
- **THEN** the tab shows that card

#### Scenario: User wrote again after the reply
- **WHEN** someone else replied and the current user wrote a later human comment while the thread is still Active
- **THEN** the tab still shows that thread

#### Scenario: Draft pull request
- **WHEN** the same thread is on a draft created by someone else
- **THEN** the tab shows that card
