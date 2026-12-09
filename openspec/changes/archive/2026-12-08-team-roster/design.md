# Design

## Context

See proposal.md. The board has four tabs in `boardTabs` and no roster. `constitution.md` forbids SQLite and says the server only reads Azure DevOps. Node is v22.22.3, so `node:sqlite` `DatabaseSync` is available. The Azure DevOps client already calls `https://dev.azure.com/example` with `api-version` `7.1`, except `connectionData`, which uses `7.1-preview.1`. Profile images already go through `/api/avatar`.

## Goals / Non-Goals

**Goals:**

- A Settings tab that searches example people and adds or removes them.
- One gitignored SQLite file for that roster.
- The current user stays on the team without a row.

**Non-Goals:**

- The Team PRs tab. That is `team-pull-requests`.
- Caching pull requests, comments, or the token.
- Drizzle, `better-sqlite3`, Supabase, or a second token.
- Changing the four existing tabs.

## Decisions

- **Store.** `src/server/roster/team-store.ts` opens `data/team.sqlite` with `DatabaseSync`. The table is `teammate (id TEXT PRIMARY KEY, display_name TEXT NOT NULL, image_url TEXT)`. The directory is created on first use. Tests pass a temp file or `:memory:`. The client never imports this module.
- **Constitution.** Section 1 names Settings as the last tab and says the server reads Azure DevOps and may write only the roster file. Section 5 says the server stays read-only toward Azure DevOps. Section 6 allows `node:sqlite` for the roster and still forbids Supabase, Drizzle, `better-sqlite3`, oRPC, OpenAPI, and MCP. `.gitignore` gains `data/`.
- **Search.** `GET https://vssps.dev.azure.com/example/_apis/identities?searchFilter=General&filterValue={query}&queryMembership=None&api-version=7.1`. General covers display name, account name, and unique name. Drop identities with `isContainer` true. Cap the shown results at 20. The stored id is the identity `id`, the same id pull requests use for `createdBy.id`. Display name is `providerDisplayName`, otherwise `customDisplayName`. Image URL is `https://dev.azure.com/example/_api/_common/identityImage?id={id}`, then the existing avatar proxy. Fewer than two trimmed characters does not call Azure DevOps.
- **Boundary.** Server functions `listTeam`, `searchPeople`, `addTeammate`, and `removeTeammate` return result values. Zod parses the identity payload and the function inputs. `addTeammate` refuses an id equal to the authenticated user from `connectionData`. The Settings panel says "Your pull requests are always included."
- **Failure.** A failed search returns the error string and does not write the database.

## Risks / Trade-offs

- [The identity API can 401 when the PAT cannot read identities] → Settings shows that error. The saved rows stay. No second token is added.
- [Nitro may try to bundle `node:sqlite`] → Keep the import in the server module only. If the dev server cannot resolve it, mark `node:sqlite` external. Do not add a package.
- [`team-pull-requests` will insert a tab before Settings] → This change's "Settings is last" requirement is the order until that change lands.

## Migration Plan

Constitution, gitignore, store, identity search, server functions, Settings panel. Rollback deletes the module and the `data/` ignore line. An existing `data/team.sqlite` can be deleted by hand.
