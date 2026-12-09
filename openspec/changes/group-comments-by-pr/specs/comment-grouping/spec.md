# Spec Delta

## Purpose

Lets the two comment tabs stay mixed or stack one section per pull request.

## ADDED Requirements

### Requirement: Group checkbox
"Comments on my PRs" and "Replies to my comments" SHALL each show a checkbox labeled "Group by pull request". The checkbox SHALL be unchecked when the page opens. Approved PRs, Needs my review, and Team PRs SHALL NOT show that checkbox.

#### Scenario: Comment tab
- **WHEN** the user opens "Comments on my PRs"
- **THEN** the checkbox is visible and unchecked

#### Scenario: Pull request tab
- **WHEN** the user selects "Needs my review"
- **THEN** that tab has no "Group by pull request" checkbox

### Requirement: Mixed view
While the checkbox is unchecked, a comment tab SHALL show its cards in one list and SHALL NOT show a pull request section heading.

#### Scenario: Leave it off
- **WHEN** the checkbox is unchecked and the tab has two cards
- **THEN** the cards appear in one list and no section heading is shown

### Requirement: Grouped view
While the checkbox is checked, a comment tab SHALL show one section per pull request. A section SHALL be headed by that pull request's number and title and SHALL contain that pull request's comment cards. Sections SHALL stack down the page, and each section SHALL span the board width. Pull requests that share a number in different repositories SHALL stay in different sections.

#### Scenario: Two threads on one pull request
- **WHEN** the checkbox is checked and one pull request has two displayed threads
- **THEN** those two cards sit in one section headed by that pull request's number and title

#### Scenario: Two pull requests
- **WHEN** the checkbox is checked and the tab shows threads from pull requests 10 and 12
- **THEN** the page shows two stacked sections

#### Scenario: Same number, two repositories
- **WHEN** pull request 10 in repository api and pull request 10 in repository web both have a displayed thread
- **THEN** they appear in different sections

### Requirement: Grouped order
Sections SHALL be ordered by the newest displayed comment in the section, newest first. Cards inside a section SHALL be ordered by that comment's publish time, newest first.

#### Scenario: Newer pull request first
- **WHEN** pull request 10's newest displayed comment is newer than pull request 12's
- **THEN** pull request 10's section appears first

#### Scenario: Newer card inside the section
- **WHEN** one thread on a pull request was published after another thread on that pull request
- **THEN** the later card appears first inside the section

### Requirement: Shared choice
Checking or unchecking the checkbox SHALL change both comment tabs. Switching tabs SHALL NOT reset it. Refreshing one tab SHALL NOT reset it. Reloading the page in the browser SHALL start with the checkbox unchecked.

#### Scenario: Switch tabs
- **WHEN** the user checks the box on "Comments on my PRs" and selects "Replies to my comments"
- **THEN** "Replies to my comments" is grouped

#### Scenario: Refresh the tab
- **WHEN** the user has grouped the comments and refreshes that tab
- **THEN** the checkbox stays checked

#### Scenario: Browser reload
- **WHEN** the user reloads the page in the browser
- **THEN** the checkbox is unchecked

### Requirement: Empty grouped tab
A comment tab with no cards SHALL show the checkbox and SHALL say "Nothing matches." Checking the box SHALL NOT add a section.

#### Scenario: Nothing matches
- **WHEN** "Comments on my PRs" has no cards
- **THEN** the checkbox is shown, the tab says "Nothing matches.", and no section is shown
