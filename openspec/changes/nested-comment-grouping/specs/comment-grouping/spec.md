# Spec Delta

## Purpose

Lets Comments on my PRs and Replies to my reviews stay mixed, group by the person on the card, group by pull request, or nest author sections around pull-request sections.

## ADDED Requirements

### Requirement: Comment tab checkboxes
"Comments on my PRs" and "Replies to my reviews" SHALL each show checkboxes labeled "Group by author" and "Group by pull request". Both SHALL be unchecked when the page opens. Approved PRs and Open PRs SHALL NOT show those comment-tab checkboxes.

#### Scenario: Comment tab at open
- **WHEN** the user opens "Comments on my PRs"
- **THEN** both checkboxes are visible and unchecked

#### Scenario: Pull request tab
- **WHEN** the user selects "Open PRs"
- **THEN** that tab has no "Group by pull request" checkbox and does not use the comment-tab "Group by author" checkbox

### Requirement: Mixed view
While both checkboxes are unchecked, a comment tab SHALL show its cards in one list and SHALL NOT show a section heading.

#### Scenario: Leave both off
- **WHEN** both checkboxes are unchecked and the tab has two cards
- **THEN** the cards appear in one list and no section heading is shown

### Requirement: Author-only view
While Group by author is checked and Group by pull request is not, a comment tab SHALL show one section per displayed comment author. A section SHALL be keyed by that comment's `authorId` and headed by `authorName`, or `?` when that name is blank. Cards in a section SHALL be the cards that draw that person, not every name in the conversation. Duplicate display names with different ids SHALL stay two sections. Sections SHALL span the board width.

#### Scenario: Two authors
- **WHEN** Group by author is checked, Group by pull request is not, and the tab has a card by Riley and a card by Pat
- **THEN** the page shows a Riley section and a Pat section, each with that person's cards

#### Scenario: Blank name
- **WHEN** Group by author is checked and a displayed comment has a blank author name
- **THEN** that section heading is `?`

#### Scenario: Same name, different ids
- **WHEN** Group by author is checked and two cards have the same author name and different author ids
- **THEN** they appear in different sections

### Requirement: Pull-request-only view
While Group by pull request is checked and Group by author is not, a comment tab SHALL show one section per pull request headed by that pull request's number and title. Pull requests that share a number in different repositories SHALL stay in different sections.

#### Scenario: Two threads on one pull request
- **WHEN** Group by pull request is checked, Group by author is not, and one pull request has two displayed threads
- **THEN** those two cards sit in one section headed by that pull request's number and title

#### Scenario: Same number, two repositories
- **WHEN** pull request 10 in repository api and pull request 10 in repository web both have a displayed thread
- **THEN** they appear in different sections

### Requirement: Nested view
While both checkboxes are checked, a comment tab SHALL nest pull-request sections inside author sections. Author SHALL be the outer section. A pull request with two threads by the same person SHALL be one inner section. The same pull request under two authors SHALL be two inner sections. A single inner pull request SHALL still have its heading.

#### Scenario: Author then pull request
- **WHEN** both checkboxes are checked and Riley has threads on pull requests 10 and 12
- **THEN** a Riley section contains a PR 10 section and a PR 12 section

#### Scenario: Same pull request, two authors
- **WHEN** both checkboxes are checked and Riley and Pat each have a displayed thread on pull request 10
- **THEN** Riley's section and Pat's section each contain an inner PR 10 section

### Requirement: Shared choice
Checking or unchecking either comment-tab checkbox SHALL change both comment tabs. Switching tabs SHALL NOT reset them. Refreshing one tab SHALL NOT reset them. Reloading the page in the browser SHALL start with both unchecked.

#### Scenario: Switch tabs
- **WHEN** the user checks Group by author on "Comments on my PRs" and selects "Replies to my reviews"
- **THEN** "Replies to my reviews" is grouped by author

#### Scenario: Browser reload
- **WHEN** the user reloads the page in the browser
- **THEN** both checkboxes are unchecked

### Requirement: Empty grouped tab
A comment tab with no cards SHALL show both checkboxes and SHALL say "Nothing matches." Checking either box SHALL NOT add a section.

#### Scenario: Nothing matches
- **WHEN** "Comments on my PRs" has no cards
- **THEN** both checkboxes are shown, the tab says "Nothing matches.", and no section is shown
