# unanswered-comments Specification

## Purpose

Lists human comments on the current user's open pull requests that the user has not answered, while the thread would still fail a comment-resolution merge check.

## Requirements

### Requirement: Unanswered comment on my open pull request
"Comments on my PRs" SHALL include one card per thread on an active pull request created by the current user, including a draft, when the thread status is Active or Pending, the thread has a human comment by someone else, and the latest human comment is not by the current user.

#### Scenario: Reviewer commented and the user has not replied
- **WHEN** the current user created an active pull request and the latest human comment in an Active thread is by another person
- **THEN** the tab shows one card for that thread

#### Scenario: Draft pull request
- **WHEN** the same comment is on a draft the current user created
- **THEN** the tab still shows that card

#### Scenario: Pending thread
- **WHEN** the thread status is Pending and the latest human comment is by someone else
- **THEN** the tab shows that card

### Requirement: Answered and resolved threads stay off the tab
The tab SHALL omit a thread when the current user wrote the latest human comment, or when the thread status is Fixed, Won't fix, Closed, or By design. It SHALL omit a thread with no status, and a thread whose only comments are system comments, code-change comments, or deleted comments.

#### Scenario: User replied last
- **WHEN** the latest human comment in an Active thread is by the current user
- **THEN** the tab does not show that thread

#### Scenario: Thread is resolved
- **WHEN** the thread status is Fixed, Won't fix, Closed, or By design
- **THEN** the tab does not show that thread

#### Scenario: System thread
- **WHEN** a thread contains only a system comment such as a vote record
- **THEN** the tab does not show that thread

#### Scenario: Closed pull request
- **WHEN** the pull request is completed or abandoned
- **THEN** the tab does not show its threads

### Requirement: Human comment
A human comment SHALL be a comment that is not deleted and whose type is text. Deleted comments SHALL NOT count as a reply or as the comment on the card.

#### Scenario: Deleted reply is ignored
- **WHEN** the current user's only reply in the thread is deleted and the latest remaining human comment is by someone else
- **THEN** the tab shows the thread using that remaining comment

### Requirement: Comment card contents
Each card SHALL show the pull request number, the thread number, the pull request title, the latest human comment's author name, that author's profile icon, that comment's Central Time, a three-line formatted preview of that comment, the project and repository labels, the linked work items, and a link to that thread in Azure DevOps. The card SHALL NOT display the 100-character snippet helper.

#### Scenario: Card fields
- **WHEN** the tab shows a thread
- **THEN** the card shows the pull request number, thread number, title, commenter name, profile icon, Central Time, a three-line formatted preview, project label, work items, and an Azure DevOps link

#### Scenario: Long comment
- **WHEN** the formatted comment is longer than three lines
- **THEN** the card hides the lines after the third

#### Scenario: Missing profile image
- **WHEN** Azure DevOps provides no image for the commenter
- **THEN** the card shows initials from the commenter's display name

### Requirement: Newest unanswered comment first
Cards SHALL be ordered by the latest human comment's publish time, newest first.

#### Scenario: Two comments
- **WHEN** one displayed comment was published after another
- **THEN** the later comment's card appears first

### Requirement: Card opens a light comment modal
Activating the card, other than its Azure DevOps link and other than its copy control, SHALL open a light modal with the full formatted preview of the latest human comment and the same Azure DevOps link. That preview SHALL NOT be clamped to three lines. The modal surface SHALL be light rather than a dark panel. Activating the link SHALL NOT be required in order to open the modal. Activating the copy control SHALL NOT open the modal.

#### Scenario: Open the comment
- **WHEN** the user activates the card outside the Azure DevOps link and outside the copy control
- **THEN** a light modal opens with the full formatted comment and the thread link

#### Scenario: Copy control
- **WHEN** the user activates the copy control
- **THEN** the modal stays closed

#### Scenario: Close the modal
- **WHEN** the user dismisses the modal
- **THEN** the modal closes and the tab's cards remain

### Requirement: Modal shows the commented code
When the thread is tied to a file line range, the modal SHALL show the file path, the commented lines highlighted, and three lines of surrounding code on each side when those lines exist. When the commented range is longer than 40 lines, the modal SHALL show the first 40 highlighted lines and say the rest was cut.

#### Scenario: Inline comment
- **WHEN** the user opens a thread tied to lines 10–12 of a file
- **THEN** the modal shows that path, highlights lines 10–12, and shows lines 7–9 and 13–15 when the file has them

#### Scenario: Long selection
- **WHEN** the commented range is longer than 40 lines
- **THEN** the modal highlights the first 40 of those lines and says the rest was cut

### Requirement: Comment without code
When the thread has no file line range, the modal SHALL show the comment and SHALL NOT show a code block.

#### Scenario: General pull request comment
- **WHEN** the user opens a thread that is not tied to a file
- **THEN** the modal shows the comment text and no code block

### Requirement: Code context can fail on its own
When the comment loads and the file text does not, the modal SHALL still show the comment and SHALL say the code selection could not be loaded.

#### Scenario: File text unavailable
- **WHEN** the user opens an inline thread and the file text cannot be read
- **THEN** the modal shows the full comment and says the code selection could not be loaded

### Requirement: Include all active comments
"Comments on my PRs" SHALL show a checkbox labeled exactly `Include all active comments`. It SHALL be first in that tab's filter row. It SHALL be unchecked when the page opens. "Replies to my reviews", Ready to merge, and Review code SHALL NOT show that checkbox. The choice SHALL NOT be stored. Refresh SHALL keep it. A browser reload SHALL uncheck it.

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
