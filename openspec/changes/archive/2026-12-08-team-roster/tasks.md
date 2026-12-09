# Tasks

## 1. Constitution and ignore rule

- [x] 1.1 Amend `constitution.md` so the page ends with Settings, the server may write only `data/team.sqlite` through `node:sqlite`, and Supabase, Drizzle, `better-sqlite3`, oRPC, OpenAPI, and MCP stay forbidden. Add `data/` to `.gitignore`. Verify the constitution text names those limits.

## 2. Roster store

- [x] 2.1 Add `src/server/roster/team-store.ts` with `DatabaseSync`, the `teammate` table, and list, add, and remove. Refuse to add an id equal to the current user. Verify `team-store.spec.ts` against a temp file: a row survives a new connection, the current user is not inserted, and remove deletes that id only.

## 3. Identity search

- [x] 3.1 Search `https://vssps.dev.azure.com/example/_apis/identities` with `searchFilter=General`, `queryMembership=None`, and `api-version=7.1`. Drop containers, cap at 20, and skip calls shorter than two trimmed characters. Verify `client.spec.ts` with a fake fetch: a person is returned, a group is not, and one character makes no request.

## 4. Settings tab

- [x] 4.1 Add server functions for list, search, add, and remove, then the Settings tab with a search box, results, saved rows, remove controls, and the line "Your pull requests are always included." No count notch. Proxy images through the existing avatar route. Verify the component test adds a person, removes that person, does not save the current user, and a failed search leaves the saved list in place.
