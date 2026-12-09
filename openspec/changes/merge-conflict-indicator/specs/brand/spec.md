# Spec Delta

## ADDED Requirements

### Requirement: Conflict mark red
The merge-conflict mark's exclamation point and `*Has merge conflicts` text SHALL use `#c62828`. The draft badge SHALL stay `#fff3a0`. The fetch-notice exclamation SHALL stay its existing dark yellow.

#### Scenario: Conflict mark color
- **WHEN** a pull-request card shows `*Has merge conflicts`
- **THEN** that mark is `#c62828` and the Draft badge is still `#fff3a0`
