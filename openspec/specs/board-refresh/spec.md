# board-refresh Specification

## Purpose

Reloads one tab from the refresh icon, and reloads every tab only when the page itself loads.

## Requirements

### Requirement: Refresh icon
The board SHALL show a refresh icon at the trailing side of the tab row, in line with the tabs. The control SHALL NOT display the words "Refresh" or "Refreshing". Its accessible name SHALL be "Refresh" when idle. The Settings gear SHALL stay in the header.

#### Scenario: Beside the tabs
- **WHEN** the board is shown
- **THEN** a refresh icon sits at the trailing side of the tab row, the header has no refresh control, and the Settings gear is in the header

#### Scenario: Idle name
- **WHEN** no refresh is in progress
- **THEN** the control's accessible name is "Refresh"

### Requirement: Busy refresh control
While a refresh started by the icon is in progress, the control's accessible name SHALL be "Refreshing" and the control SHALL be unavailable.

#### Scenario: Click in progress
- **WHEN** the user has clicked the refresh icon and that refresh has not finished
- **THEN** the control's accessible name is "Refreshing" and the control cannot be activated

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

### Requirement: Review list waits for threads
A refresh of "Needs my review" SHALL keep that tab's previous cards until the thread-corrected list is ready, and SHALL replace the tab once with that corrected list.

#### Scenario: Commented review stays off
- **WHEN** "Needs my review" is refreshed and a vote-0 pull request has a human comment by the current user
- **THEN** that pull request is absent when the tab shows its new cards

### Requirement: Full load dims every tab
Opening the board, including a browser reload, SHALL dim every tab and show a loading mark on each until that full load finishes the tab. An icon click SHALL NOT start this full load.

#### Scenario: First paint
- **WHEN** the user opens the board and the load has not finished
- **THEN** every tab shows a loading mark

#### Scenario: Browser reload
- **WHEN** the user reloads the page in the browser
- **THEN** every tab shows a loading mark before any tab shows its counter

### Requirement: Full load order
On a full load, "Approved PRs", "Needs my review", and "Team PRs" SHALL show their checks and new cards before comment threads are read. The two comment tabs SHALL show their checks when threads are read. "Needs my review" SHALL show its provisional cards before threads and SHALL replace them when threads arrive. Those checks SHALL then clear together.

#### Scenario: Pull-request tabs first
- **WHEN** pull requests have been read on a full load and comment threads have not
- **THEN** "Approved PRs", "Needs my review", and "Team PRs" show checks, and the two comment tabs still show loading marks

#### Scenario: Threads correct the review tab
- **WHEN** a full load's threads show a human comment by the current user on a pull request that the provisional review list included
- **THEN** "Needs my review" no longer shows that pull request, and "Approved PRs" still shows the cards from before the threads

### Requirement: Failed active refresh
When the active tab's refresh fails, that tab SHALL show the cards it had before the click and its notch SHALL leave the loading mark. Every other tab SHALL stay unchanged. The banner SHALL show the failure.

#### Scenario: One tab fails
- **WHEN** the refresh of "Comments on my PRs" fails and "Approved PRs" already has cards
- **THEN** "Comments on my PRs" shows the cards it had before the click, "Approved PRs" is unchanged, and the banner shows the failure

### Requirement: Previous cards stay
While a tab shows a loading mark, cards it already has SHALL stay visible. On a full load, a tab that has not loaded yet SHALL show no cards and SHALL NOT say "Nothing matches."

#### Scenario: Refresh keeps the last cards
- **WHEN** a tab already has cards and a refresh of that tab is in progress
- **THEN** those cards remain until that tab shows its check

#### Scenario: First load is blank
- **WHEN** the board is opening and a tab still shows a loading mark
- **THEN** that tab shows no cards and does not say "Nothing matches."

### Requirement: Wounded pipelines refresh is scoped
A refresh of Wounded pipelines SHALL read build definitions only for saved projects, with latest builds included, and SHALL NOT read pull requests or comment threads.

#### Scenario: Pipelines skip git
- **WHEN** the user refreshes Wounded pipelines
- **THEN** the refresh reads latest builds for saved projects and does not read pull requests or comment threads

### Requirement: Wounded pipelines check is independent
On a full load, Wounded pipelines SHALL dim and show a loading mark until its own read finishes, then show its check and count. Ready to merge, Review code, Comments on my PRs, and Replies to my reviews SHALL become ready on the existing pull-request then thread schedule and SHALL clear their checks together. Wounded pipelines SHALL NOT join that shared gate.

#### Scenario: Pipelines still loading
- **WHEN** pull requests and threads have been read and the wounded-pipelines read has not
- **THEN** the four pull-request tabs can show counters while Wounded pipelines still shows a loading mark

#### Scenario: Pipelines ready later
- **WHEN** the wounded-pipelines read finishes after the other tabs' checks have cleared
- **THEN** only Wounded pipelines shows its check, then its counter
