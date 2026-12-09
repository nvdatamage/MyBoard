# Spec Delta

## Purpose

Shows the token owner as a permanent last row on the team, and leads the settings panel with a bold "Manage your team" heading.

## ADDED Requirements

### Requirement: Bold team heading
"Manage your team" SHALL be the first content in the settings panel and SHALL be bold. The panel SHALL NOT show "Your pull requests are always included."

#### Scenario: Heading leads the panel
- **WHEN** the settings modal is open
- **THEN** the first content is a bold heading "Manage your team" and the always-included sentence is absent

### Requirement: Search icon
The search field SHALL show a search icon inside the field and SHALL NOT show the visible text "Search people". The field's accessible name SHALL remain "Search people".

#### Scenario: Icon instead of a label
- **WHEN** the settings modal is open
- **THEN** the search field contains a search icon, the words "Search people" are not visible, and the field's accessible name is "Search people"

### Requirement: Signed-in person is last
"Your team" SHALL end with a row for the person who owns the token. That row SHALL show that person's name and picture, or initials when the picture is missing. Saved teammates SHALL stay ahead of that row. The row SHALL NOT be stored in the roster.

#### Scenario: Empty saved list
- **WHEN** no teammates are saved and the token owner's name is known
- **THEN** "Your team" shows only that person, in the last position

#### Scenario: Saved teammate stays ahead
- **WHEN** one teammate is saved
- **THEN** that teammate is listed before the token owner

### Requirement: Me control
The token owner's row SHALL have a disabled button whose visible label is "Me". Activating it SHALL NOT remove the person. The row SHALL contain the thin grey sentence "You are always included on your own team."

#### Scenario: Me does not remove
- **WHEN** the user tries to activate the Me button
- **THEN** the token owner remains the last row and the roster is unchanged

#### Scenario: Note is on that row
- **WHEN** the token owner's row is shown
- **THEN** that row shows "You are always included on your own team." in thin grey text

### Requirement: Token owner leaves the results
A search result whose id is the token owner SHALL NOT appear in the search results.

#### Scenario: Searching for yourself
- **WHEN** a search returns the token owner
- **THEN** that person is not shown in the search results
