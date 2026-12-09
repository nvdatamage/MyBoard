# pr-thread-writes Specification

## Purpose

Lets the board post one text reply on an existing Azure DevOps pull-request thread and mark that thread Resolved, using the server token only.

## Requirements

### Requirement: Reply posts a text comment
The server SHALL POST one comment to an existing thread. The body SHALL be trimmed text. An empty body SHALL NOT be posted. The body SHALL be at most 20,000 characters. The comment type SHALL be text. The client SHALL NOT receive the access token.

#### Scenario: Non-empty reply
- **WHEN** the user sends a reply whose trimmed text is not empty
- **THEN** the server posts that text as a comment on that thread and returns the mapped comment without the token

#### Scenario: Empty reply
- **WHEN** the user sends a reply that is only whitespace
- **THEN** the server does not call Azure DevOps and the modal stays open

### Requirement: Resolve sets fixed
The server SHALL PATCH an existing thread with body `{ "status": "fixed" }` and no other fields. It SHALL NOT post a comment as part of Resolve.

#### Scenario: Resolve
- **WHEN** the user activates Resolve
- **THEN** the server PATCHes that thread to `fixed` and does not POST a comment

### Requirement: Token stays on the server
Reply and Resolve SHALL run only as board server functions. The URL SHALL use `ADO_ORGANIZATION` plus the project's name, the repository id, and integer pull request and thread ids. A 403 result SHALL tell the user the token needs Pull Request Threads (Read & Write) on that organization. Logs SHALL include status only, never the token, the comment body, or a 401 body.

#### Scenario: Forbidden
- **WHEN** Azure DevOps returns 403
- **THEN** the page says the token needs Pull Request Threads (Read & Write) on that organization and does not include the token
