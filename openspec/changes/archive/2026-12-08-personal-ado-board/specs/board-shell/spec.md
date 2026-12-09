# Spec Delta

## Purpose

Gives the current user one local page that holds the pull-request tabs and presents every card in the same retro layout.

## ADDED Requirements

### Requirement: Single board page
The board SHALL be one page with five tabs in this order: "Comments on my PRs", "Approved PRs", "Needs my review", "Replies to my comments", and "Team PRs". Settings SHALL NOT be a tab.

#### Scenario: Open the board
- **WHEN** the user opens the board
- **THEN** the page shows those five tabs and "Comments on my PRs" is selected

### Requirement: Switching tabs does not reload
Selecting a tab SHALL show that tab's latest loaded items and SHALL NOT start another Azure DevOps reload.

#### Scenario: Switch after a load
- **WHEN** the user selects "Approved PRs" after a load has finished
- **THEN** that tab's items appear and no new reload starts

### Requirement: Retro card grid
Each tab SHALL list its items as a grid of large white cards under a purple header. Card text SHALL be cool grey rather than black, and cards SHALL have a visible border.

#### Scenario: A tab has items
- **WHEN** a tab has at least one item
- **THEN** those items appear as large white cards in a grid with cool grey text

### Requirement: Empty tab
A tab whose reload finishes with no matches SHALL say that nothing matches, and SHALL NOT show another tab's cards.

#### Scenario: No matches
- **WHEN** "Approved PRs" finishes loading with no matches
- **THEN** that tab shows an empty message and no cards

### Requirement: Failed reload keeps the last result
After items are showing, a failed reload SHALL keep those items and SHALL show an error that does not contain the access token. A failed first load SHALL show that error and no cards.

#### Scenario: Refresh fails after items loaded
- **WHEN** a reload fails after items were shown
- **THEN** the previous items remain and an error appears without the token

#### Scenario: First load fails
- **WHEN** the first load fails
- **THEN** the board shows an error without the token and shows no cards

### Requirement: Missing token
When no Azure DevOps token is configured, the board SHALL tell the user to set `CLAUDE_ADO_PAT` in the environment and restart. The page SHALL NOT include a field for a token.

#### Scenario: Token is unset
- **WHEN** the user opens the board and no token is configured
- **THEN** the page tells them to set `CLAUDE_ADO_PAT` and restart, and it has no token field

### Requirement: Read only and token stays on the server
The board SHALL NOT send the access token to the browser. The page SHALL NOT offer a control that votes, comments, resolves a thread, or edits a work item.

#### Scenario: Loaded page
- **WHEN** the board has loaded
- **THEN** the page contains no access token and no control that changes Azure DevOps

### Requirement: Current user comes from the token
The board SHALL treat the Azure DevOps identity that owns the token as the current user. It SHALL NOT ask for a user name or id.

#### Scenario: Reload with a valid token
- **WHEN** a reload starts with a valid token
- **THEN** the board uses that token's identity as the current user and shows no identity form

### Requirement: Partial project failure
When one project cannot be read and another can, the board SHALL show the items it loaded and SHALL name the project that failed.

#### Scenario: One project fails
- **WHEN** project Alpha cannot be read and project Beta can
- **THEN** Beta's matching cards appear and the error names Alpha

### Requirement: Central time
A comment date and time on the board SHALL use the America/Chicago zone and SHALL label CST or CDT for that instant.

#### Scenario: Summer instant
- **WHEN** a shown comment was published at 2026-07-15T20:30:00Z
- **THEN** the board shows 3:30 PM CDT

#### Scenario: Winter instant
- **WHEN** a shown comment was published at 2026-01-15T20:30:00Z
- **THEN** the board shows 2:30 PM CST

### Requirement: Project and repository labels
A card SHALL always show the project name. It SHALL show the repository name only when that name differs from the project name, ignoring case.

#### Scenario: Names differ only by case
- **WHEN** the project is "MyBoard" and the repository is "myboard"
- **THEN** the card shows the project and does not show a separate repository

#### Scenario: Names differ
- **WHEN** the project is "Platform" and the repository is "api"
- **THEN** the card shows Platform and api

### Requirement: Linked work items
A card SHALL list each linked work item's number, title, and type. When none are linked, the card SHALL say that no work items are linked.

#### Scenario: Two linked work items
- **WHEN** a pull request links bug 10 "Login fails" and user story 12 "Save draft"
- **THEN** the card shows both numbers, titles, and types

#### Scenario: No linked work items
- **WHEN** a pull request has no linked work items
- **THEN** the card says that no work items are linked

### Requirement: Azure DevOps links open a new tab
Activating an Azure DevOps link SHALL open that URL in a new browser tab and SHALL leave the board in place.

#### Scenario: Activate a link
- **WHEN** the user activates an Azure DevOps link on a card or in a detail view
- **THEN** the browser opens that URL in a new tab and the board stays where it is
