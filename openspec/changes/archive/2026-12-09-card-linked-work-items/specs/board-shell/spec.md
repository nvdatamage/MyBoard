# Spec Delta

## MODIFIED Requirements

### Requirement: Linked work items
A card SHALL list linked work items by type priority. When none are linked, the card SHALL say that no work items are linked. When three or fewer are linked, the card SHALL show each of those after ranking. When more than three are linked, the card SHALL show the first two of that ranked list and a third line `...{X} more`, where X is how many are not shown.

#### Scenario: Two linked work items
- **WHEN** a pull request links bug 10 "Login fails" and user story 12 "Save draft"
- **THEN** the card shows both numbers, titles, and types, with the user story above the bug

#### Scenario: No linked work items
- **WHEN** a pull request has no linked work items
- **THEN** the card says that no work items are linked

#### Scenario: Two features among five
- **WHEN** a pull request has five linked work items and two of them are features
- **THEN** the card shows those two features and a third line `...3 more`

#### Scenario: Feature and bug among seven
- **WHEN** a pull request has seven linked work items: one feature, one bug, and five tasks
- **THEN** the card shows the feature, then the bug, then a third line `...5 more`

#### Scenario: Exactly three
- **WHEN** a pull request has three linked work items: two user stories and one bug
- **THEN** the card shows both user stories, then the bug, and does not show `...{X} more`

## ADDED Requirements

### Requirement: Work item type rank
Feature SHALL rank first, then Story, then Bug, then Task. Matching SHALL be case-insensitive. Story SHALL include `User Story` and `Story`. Types that are not in that list SHALL rank after Task. Items of the same rank SHALL keep their original order.

#### Scenario: User Story before Bug
- **WHEN** a card lists a Bug and a User Story
- **THEN** the User Story appears above the Bug

#### Scenario: Unknown type after Task
- **WHEN** a card lists a Task and an Epic and there is room for both
- **THEN** the Task appears above the Epic
