# comment-dialog Specification

## Purpose

Places the open comment modal in the viewport so the thread sits in the middle of the window, a little above center.

## Requirements

### Requirement: Horizontal center
The open comment modal SHALL be centered on the horizontal axis of the viewport. The midpoint of its left and right edges SHALL be the midpoint of the viewport's left and right edges.

#### Scenario: Open comment modal
- **WHEN** the comment modal is open
- **THEN** the horizontal center of the modal is the horizontal center of the viewport

### Requirement: Raised vertical center
The open comment modal SHALL sit slightly above the vertical center of the viewport. The midpoint of its top and bottom edges SHALL be 42% of the viewport height, measured from the top of the viewport.

#### Scenario: Short comment
- **WHEN** the comment modal is open and its content is shorter than the viewport
- **THEN** the vertical center of the modal is at 42% of the viewport height

### Requirement: Stay on screen
The open comment modal SHALL keep at least 24px between each of its edges and the matching edge of the viewport. Content that does not fit SHALL scroll inside the modal. The modal SHALL NOT move to the left edge or the top edge to make room.

#### Scenario: Tall thread
- **WHEN** the comment modal is open and the thread is taller than the space around that raised center
- **THEN** the modal remains at least 24px inside every viewport edge and the extra text scrolls inside the modal

### Requirement: Composer stays inside the modal
The Reply field, the Reply button, and Resolve SHALL sit in the comment modal's existing scroll area. They SHALL NOT sit outside the 24px inset cap. On Replies to my reviews the order SHALL be code, comments, composer. On Comments on my PRs the order SHALL be comments, composer, code.

#### Scenario: Tall thread
- **WHEN** the modal is open and the thread is taller than the raised center
- **THEN** the composer scrolls with the comments inside the modal and the modal stays at least 24px inside every viewport edge
