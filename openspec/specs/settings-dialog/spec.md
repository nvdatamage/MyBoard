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
The gear SHALL open a light modal with the roster search, the saved team, and the projects section. The modal SHALL close from a Close control, from a click on the backdrop, and from Escape. Closing SHALL leave the selected board tab unchanged.

#### Scenario: Open and close
- **WHEN** the user activates the gear and then the Close control
- **THEN** the modal opens and then closes, and the board tab that was selected is still selected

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

### Requirement: Manage my projects section
After the Your team block, the settings panel SHALL show a horizontal rule and then a section headed "Manage my projects". That section SHALL use the same structure and styling as Manage your team: bold heading, search field with an icon inside it, results, a horizontal rule, then a visually separate "Your projects" block. "Manage your team" SHALL remain the first content. The projects section SHALL NOT include a Me row.

#### Scenario: Section order
- **WHEN** the settings modal is open
- **THEN** the visible order is Manage your team, its search, its results, a rule, Your team, a rule, Manage my projects, its search, its results, a rule, and Your projects

#### Scenario: Same row styling
- **WHEN** Your projects has a saved project and Your team has a saved teammate
- **THEN** those rows share the same layout classes

#### Scenario: Project logo
- **WHEN** a project row has a logo
- **THEN** the avatar slot shows that logo

#### Scenario: Project initials
- **WHEN** a project row has no logo
- **THEN** the avatar slot shows initials from the project name

### Requirement: Project search
The projects search field SHALL show a search icon inside the field. Its accessible name SHALL be "Search projects". Search SHALL run after two trimmed characters. Results SHALL be org projects whose names match, excluding already saved projects, capped at 20. Choosing a result SHALL save that project and remove it from the results. Remove SHALL be available on the saved row.

#### Scenario: Icon and name
- **WHEN** the settings modal is open
- **THEN** the projects field contains a search icon and its accessible name is "Search projects"

#### Scenario: Already saved hidden
- **WHEN** a search returns a project that is already saved
- **THEN** that project is not shown in the search results

#### Scenario: Add from results
- **WHEN** the user chooses a project search result
- **THEN** that project appears under Your projects and disappears from the search results

#### Scenario: Remove from projects
- **WHEN** the user removes a saved project
- **THEN** that project leaves Your projects
