# wounded-pipelines Specification

## Purpose

Lists build pipelines whose latest run failed, limited to projects the user saved in Settings, and opens the failed run in Azure DevOps.

## Requirements

### Requirement: Failed latest run
Wounded pipelines SHALL list a build definition only when it belongs to a saved project and its latest build result is failed. A latest run that is canceled, partially succeeded, or still running SHALL stay off. A definition that has never run SHALL stay off. A paused definition whose latest build failed SHALL stay on.

#### Scenario: Latest run failed
- **WHEN** a saved project's pipeline has a latest build whose result is failed
- **THEN** that pipeline appears on Wounded pipelines

#### Scenario: Later success
- **WHEN** a pipeline's latest build succeeded after an older failure
- **THEN** that pipeline does not appear

#### Scenario: Canceled latest run
- **WHEN** a pipeline's latest build is canceled
- **THEN** that pipeline does not appear

#### Scenario: Never run
- **WHEN** a saved project's pipeline has no latest build
- **THEN** that pipeline does not appear

### Requirement: Card contents
Each Wounded pipelines card SHALL show the pipeline name, the project, the run number, and the finish time in America/Chicago with CST or CDT. When the definition path is more than `\`, the card SHALL also show that folder. The card SHALL NOT show an author, work items, a description, or a copy control. Cards SHALL be ordered oldest finish time first, then lower definition id.

#### Scenario: Failed run card
- **WHEN** a wounded pipeline's latest failed run is 2024 with finish time 2026-07-15T20:30:00Z
- **THEN** the card shows the pipeline name, the project, 2024, and the Central Time finish label

#### Scenario: Nested folder
- **WHEN** the definition path is `\Tools\CI`
- **THEN** the card shows that folder

#### Scenario: Older failure first
- **WHEN** two wounded pipelines finished at different times
- **THEN** the earlier finish sits above the later one

### Requirement: Open the failed run
Activating a Wounded pipelines card SHALL open a new browser tab to the failed run and SHALL leave the board in place. The URL SHALL be that run's Azure DevOps results page on `dev.azure.com` for the organization and project, including the build id.

#### Scenario: Click opens the run
- **WHEN** the user activates a wounded pipeline card whose latest failed build id is 88
- **THEN** a new browser tab opens to that build's results page and the board stays on Wounded pipelines

### Requirement: No projects saved
When no projects are saved, Wounded pipelines SHALL show count 0 and the message `Choose projects in Settings.` It SHALL NOT call the build API and SHALL NOT scan every org project.

#### Scenario: Empty project list
- **WHEN** Settings has no saved projects and Wounded pipelines has finished loading
- **THEN** the tab shows `Choose projects in Settings.` and no cards

### Requirement: Saved projects with no failures
When at least one project is saved and none of those projects has a latest failed run, Wounded pipelines SHALL say `Nothing matches.` and SHALL NOT show another tab's cards.

#### Scenario: All latest runs green
- **WHEN** saved projects load and every latest build is not failed
- **THEN** Wounded pipelines shows `Nothing matches.` and no cards

### Requirement: Build read failure
A 403 on the wounded-pipelines read SHALL tell the user the token needs Build (Read) and SHALL NOT clear the pull-request tabs. When one saved project cannot be read and another can, the tab SHALL show the successes and SHALL name the project that failed. A later failure SHALL keep the last cards.

#### Scenario: Missing Build scope
- **WHEN** Azure DevOps returns 403 for the build definitions read
- **THEN** the banner says the token needs Build (Read) and Ready to merge still shows its cards

#### Scenario: One project fails
- **WHEN** project Alpha cannot be read and project Beta has a failed latest run
- **THEN** Beta's card appears and the error names Alpha

### Requirement: Fetch timing
Opening the board SHALL start the wounded-pipelines read immediately. Selecting the tab SHALL NOT start another Azure DevOps reload. Clicking refresh while Wounded pipelines is selected SHALL reload only that tab. This read SHALL NOT delay Ready to merge, Review code, Comments on my PRs, or Replies to my reviews becoming ready.

#### Scenario: Full load starts the read
- **WHEN** the user opens the board
- **THEN** Wounded pipelines shows a loading mark without waiting for a visit

#### Scenario: Switch does not refetch
- **WHEN** Wounded pipelines has loaded and the user selects it after visiting another tab
- **THEN** no new Azure DevOps reload starts

#### Scenario: Other tabs do not wait
- **WHEN** pull requests have been read and the wounded-pipelines read is still in progress
- **THEN** Ready to merge can show its check while Wounded pipelines still shows a loading mark

### Requirement: Selected projects persist
Saved projects SHALL survive a browser reload in the same local roster file as teammates. Adding or removing a project SHALL NOT reload the board by itself. The next full load or a refresh of Wounded pipelines SHALL use the saved list.

#### Scenario: Reload keeps projects
- **WHEN** the user saves a project and reloads the page
- **THEN** Settings still lists that project under Your projects

#### Scenario: Remove waits for refresh
- **WHEN** the user removes a project while Wounded pipelines already shows cards
- **THEN** those cards stay until a full load or a refresh of that tab
