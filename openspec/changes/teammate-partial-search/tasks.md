# Tasks

## 1. Prefix typeahead

- [ ] 1.1 Pin identity search so a two-character query is a case-insensitive prefix of display-name tokens (given and last names) using a server-side Graph user cache (`GET /_apis/graph/users`), not IMS typeahead and not Identity Picker. Verify `src/server/ado/client.spec.ts`: `"mad"` returns a Madison-style person, `"Cal"` returns Calvin- and Caleb-style people, a last-name prefix returns that person, mixed case matches, groups are still dropped, results still cap at 20, one-character queries still do not call Azure DevOps, the token never appears in the result, and the Graph list is not returned to the caller as a dump. Do not edit constitution or GETTING_STARTED unless a new PAT scope is actually required.

- [ ] 1.2 Keep Settings live search, the generation guard, hide-saved/self, and the two-character floor. Verify `src/features/board/settings-panel.spec.ts` (and roster action tests if they stub `searchPeople`) still skip ADO below two characters and show whatever people `searchPeople` returns for a prefix query without client-only filtering of empty hits.

## Workflow follow-up

- Archive the change after review. Nightshift does not archive.
