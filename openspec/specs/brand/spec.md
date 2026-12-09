# brand Specification

## Purpose

Sets the board's purple primary and mauve secondary, and names the surfaces that stay white, yellow, green, or ink.

## Requirements

### Requirement: Primary purple
The header, text links, focus outline, selected tab's top edge, card hover border, avatar fallback, count notch, favicon square, and the bold fact and work labels SHALL be `#563373`. Text links include comment cards, the comment modal, and links inside a formatted preview. The fact and work labels are PR, Thread, Project, Repository, and Work.

#### Scenario: Link on a comment card
- **WHEN** a comment card shows "Open this comment in Azure DevOps"
- **THEN** that link is `#563373`

#### Scenario: Favicon
- **WHEN** the browser loads the favicon
- **THEN** the square is `#563373` and the M is white

#### Scenario: Fact label
- **WHEN** a card shows a Project label
- **THEN** that label is `#563373`

### Requirement: Secondary mauve
`#A491B3` SHALL be used for card and dialog borders, a band directly under the header, and the top edge of an unselected tab. Card faces SHALL stay `#ffffff`.

#### Scenario: Header band
- **WHEN** the board is shown
- **THEN** a `#A491B3` band sits directly under the header

### Requirement: No Facebook blue
The page background and the unselected tab fill SHALL be light mixes of `#A491B3` and white. The interface SHALL NOT use `#3b5998`, `#d8dfea`, `#e7ebf2`, or `#bdc7d8`.

#### Scenario: Page background
- **WHEN** the board is shown
- **THEN** the page background is a light mix of `#A491B3` and white and is not `#d8dfea`

### Requirement: Kept colors
The draft badge and the code highlight SHALL stay `#fff3a0`. The ready check SHALL stay `#7dff9a`. Body text SHALL stay `#3e4654`. The wordmark and the loading mark SHALL stay white.

#### Scenario: Draft badge
- **WHEN** a card shows the Draft badge
- **THEN** that badge is `#fff3a0`

#### Scenario: Ready check
- **WHEN** a tab shows its ready check
- **THEN** that check is `#7dff9a`
