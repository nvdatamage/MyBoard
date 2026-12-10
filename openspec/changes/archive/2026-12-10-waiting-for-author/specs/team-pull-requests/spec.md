# Spec Delta

## ADDED Requirements

### Requirement: Waiting for author checkbox
Review code SHALL show a checkbox labeled "Waiting for author" last in its filter row. The checkbox SHALL start unchecked, SHALL stay checked across a refresh, and SHALL clear on a full page load. The choice SHALL NOT be stored. Other tabs SHALL NOT show that checkbox.

#### Scenario: Last on Review code
- **WHEN** the Review code tab is shown
- **THEN** a checkbox labeled "Waiting for author" is last in that tab's filter row

#### Scenario: Unchecked at open
- **WHEN** the board is shown
- **THEN** "Waiting for author" is unchecked

#### Scenario: Refresh keeps the check
- **WHEN** "Waiting for author" is checked and the board refreshes
- **THEN** the checkbox stays checked

#### Scenario: Reload clears the check
- **WHEN** "Waiting for author" is checked and the page reloads
- **THEN** the checkbox is unchecked

#### Scenario: Other tabs
- **WHEN** Ready to merge, Comments on my PRs, or Replies to my reviews is shown
- **THEN** that tab has no checkbox labeled "Waiting for author"

### Requirement: Waiting for author subset
When "Waiting for author" is checked, Review code SHALL keep only cards that already have at least one mapped reviewer whose vote is Waiting for author. Nested votes on a group reviewer's members SHALL NOT count. A declined reviewer whose vote is still Waiting for author SHALL count. Unchecked, the tab SHALL keep the list it already shows.

#### Scenario: Unchecked leaves the list
- **WHEN** "Waiting for author" is off and Review code would show a pull request with no Waiting for author vote
- **THEN** that card still appears

#### Scenario: One Waiting for author vote
- **WHEN** "Waiting for author" is on and a displayed pull request has one mapped reviewer whose vote is Waiting for author
- **THEN** that card still appears

#### Scenario: Two Waiting for author votes
- **WHEN** "Waiting for author" is on and a displayed pull request has two mapped reviewers whose votes are Waiting for author
- **THEN** that card still appears once

#### Scenario: Other votes
- **WHEN** "Waiting for author" is on and a displayed pull request's mapped reviewer votes are only 0, 5, 10, or Rejected
- **THEN** that card does not appear

#### Scenario: Nested group member
- **WHEN** "Waiting for author" is on and only a nested member under a group reviewer has a Waiting for author vote
- **THEN** that card does not appear

#### Scenario: Declined reviewer
- **WHEN** "Waiting for author" is on and a declined mapped reviewer still has a Waiting for author vote
- **THEN** that card still appears

### Requirement: Waiting for author composes with Review code filters
"Waiting for author" SHALL apply after Only mine and Include all PRs I am tagged in. It SHALL NOT be mutually exclusive with either. It SHALL keep the relative oldest-first order of the cards it shows. Group by author SHALL walk the remaining list and SHALL omit an author with no remaining cards. The tab count SHALL match the remaining cards. Zero remaining cards SHALL show "Nothing matches."

#### Scenario: Only mine intersection
- **WHEN** Only mine and "Waiting for author" are on and a teammate created a pull request with a Waiting for author vote
- **THEN** that card does not appear

#### Scenario: Tagged intersection
- **WHEN** Include all PRs I am tagged in and "Waiting for author" are on and an outside creator's tagged pull request has a Waiting for author vote
- **THEN** that card still appears

#### Scenario: Age order holds
- **WHEN** "Waiting for author" is on and two remaining cards have different authored dates
- **THEN** the older card still appears first

#### Scenario: Group by author drops empty authors
- **WHEN** Group by author and "Waiting for author" are on and an author has no remaining cards
- **THEN** that author's section does not appear

#### Scenario: Notch matches the list
- **WHEN** "Waiting for author" is on and two cards remain
- **THEN** the Review code count is 2

#### Scenario: Empty filtered list
- **WHEN** "Waiting for author" is on and no remaining card has a Waiting for author vote
- **THEN** the tab shows "Nothing matches."
