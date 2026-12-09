# Proposal

## Why

Reviewer of the day needs a team the person running MyBoard can change. The board has no team list. Paul and Caleb are not in this repo. They are optional reviewers in the pull-request skill only.

## What Changes

- Add a Settings tab after the four existing tabs. It is last until Team PRs is added in front of it.
- Search example people by name and add or remove more than one. Groups do not appear.
- The current user is always on the team and is not a saved row.
- Store the roster in a local SQLite file with Node's built-in `node:sqlite`. The file is gitignored. There is no Supabase and no Drizzle.
- The browser never sees the token. Search and saves go through server functions.
- This change does not add the Team PRs tab and does not change who appears on the four existing tabs.

The user asked for SQLite. That amends constitution sections 1, 5, and 6, which forbid a database and say the server only reads Azure DevOps. The server stays read-only toward Azure DevOps. It may write only the roster file.

## Capabilities

### New Capabilities

- `team-roster`: Settings, identity search, and the local roster.

### Modified Capabilities

- None. `openspec/specs` is empty.

## Impact

- `constitution.md` and `.gitignore`.
- A server-only roster module and Azure DevOps identity search.
- A Settings panel on the board page.
- No new package. Node is v22.22.3, which includes `node:sqlite`.
