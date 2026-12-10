# settings-dialog Specification

## Purpose

Opens the team roster from a header gear in a modal, and keeps saved teammates out of the search results.

## Requirements

### Requirement: Settings gear
The header SHALL show a gear button. Its accessible name SHALL be "Settings". The board SHALL NOT show a Settings tab. Opening the gear SHALL NOT change the selected pull-request tab. The refresh icon SHALL stay on the tab row.

#### Scenario: Gear in the header
- **WHEN** the board is shown
- **THEN** the header has a Settings gear, the tab list has no Settings tab, and the refresh icon is on the tab row

#### Scenario: Selected tab stays
- **WHEN** Review code is selected and the user opens Settings
- **THEN** Review code remains the selected tab

### Requirement: Settings modal
The gear SHALL open a light modal with the roster search and the saved team. The modal SHALL close from a Close control, from a click on the backdrop, and from Escape. Closing SHALL leave the selected pull-request tab unchanged.

#### Scenario: Open and close
- **WHEN** the user activates the gear and then the Close control
- **THEN** the modal opens and then closes, and the pull-request tab that was selected is still selected

### Requirement: Search section
The roster search SHALL sit in a section headed "Manage your team". That section SHALL contain, in order, the heading, the search field, and the search results. A horizontal rule SHALL follow the search results and SHALL mark the end of that section. The rule SHALL NOT sit between the heading and the search field. The "Your team" block SHALL follow the rule.

#### Scenario: Section ends after the results
- **WHEN** the settings modal is open
- **THEN** the visible order is the heading "Manage your team", the search field, the search results, a horizontal rule, and then the "Your team" block

### Requirement: Separate team block
Saved teammates SHALL be shown under a "Your team" heading in a block that is visually separate from the search results.

#### Scenario: Two groups
- **WHEN** the modal has search results and at least one saved teammate
- **THEN** the results and the saved teammate are in different sections, and the saved section is titled "Your team"

### Requirement: Saved people leave the results
A saved teammate SHALL NOT appear in the search results. Choosing a search result SHALL add that person and remove them from the results. Choosing a result SHALL NOT remove a teammate. Remove SHALL be available on the saved row.

#### Scenario: Already saved
- **WHEN** a search returns a person who is already on the team
- **THEN** that person is not shown in the search results

#### Scenario: Add from results
- **WHEN** the user chooses a search result
- **THEN** that person appears under "Your team" and disappears from the search results

#### Scenario: Remove from the team
- **WHEN** the user removes a saved teammate
- **THEN** that person leaves "Your team"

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
