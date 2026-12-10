# agent-metadata Specification

## Purpose

Copies one card's pull request and comment facts to the clipboard so an agent can act on that item.

## Requirements

### Requirement: Copy control
Each card SHALL show a small button with a clipboard icon and no visible label. The button's hover text and its accessible name SHALL be "Copy Agent Metadata".

#### Scenario: Hover
- **WHEN** the user hovers the button on a card
- **THEN** the hover message is "Copy Agent Metadata"

#### Scenario: Every card tab
- **WHEN** any of the five tabs shows a card
- **THEN** that card has the copy button

### Requirement: Copy does not open the card
Activating the copy control, by pointer or keyboard, SHALL place that card's metadata on the clipboard and SHALL NOT open a modal, a pull request, or an Azure DevOps page.

#### Scenario: Comment card
- **WHEN** the user activates the copy control on a Comments on my PRs card
- **THEN** the metadata is copied and the comment modal stays closed

#### Scenario: Pull request card
- **WHEN** the user activates the copy control on a Needs my review card
- **THEN** the metadata is copied and no new browser tab opens

### Requirement: Copy result
After a successful copy, the control SHALL report "Copied" and then return to "Copy Agent Metadata". When the copy fails, the page SHALL say "Could not copy." That failure text SHALL NOT include the metadata. The copied text SHALL NOT contain the access token.

#### Scenario: Success
- **WHEN** the clipboard accepts the text
- **THEN** the control reports "Copied" and later reports "Copy Agent Metadata" again

#### Scenario: Failure
- **WHEN** the clipboard rejects the text
- **THEN** the page says "Could not copy." and that message does not contain the pull request title

### Requirement: Pull request identity
The paste SHALL be plain text. It SHALL include `Org:` plus the Azure DevOps organization from the card URL, the project, the repository name even when the card hides that name, the pull request number, the title, `Draft: yes` or `Draft: no`, and the URL already on the card.

#### Scenario: Repository matches the project
- **WHEN** the project is "MyBoard" and the repository is "myboard"
- **THEN** the card does not show a separate repository and the paste contains `Repository: myboard`

### Requirement: Author, work, and description
The paste SHALL include `Author:` set to the pull request creator's name, each linked work item's type, number, and title, and the full pull request description. An empty work item list SHALL be `Work items: none`. An empty description SHALL be `Description: none`. A missing creator name SHALL be `Author: ?`. The paste SHALL NOT include reviewer votes or the source lines of a file.

#### Scenario: Review card
- **WHEN** the user copies a Needs my review card for pull request 1910 "Fix login" by Casey, project Platform, repository api, bug 10 "Login fails", and description "Ships the fix"
- **THEN** the paste contains `Mode: review-others`, `Org: example`, `Project: Platform`, `Repository: api`, `Pull request: 1910`, `Title: Fix login`, `Draft: no`, `Author: Casey`, `Bug 10`, `Login fails`, and `Ships the fix`

#### Scenario: Nothing linked
- **WHEN** the pull request has no work items and a blank description
- **THEN** the paste contains `Work items: none` and `Description: none`

### Requirement: Tab mode
Needs my review SHALL use `Mode: review-others`. Comments on my PRs SHALL use `Mode: own-pr`. Replies to my comments SHALL use `Mode: resolve-threads`. Review code SHALL use `Mode: own-pr` when the current user created the pull request and `Mode: review-others` otherwise. Ready to merge SHALL use `Mode: none` and SHALL include the sentence "The user will say what to do with this approved pull request." A Ready to merge card SHALL still show no creator name or creator icon.

#### Scenario: Teammate pull request
- **WHEN** the user copies a Review code card created by someone else
- **THEN** the paste contains `Mode: review-others`

#### Scenario: Own team pull request
- **WHEN** the user copies a Review code card the current user created
- **THEN** the paste contains `Mode: own-pr`

#### Scenario: Approved pull request
- **WHEN** the user copies a Ready to merge card whose creator is Casey
- **THEN** the paste contains `Mode: none`, `Author: Casey`, and "The user will say what to do with this approved pull request.", and the card shows no creator name

### Requirement: Thread location
A comment card's paste SHALL include the thread number, the thread status `Active` or `Pending`, and `File:` with the path and line range when the thread has one. A thread with no file range SHALL use `File: none`.

#### Scenario: Unanswered comment
- **WHEN** the user copies a Comments on my PRs card whose thread is 44, status Active, and file `src/a.ts` lines 10–12
- **THEN** the paste contains `Mode: own-pr`, `Thread: 44`, `Thread status: Active`, and `File: src/a.ts 10-12`

#### Scenario: No file
- **WHEN** the thread has no file range
- **THEN** the paste contains `File: none`

### Requirement: Full comment text
Comments on my PRs SHALL include the full text of the comment on the card, with the commenter's name and Central Time. Replies to my comments SHALL include each human comment from the current user's first human comment through the end of the thread, in time order, each with its author's name, Central Time, and full text. The paste SHALL NOT use the three-line clamp or the 100-character snippet.

#### Scenario: Long comment
- **WHEN** the user copies a Comments on my PRs card whose comment text is longer than three lines
- **THEN** the paste contains that full comment text, the commenter's name, and the Central Time

#### Scenario: Reply conversation
- **WHEN** the user copies a Replies to my comments card where the current user commented and Riley replied later
- **THEN** the paste contains `Mode: resolve-threads`, the current user's full comment before Riley's full reply, and both authors and Central Times

### Requirement: Reply appears in the replies paste
After a successful reply on Replies to my reviews, copying that card SHALL include the new comment in the conversation slice. Comments on my PRs copy SHALL still use only the comment on the card.

#### Scenario: Copy after a reply
- **WHEN** the user replies on Replies to my reviews and then copies that card
- **THEN** the paste contains the new comment in time order with the rest of that slice
