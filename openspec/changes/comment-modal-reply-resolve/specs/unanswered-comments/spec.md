# Spec Delta

## ADDED Requirements

### Requirement: Include all active comments
"Comments on my PRs" SHALL show a checkbox labeled exactly `Include all active comments`. It SHALL be first in that tab's filter row. It SHALL be unchecked when the page opens. "Replies to my reviews", Approved PRs, and Open PRs SHALL NOT show that checkbox. The choice SHALL NOT be stored. Refresh SHALL keep it. A browser reload SHALL uncheck it.

#### Scenario: Default
- **WHEN** the user opens Comments on my PRs
- **THEN** the checkbox is visible, first in the filter row, and unchecked

#### Scenario: Other tabs
- **WHEN** the user selects Replies to my reviews
- **THEN** that tab has no `Include all active comments` checkbox

### Requirement: Wider list while checked
While the checkbox is checked, the tab SHALL show the default unanswered list plus threads on the current user's open pull requests that were omitted only because the current user wrote the latest human comment, and that are still Active or Pending, and that still have a human comment by someone else. It SHALL NOT add a thread with only the current user's comments, a missing status, Fixed, Won't fix, Closed, By design, or another person's pull request. The page SHALL NOT refetch to build this list.

#### Scenario: User replied last
- **WHEN** the checkbox is checked and an Active thread on the user's open pull request has a reviewer comment and then the user's reply as the latest human comment
- **THEN** the tab shows that thread

#### Scenario: User-only thread
- **WHEN** the checkbox is checked and the only human comments are by the current user
- **THEN** the tab does not show that thread

#### Scenario: Unchecked
- **WHEN** the checkbox is unchecked and the latest human comment is by the current user
- **THEN** the tab does not show that thread

### Requirement: Included card uses the latest human comment
A card added by that checkbox SHALL use the latest human comment for name, icon, Central Time, and preview. Group by author SHALL file that card under that comment's author.

#### Scenario: Face is the user's reply
- **WHEN** the included thread's latest human comment is by the current user
- **THEN** the card shows that user's name and preview

### Requirement: Full thread in the Comments on my PRs modal
The Comments on my PRs modal SHALL show every human comment in the thread in time order, each with name, icon, Central Time, and full formatted preview. Copy Agent Metadata on that tab SHALL still paste only the comment on the card.

#### Scenario: Open a thread with a reply
- **WHEN** the user opens a Comments on my PRs card whose thread has a reviewer comment and the user's later reply
- **THEN** the modal shows both comments in time order

### Requirement: Reply and Resolve on Comments on my PRs
The modal SHALL include Resolve in the header and a Reply textarea plus a Reply button under the comments. Enter SHALL insert a newline. Reply SHALL post. Resolve SHALL mark the thread `fixed` and SHALL NOT post. On a successful Resolve, the modal SHALL close and the thread SHALL leave the visible list. On a successful Reply with the checkbox off, the card SHALL leave the list and the modal SHALL stay open with the new comment. On a successful Reply with the checkbox on, the card SHALL stay and use that reply as its face. On failure, the modal and card SHALL stay and the page SHALL show the error.

#### Scenario: Reply with the checkbox off
- **WHEN** the user replies from Comments on my PRs with Include all active comments unchecked
- **THEN** the new comment appears in the open modal and that card is gone from the tab

#### Scenario: Resolve
- **WHEN** Resolve succeeds
- **THEN** the modal closes and the thread is not on the tab
