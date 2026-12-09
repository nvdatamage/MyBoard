# Spec Delta

## MODIFIED Requirements

### Requirement: Active tab only
A click SHALL reload the tab that was selected at that click. Every other tab SHALL keep its cards, its count, and its notch. Changing the selected tab during that refresh SHALL NOT move the loading mark and SHALL NOT change which tab is reloaded.

#### Scenario: Other tab stays put
- **WHEN** "Comments on my PRs" is showing cards and the user refreshes while "Approved PRs" is selected
- **THEN** "Approved PRs" reloads and "Comments on my PRs" keeps the same cards and the same count

#### Scenario: Selection can move
- **WHEN** a refresh of "Approved PRs" is in progress and the user selects "Open PRs"
- **THEN** "Approved PRs" still shows the loading mark and "Open PRs" does not

### Requirement: One tab's progress
Only the tab being refreshed SHALL dim, show the loading mark, then the check, then its counter. The check SHALL appear when that tab shows its new cards. The other tabs SHALL NOT dim, show a loading mark, or show a check.

#### Scenario: Check on one tab
- **WHEN** the user refreshes "Open PRs" and the new cards are ready
- **THEN** only "Open PRs" shows the check, and the other tabs still show their counters

#### Scenario: Counter returns
- **WHEN** that check clears
- **THEN** "Open PRs" shows its counter and no tab shows a loading mark or a check from that refresh

### Requirement: Scoped reads
A tab refresh SHALL read only the pull requests that tab can show, and SHALL read comment threads only when that tab's cards depend on them.

#### Scenario: Approved skips threads
- **WHEN** the user refreshes "Approved PRs"
- **THEN** the refresh reads active pull requests created by the current user or a saved teammate and does not read comment threads

#### Scenario: Comments skip other people
- **WHEN** the user refreshes "Comments on my PRs"
- **THEN** the refresh reads the current user's active pull requests and their threads, and does not read reviewer-only or teammate-created pull requests

#### Scenario: Review skips teammates
- **WHEN** the user looks for "Needs my review"
- **THEN** that tab is not on the board

#### Scenario: Team skips reviews
- **WHEN** the user refreshes "Open PRs" while "Include all PRs I am tagged in" is off
- **THEN** the refresh reads active pull requests created by the current user or a saved teammate, and does not read reviewer-only pull requests or comment threads

#### Scenario: Open PRs without tags
- **WHEN** the user refreshes "Open PRs" while "Include all PRs I am tagged in" is off
- **THEN** the refresh reads active pull requests created by the current user or a saved teammate, and does not read reviewer-only pull requests or comment threads

#### Scenario: Open PRs with tags
- **WHEN** the user refreshes "Open PRs" while "Include all PRs I am tagged in" is on and "Only mine" is off
- **THEN** the refresh also reads active pull requests where the current user is a reviewer and does not read comment threads

#### Scenario: Replies use reviews and teammates
- **WHEN** the user refreshes "Replies to my reviews"
- **THEN** the refresh reads reviewer pull requests and teammate-created pull requests and their threads, and does not issue a separate creator query for the current user

### Requirement: Full load order
On a full load, "Approved PRs" and "Open PRs" SHALL show their checks and new cards before comment threads are read. The two comment tabs SHALL show their checks when threads are read. Those checks SHALL then clear together.

#### Scenario: Pull-request tabs first
- **WHEN** pull requests have been read on a full load and comment threads have not
- **THEN** "Approved PRs" and "Open PRs" show checks, and the two comment tabs still show loading marks

#### Scenario: Threads correct the review tab
- **WHEN** comment threads have been read on a full load
- **THEN** the board has no "Needs my review" tab and "Approved PRs" still shows the cards from before the threads

#### Scenario: Approved list is stable
- **WHEN** comment threads have been read on a full load
- **THEN** "Approved PRs" still shows the cards from before the threads

### Requirement: Failed active refresh
When the active tab's refresh fails, that tab SHALL show the cards it had before the click and its notch SHALL leave the loading mark. Every other tab SHALL stay unchanged. The fetch notice SHALL list the failure, and the page SHALL NOT show a banner above the tabs.

#### Scenario: One tab fails
- **WHEN** the refresh of "Comments on my PRs" fails and "Approved PRs" already has cards
- **THEN** "Comments on my PRs" shows the cards it had before the click, "Approved PRs" is unchanged, and the fetch notice lists the failure

## REMOVED Requirements

### Requirement: Review list waits for threads
**Reason**: "Needs my review" is removed, so no tab waits on threads to drop a vote-0 pull request the user already commented on.
**Migration**: "Open PRs" replaces its list when pull requests and work items are ready and does not read threads for that tab.
