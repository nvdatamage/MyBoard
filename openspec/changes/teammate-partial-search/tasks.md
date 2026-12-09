# Tasks

## 1. Prefix typeahead

- [ ] 1.1 Pin identity search so a two-character query is a case-insensitive prefix of display-name tokens (given and last names). Verify `src/server/ado/client.spec.ts`: `"mad"` returns a Madison-style person, `"Cal"` returns Calvin- and Caleb-style people, a last-name prefix returns that person, mixed case matches, groups are still dropped, results still cap at 20, one-character queries still do not call Azure DevOps, and the token never appears in the result. Change `searchIdentities` only as far as the design's API order requires (existing IMS General, then a contained IMS tweak, then Identity Picker). Do not prefetch the org directory. Do not edit constitution or GETTING_STARTED unless the chosen API needs more than Identity (Read); if it does, stop and report that.

- [ ] 1.2 Keep Settings live search, the generation guard, hide-saved/self, and the two-character floor. Verify `src/features/board/settings-panel.spec.ts` (and roster action tests if they stub `searchPeople`) still skip ADO below two characters and show whatever people `searchPeople` returns for a prefix query without client-only filtering of empty hits.

## Workflow follow-up

- Archive the change after review. Nightshift does not archive.
