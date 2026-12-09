# Spec Delta

## Purpose

Shows each tab move from loading to ready during the initial load, then returns the tabs to their usual display.

## ADDED Requirements

### Requirement: Full load starts progress on every card tab
Opening the board, including a browser reload, SHALL share one progress sequence. As soon as it starts, the refresh icon's accessible name SHALL be "Refreshing", the icon SHALL be unavailable, and every card tab SHALL show a loading mark in its top-right corner. The icon SHALL NOT display the words "Refresh" or "Refreshing". An icon click SHALL NOT start this full load.

#### Scenario: First paint
- **WHEN** the user opens the board and the load has not finished
- **THEN** the icon's accessible name is "Refreshing" and each card tab shows a loading mark

#### Scenario: Browser reload
- **WHEN** the user reloads the page in the browser
- **THEN** every card tab shows a loading mark and the selected tab stays selected

### Requirement: Pull-request tabs become ready first
On a full load, "Approved PRs", "Needs my review", and "Team PRs" SHALL show a green check, and SHALL show their new cards, when the pull requests and their work items have been read. They SHALL NOT wait for comment threads.

#### Scenario: Work items are in and threads are not
- **WHEN** pull requests and work items have been read on a full load and comment threads have not
- **THEN** "Approved PRs", "Needs my review", and "Team PRs" show a green check and their new cards, and the two comment tabs still show a loading mark

### Requirement: Comment tabs become ready after threads
On a full load, "Comments on my PRs" and "Replies to my comments" SHALL show a green check, and SHALL show their new cards, when the comment threads for the included pull requests have been read.

#### Scenario: Threads arrive
- **WHEN** the comment threads have been read after the pull-request tabs are already ready
- **THEN** the two comment tabs show a green check and their new cards

### Requirement: Needs my review is corrected when threads arrive
When comment threads have been read on a full load, "Needs my review" SHALL be replaced using the same inclusion rule on those threads. A pull request that phase one showed because its threads were still empty SHALL leave the tab when those threads contain a human comment by the current user. "Approved PRs" SHALL stay on the phase-one list.

#### Scenario: A vote-0 review already has the user's comment
- **WHEN** phase one included a pull request on "Needs my review" and phase two finds a human comment by the current user on it
- **THEN** "Needs my review" no longer shows that pull request

#### Scenario: Approved list is stable
- **WHEN** comment threads have been read on a full load
- **THEN** "Approved PRs" still shows the cards phase one published

### Requirement: Previous cards stay until that tab is ready
While a tab shows a loading mark, its previous cards SHALL stay visible. On a first load, that tab SHALL show no cards and SHALL NOT say "Nothing matches." A failed project SHALL NOT stop the tab from becoming ready, and the banner SHALL name that project.

#### Scenario: Refresh keeps the last cards
- **WHEN** a tab already has cards and a full load is in progress
- **THEN** those cards remain until that tab shows its check

#### Scenario: First load is blank
- **WHEN** the board is opening and a tab still shows a loading mark
- **THEN** that tab shows no cards and does not say "Nothing matches."

#### Scenario: One project fails
- **WHEN** one project cannot be read and the rest of that tab's phase finishes
- **THEN** the tab shows its check and the banner names the failed project

### Requirement: Checks clear together
On a full load, each green check SHALL stay visible until all five card tabs show one. The checks SHALL then remain visible together and SHALL clear together. After they clear, no loading mark remains and the icon's accessible name is "Refresh". A refresh of one tab SHALL clear that tab's check on its own.

#### Scenario: Last tab turns ready
- **WHEN** the fifth card tab shows its green check on a full load
- **THEN** all five checks are visible before the icon's accessible name is "Refresh"

#### Scenario: Progress ends
- **WHEN** the full-load checks clear
- **THEN** no tab shows a loading mark or a check, and the icon's accessible name is "Refresh"
