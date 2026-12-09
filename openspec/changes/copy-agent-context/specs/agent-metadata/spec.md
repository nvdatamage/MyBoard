# Spec Delta

## MODIFIED Requirements

### Requirement: Copy control
Each card SHALL show a button with the existing clipboard icon and, to the right of that icon and inside the button's border, the visible text "Copy Agent Context". The hover text and the accessible name SHALL be that same string. The button SHALL sit at the end of the card's first fact line when it fits on that line. When it does not fit, it SHALL sit on its own row under the facts, not at the right of a wrapped fact line.

#### Scenario: Hover
- **WHEN** the user hovers the button on a card
- **THEN** the hover message is "Copy Agent Context" and the button shows that text beside the clipboard icon

#### Scenario: Every card tab
- **WHEN** any tab shows a card
- **THEN** that card has the copy button with the clipboard icon and the visible text "Copy Agent Context" inside its border

#### Scenario: Fits on the fact line
- **WHEN** the button fits on the card's first fact line
- **THEN** it stays on that line

#### Scenario: Must wrap
- **WHEN** the button does not fit on the card's first fact line
- **THEN** it sits on its own row under the facts

## ADDED Requirements

### Requirement: Copy control chrome
The copy control label SHALL use 12px type. The control SHALL use the same chrome as the header refresh and settings gear: `var(--link)` color, `var(--card)` background, `1px solid var(--line)` with a 4px bottom edge, and hover that keeps the card background. It SHALL NOT use a 48px minimum size.

#### Scenario: Compact gear chrome
- **WHEN** the copy button is shown on a card
- **THEN** its label is 12px, it uses the header refresh and settings-gear color, card background, 1px line border with a 4px bottom edge, hover that keeps the card background, and no 48px minimum size

## MODIFIED Requirements

### Requirement: Copy result
After a successful copy, the control SHALL report "Copied" in its visible text, its hover text, and its accessible name, and a green check SHALL replace the clipboard icon. It SHALL then return to the clipboard icon and "Copy Agent Context". When the copy fails, the page SHALL say "Could not copy." and the button SHALL show the clipboard icon and "Copy Agent Context". That failure text SHALL NOT include the metadata. The copied text SHALL NOT contain the access token.

#### Scenario: Success
- **WHEN** the clipboard accepts the text
- **THEN** the button shows a green check and the text "Copied", and later shows the clipboard icon and "Copy Agent Context" again

#### Scenario: Failure
- **WHEN** the clipboard rejects the text
- **THEN** the page says "Could not copy." and that message does not contain the pull request title, and the button shows the clipboard icon and "Copy Agent Context"
