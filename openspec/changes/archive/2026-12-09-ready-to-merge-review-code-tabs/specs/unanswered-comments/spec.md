# Spec Delta

## MODIFIED Requirements

### Requirement: Include all active comments
"Comments on my PRs" SHALL show a checkbox labeled exactly `Include all active comments`. It SHALL be first in that tab's filter row. It SHALL be unchecked when the page opens. "Replies to my reviews", Ready to merge, and Review code SHALL NOT show that checkbox. The choice SHALL NOT be stored. Refresh SHALL keep it. A browser reload SHALL uncheck it.

#### Scenario: Default
- **WHEN** the user opens Comments on my PRs
- **THEN** the checkbox is visible, first in the filter row, and unchecked

#### Scenario: Other tabs
- **WHEN** the user selects Replies to my reviews
- **THEN** that tab has no `Include all active comments` checkbox
