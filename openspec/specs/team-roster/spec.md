# team-roster Specification

## Purpose

Stores the teammates the person running MyBoard picks, and lets them search the example organization and change that list from the settings modal.

## Requirements

### Requirement: Local roster
The server SHALL store teammates in `data/team.sqlite`. Each teammate SHALL keep the Azure DevOps identity id, the display name, and an image URL when one exists. The current user SHALL NOT be stored. The file SHALL be gitignored. Quitting the browser SHALL NOT clear the rows.

#### Scenario: Saved person survives a reload
- **WHEN** a teammate was added and the page is loaded again
- **THEN** that teammate is still listed

#### Scenario: Current user is not a row
- **WHEN** the current user is chosen from search
- **THEN** no roster row is created

### Requirement: Search people
A query of at least two characters SHALL search example users by display name, account name, or unique name. Groups SHALL NOT appear. The search SHALL run on the server with the existing token. The browser SHALL NOT receive the token. A shorter query SHALL NOT call Azure DevOps.

#### Scenario: Two characters
- **WHEN** the user searches for a two-character name
- **THEN** matching people are shown and groups are not

#### Scenario: One character
- **WHEN** the query is one character
- **THEN** no Azure DevOps identity request is made

### Requirement: Add and remove
Choosing a search result SHALL add that person. Choosing that person again SHALL NOT remove them. A remove control on the saved row SHALL remove that person. Each saved row SHALL show the display name and a profile icon or initials.

#### Scenario: Add
- **WHEN** the user chooses a person who is not saved
- **THEN** that person appears in the saved list

#### Scenario: Remove
- **WHEN** the user removes a saved person
- **THEN** that person leaves the saved list and stays in the database no longer

### Requirement: Search failure
A failed search SHALL show the error and SHALL NOT remove saved teammates.

#### Scenario: Identity request fails
- **WHEN** the identity search fails
- **THEN** the error is shown and the saved list is unchanged
