# favicon Specification

## Purpose

Shows a MyBoard mark in the browser tab that matches the purple header.

## Requirements

### Requirement: Document head links the favicon
The board document SHALL link a favicon at `/favicon.svg` with type `image/svg+xml`.

#### Scenario: Open the board
- **WHEN** the user opens the board
- **THEN** the document head links `/favicon.svg` as the icon

### Requirement: Purple M mark
The favicon SHALL be a square filled with `#563373` and a white letter M drawn as paths. It SHALL NOT use a text element, a downloaded font, or a remote image.

#### Scenario: Icon file
- **WHEN** the favicon file is read
- **THEN** it contains the fill `#563373` and a white M on that square
