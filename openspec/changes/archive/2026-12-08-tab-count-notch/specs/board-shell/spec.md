# Spec Delta

## Purpose

Shows how many cards are in each tab, including zero, in a corner filled with the header purple.

## ADDED Requirements

### Requirement: Count corner
Each tab SHALL have a small top-right block filled with `#563373`, on a selected tab and on an unselected tab. The block SHALL show the number of cards in that tab in a light color. The number SHALL include 0.

#### Scenario: Selected tab with items
- **WHEN** "Comments on my PRs" is selected and has 3 cards
- **THEN** its top-right block is `#563373` and shows 3

#### Scenario: Unselected empty tab
- **WHEN** "Approved PRs" is not selected and has no cards
- **THEN** its top-right block is `#563373` and shows 0

### Requirement: Count follows the list
The number SHALL change when that tab's card list changes. It SHALL be the length of the list on the tab, not a separate tally.

#### Scenario: List grows
- **WHEN** "Needs my review" changes from 0 cards to 2 cards
- **THEN** its corner number changes from 0 to 2

### Requirement: Refresh progress uses the same corner
While a tab is showing a loading mark or a green check for refresh progress, that corner SHALL show the mark instead of the number. When the progress marks clear, the corner SHALL show the number again, including 0.

#### Scenario: Tab is loading
- **WHEN** "Replies to my comments" is showing its loading mark
- **THEN** its corner shows the loading mark and does not show the number

#### Scenario: Progress has cleared
- **WHEN** the refresh progress marks have cleared and "Replies to my comments" has no cards
- **THEN** its corner shows 0
