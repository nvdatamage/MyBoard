# Spec Delta

## MODIFIED Requirements

### Requirement: Settings gear
The header SHALL show a gear button. Its accessible name SHALL be "Settings". The board SHALL NOT show a Settings tab. Opening the gear SHALL NOT change the selected pull-request tab. The refresh icon SHALL stay on the tab row. The fetch-problems button, when present, SHALL sit immediately before the gear and SHALL NOT be the gear.

#### Scenario: Gear in the header
- **WHEN** the board is shown
- **THEN** the header has a Settings gear, the tab list has no Settings tab, and the refresh icon is on the tab row

#### Scenario: Selected tab stays
- **WHEN** "Open PRs" is selected and the user opens Settings
- **THEN** "Open PRs" remains the selected tab

#### Scenario: Fetch notice is separate
- **WHEN** a fetch failure is showing and the user activates "Fetch problems"
- **THEN** Settings does not open
