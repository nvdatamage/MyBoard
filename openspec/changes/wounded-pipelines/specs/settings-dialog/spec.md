# Spec Delta

## MODIFIED Requirements

### Requirement: Settings modal
The gear SHALL open a light modal with the roster search, the saved team, and the projects section. The modal SHALL close from a Close control, from a click on the backdrop, and from Escape. Closing SHALL leave the selected board tab unchanged.

#### Scenario: Open and close
- **WHEN** the user activates the gear and then the Close control
- **THEN** the modal opens and then closes, and the board tab that was selected is still selected

## ADDED Requirements

### Requirement: Manage my projects section
After the Your team block, the settings panel SHALL show a horizontal rule and then a section headed "Manage my projects". That section SHALL use the same structure and styling as Manage your team: bold heading, search field with an icon inside it, results, a horizontal rule, then a visually separate "Your projects" block. "Manage your team" SHALL remain the first content. The projects section SHALL NOT include a Me row.

#### Scenario: Section order
- **WHEN** the settings modal is open
- **THEN** the visible order is Manage your team, its search, its results, a rule, Your team, a rule, Manage my projects, its search, its results, a rule, and Your projects

#### Scenario: Same row styling
- **WHEN** Your projects has a saved project and Your team has a saved teammate
- **THEN** those rows share the same layout classes

#### Scenario: Project logo
- **WHEN** a project row has a logo
- **THEN** the avatar slot shows that logo

#### Scenario: Project initials
- **WHEN** a project row has no logo
- **THEN** the avatar slot shows initials from the project name

### Requirement: Project search
The projects search field SHALL show a search icon inside the field. Its accessible name SHALL be "Search projects". Search SHALL run after two trimmed characters. Results SHALL be org projects whose names match, excluding already saved projects, capped at 20. Choosing a result SHALL save that project and remove it from the results. Remove SHALL be available on the saved row.

#### Scenario: Icon and name
- **WHEN** the settings modal is open
- **THEN** the projects field contains a search icon and its accessible name is "Search projects"

#### Scenario: Already saved hidden
- **WHEN** a search returns a project that is already saved
- **THEN** that project is not shown in the search results

#### Scenario: Add from results
- **WHEN** the user chooses a project search result
- **THEN** that project appears under Your projects and disappears from the search results

#### Scenario: Remove from projects
- **WHEN** the user removes a saved project
- **THEN** that project leaves Your projects
