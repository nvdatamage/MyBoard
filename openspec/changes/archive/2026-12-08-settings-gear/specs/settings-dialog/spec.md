# Spec Delta

## Purpose

Opens the team roster from a header gear in a modal, and keeps saved teammates out of the search results.

## ADDED Requirements

### Requirement: Settings gear
The header SHALL show a gear button. Its accessible name SHALL be "Settings". The board SHALL NOT show a Settings tab. Opening the gear SHALL NOT change the selected pull-request tab. The refresh icon SHALL stay on the tab row.

#### Scenario: Gear in the header
- **WHEN** the board is shown
- **THEN** the header has a Settings gear, the tab list has no Settings tab, and the refresh icon is on the tab row

#### Scenario: Selected tab stays
- **WHEN** Team PRs is selected and the user opens Settings
- **THEN** Team PRs remains the selected tab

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
