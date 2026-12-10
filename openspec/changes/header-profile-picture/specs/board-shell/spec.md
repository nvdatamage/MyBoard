# Spec Delta

## ADDED Requirements

### Requirement: Header owner icon
When the token owner's identity is known, the header SHALL show a 48px square profile icon immediately left of the "MyBoard" heading. The icon SHALL use the same square picture-or-initials treatment as other profile icons on the board.

#### Scenario: Loaded board with known owner
- **WHEN** the board has loaded with a valid token owner
- **THEN** a square profile icon sits immediately left of the "MyBoard" heading

#### Scenario: Same square as other photos
- **WHEN** the header shows the owner icon and Settings shows Me
- **THEN** both icons are square and the same size

### Requirement: Header owner icon omitted when unknown
When the token owner's identity is not known, the header SHALL NOT show a profile icon. The "MyBoard" heading and Settings gear SHALL remain.

#### Scenario: Identity unknown
- **WHEN** the board cannot identify the token owner
- **THEN** the header has no profile icon and still shows "MyBoard" and the Settings gear

### Requirement: Header owner photo fallback
When the header shows the owner icon and the photo cannot load, the icon SHALL show initials from the owner's display name. When that name is empty, the icon SHALL show "?".

#### Scenario: Missing photo
- **WHEN** the owner is known and the photo fails to load
- **THEN** the header icon shows initials

#### Scenario: Empty name
- **WHEN** the owner is known and the display name is empty
- **THEN** the header icon shows "?"

### Requirement: Header owner icon is decorative
The header profile icon SHALL NOT open Settings or any other control. The Settings gear SHALL remain the control that opens Settings. The header SHALL NOT add the owner's display name next to the wordmark.

#### Scenario: Icon is not a control
- **WHEN** the header shows the owner icon
- **THEN** the icon is not a button and the Settings gear still opens Settings

#### Scenario: Wordmark stays MyBoard
- **WHEN** the header shows the owner icon
- **THEN** the heading text is still "MyBoard" with no display name beside it
