# Spec Delta

## MODIFIED Requirements

### Requirement: Settings gear
The header SHALL show a gear button. Its accessible name SHALL be "Settings". The board SHALL NOT show a Settings tab. Opening the gear SHALL NOT change the selected pull-request tab. The refresh icon SHALL stay on the tab row.

#### Scenario: Gear in the header
- **WHEN** the board is shown
- **THEN** the header has a Settings gear, the tab list has no Settings tab, and the refresh icon is on the tab row

#### Scenario: Selected tab stays
- **WHEN** Review code is selected and the user opens Settings
- **THEN** Review code remains the selected tab
