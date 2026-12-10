# Spec Delta

## MODIFIED Requirements

### Requirement: Active tab only
A click SHALL reload the tab that was selected at that click. Every other tab SHALL keep its cards, its count, and its notch. Changing the selected tab during that refresh SHALL NOT move the loading mark and SHALL NOT change which tab is reloaded.

#### Scenario: Other tab stays put
- **WHEN** "Comments on my PRs" is showing cards and the user refreshes while "Ready to merge" is selected
- **THEN** "Ready to merge" reloads and "Comments on my PRs" keeps the same cards and the same count

#### Scenario: Selection can move
- **WHEN** a refresh of "Ready to merge" is in progress and the user selects "Review code"
- **THEN** "Ready to merge" still shows the loading mark and "Review code" does not

### Requirement: One tab's progress
Only the tab being refreshed SHALL dim, show the loading mark, then the check, then its counter. The check SHALL appear when that tab shows its new cards. The other tabs SHALL NOT dim, show a loading mark, or show a check.

#### Scenario: Check on one tab
- **WHEN** the user refreshes "Review code" and the new cards are ready
- **THEN** only "Review code" shows the check, and the other tabs still show their counters

#### Scenario: Counter returns
- **WHEN** that check clears
- **THEN** "Review code" shows its counter and no tab shows a loading mark or a check from that refresh

### Requirement: Scoped reads
A tab refresh SHALL read only the pull requests that tab can show, and SHALL read comment threads only when that tab's cards depend on them.

#### Scenario: Approved skips threads
- **WHEN** the user refreshes "Ready to merge"
- **THEN** the refresh reads active pull requests created by the current user or a saved teammate and does not read comment threads

#### Scenario: Comments skip other people
- **WHEN** the user refreshes "Comments on my PRs"
- **THEN** the refresh reads the current user's active pull requests and their threads, and does not read reviewer-only or teammate-created pull requests

#### Scenario: Review skips teammates
- **WHEN** the user refreshes "Needs my review"
- **THEN** the refresh reads active pull requests where the current user is a reviewer, reads their threads, and does not read teammate-created pull requests

#### Scenario: Team skips reviews
- **WHEN** the user refreshes "Review code" while "Include all PRs I am tagged in" is off
- **THEN** the refresh reads active pull requests created by the current user or a saved teammate, and does not read reviewer-only pull requests or comment threads

#### Scenario: Replies use reviews and teammates
- **WHEN** the user refreshes "Replies to my comments"
- **THEN** the refresh reads reviewer pull requests and teammate-created pull requests and their threads, and does not issue a separate creator query for the current user
