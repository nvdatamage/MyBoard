# comment-replies Specification

## Purpose

Lists the current user's comments on other people's open pull requests when someone has replied and the thread would still fail a comment-resolution merge check.

## Requirements

### Requirement: Reply still blocking on someone else's pull request
"Replies to my comments" SHALL include one card per thread on an active pull request the current user did not create, including a draft, when the thread status is Active or Pending, the current user has a human comment in the thread, and a later human comment is by someone else.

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

### Requirement: Unanswered, resolved, and own threads stay off the tab
The tab SHALL omit a thread when nobody else has a human comment after the current user's first human comment, when the thread status is Fixed, Won't fix, Closed, or By design, when the thread has no status, or when the current user created the pull request. Deleted, system, and code-change comments SHALL NOT count as a reply.

#### Scenario: No reply yet
- **WHEN** the current user commented and no later human comment is by someone else
- **THEN** the tab does not show that thread

#### Scenario: Earlier comment is not a reply
- **WHEN** someone else commented only before the current user's comment
- **THEN** the tab does not show that thread

#### Scenario: Thread is resolved
- **WHEN** the thread status is Fixed, Won't fix, Closed, or By design
- **THEN** the tab does not show that thread

#### Scenario: Own pull request
- **WHEN** the current user created the pull request
- **THEN** the tab does not show that thread

#### Scenario: Completed pull request
- **WHEN** the pull request is completed or abandoned
- **THEN** the tab does not show its threads

### Requirement: Reply-focused card
Each card SHALL show the pull request number, the thread number, the pull request title, the project and repository labels, the linked work items, and a link to that thread in Azure DevOps. The name, profile icon, Central Time, and three-line formatted preview SHALL come from the latest human comment by someone other than the current user, not from the current user's comment. The card SHALL NOT display the 100-character snippet helper.

#### Scenario: Card uses the replier
- **WHEN** the tab shows a thread whose latest reply by someone else is by Riley
- **THEN** the card shows Riley's name, icon, Central Time, and three-line formatted preview, and does not use the current user's name or preview

#### Scenario: Missing profile image
- **WHEN** Azure DevOps provides no image for that replier
- **THEN** the card shows initials from the replier's display name

### Requirement: Newest reply first
Cards SHALL be ordered by that replier comment's publish time, newest first.

#### Scenario: Two replies
- **WHEN** one displayed reply was published after another
- **THEN** the later reply's card appears first

### Requirement: Modal shows the conversation
Activating the card, other than its Azure DevOps link and other than its copy control, SHALL open a light modal. The modal SHALL show each human comment from the current user's first human comment through the end of the thread, in time order. Each of those comments SHALL show its author's name, profile icon, Central Time, and full formatted preview. That preview SHALL NOT be clamped to three lines. The modal SHALL include the thread's Azure DevOps link.

#### Scenario: Original comment then the reply
- **WHEN** the user opens a thread where the current user commented and Riley replied, by activating the card outside the copy control
- **THEN** the light modal shows the current user's comment first and Riley's reply after it, with name, icon, Central Time, and the full formatted preview on both

#### Scenario: Copy control
- **WHEN** the user activates the copy control
- **THEN** the modal stays closed

#### Scenario: Close the modal
- **WHEN** the user dismisses the modal
- **THEN** the modal closes and the tab's cards remain

### Requirement: Modal shows the commented code once
When the thread is tied to a file line range, the modal SHALL show that code once, ahead of the comments: the file path, the commented lines highlighted, and three surrounding lines on each side when those lines exist. A commented range longer than 40 lines SHALL show the first 40 highlighted lines and say the rest was cut. A thread with no file range SHALL show no code block.

#### Scenario: Inline thread
- **WHEN** the user opens a thread tied to lines 10–12 of a file
- **THEN** the modal shows that path and highlighted range once, with three surrounding lines on each side when the file has them, then the comments

#### Scenario: General comment
- **WHEN** the user opens a thread that is not tied to a file
- **THEN** the modal shows the comments and no code block

### Requirement: Code context can fail on its own
When the comments load and the file text does not, the modal SHALL still show the comments and SHALL say the code selection could not be loaded.

#### Scenario: File text unavailable
- **WHEN** the user opens an inline thread and the file text cannot be read
- **THEN** the modal shows the conversation and says the code selection could not be loaded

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
