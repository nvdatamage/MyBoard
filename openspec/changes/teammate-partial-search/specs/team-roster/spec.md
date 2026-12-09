# Spec Delta

## MODIFIED Requirements

### Requirement: Search people
A query of at least two characters SHALL search example users by display name, account name, or unique name. Groups SHALL NOT appear. The search SHALL run on the server with the existing token. The browser SHALL NOT receive the token. A shorter query SHALL NOT call Azure DevOps. Display-name matching SHALL be case-insensitive prefix matching on each whitespace-separated and comma-separated token of the display name, so a query that is a prefix of a given name or a last name SHALL return that person.

#### Scenario: Two characters
- **WHEN** the user searches for a two-character name
- **THEN** matching people are shown and groups are not

#### Scenario: One character
- **WHEN** the query is one character
- **THEN** no Azure DevOps identity request is made

#### Scenario: Given-name prefix
- **WHEN** the trimmed query is a case-insensitive prefix of a person's given-name token (for example `mad` for Madison, or `Cal` for Calvin and Caleb)
- **THEN** those people appear in the results if they are not already saved and are not the current user

#### Scenario: Last-name prefix
- **WHEN** the trimmed query is a case-insensitive prefix of a person's last-name token
- **THEN** that person appears in the results if they are not already saved and are not the current user

#### Scenario: Case does not matter
- **WHEN** the query differs from a name token only by letter case
- **THEN** the same people are returned as for the canonical casing
