# Spec Delta

## Purpose

Makes a loading tab look dim and in motion, then restores it when that tab is ready and the count returns.

## ADDED Requirements

### Requirement: Loading tab is dim
While a tab shows its loading mark, that tab's fill and label SHALL be slightly dimmer than the same tab when it is idle. The count corner SHALL stay at full strength. A selected loading tab SHALL stay selected and SHALL still be dimmer than a selected idle tab.

#### Scenario: One tab is still loading
- **WHEN** "Comments on my PRs" shows a loading mark and "Approved PRs" is idle
- **THEN** the Comments fill and label are dimmer than the Approved fill and label, and both count corners are the same strength

#### Scenario: The selected tab is loading
- **WHEN** the selected tab shows a loading mark
- **THEN** that tab stays selected and its fill and label are dimmer than they are after the mark becomes a check

### Requirement: Loading mark moves
The loading mark SHALL be an open arc that moves. It SHALL NOT be a complete circle that sits still. When the user prefers reduced motion, the arc SHALL pulse instead of spinning, and it SHALL NOT close into a complete circle.

#### Scenario: Motion is allowed
- **WHEN** a tab shows a loading mark and the user has not requested reduced motion
- **THEN** the mark is an open arc that keeps turning

#### Scenario: Reduced motion
- **WHEN** a tab shows a loading mark and the user prefers reduced motion
- **THEN** the mark pulses and is not a complete still circle

### Requirement: Ready tab lights up
When a tab becomes ready, its fill and label SHALL return to the idle brightness at the same time the green check appears. On a full load, the check SHALL stay until every card tab is ready, and the checks SHALL clear together. On a refresh of one tab, that tab's check SHALL clear on its own. After a tab's check clears, the corner SHALL show that tab's count, including 0.

#### Scenario: This tab is ready and another is not
- **WHEN** a full load shows a green check on "Approved PRs" and a comment tab still shows a loading mark
- **THEN** "Approved PRs" is at idle brightness with the green check, and the comment tab stays dim with its moving mark

#### Scenario: Progress ends
- **WHEN** the checks clear
- **THEN** every tab that was in that load is at idle brightness and each of those corners shows its count
