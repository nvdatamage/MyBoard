# Proposal

## Why

Settings teammate search already runs on each keystroke once the query is two characters, but matching is whatever Azure DevOps IMS `searchFilter=General` returns. Partial given-name queries such as `mad` or `Cal` often miss people whose display names start with those letters, so the field looks live while the results are not typeahead.

## What Changes

- Keep live search, the two-character floor, server-only token, group drop, cap 20, and hiding saved teammates plus the token owner.
- Require case-insensitive prefix matching on display-name tokens so `mad` surfaces Madison-style names and `Cal` surfaces Calvin- and Caleb-style names. Those names are examples of the mode, not a hardcoded list.
- Keep matching on account name and unique name as today.
- Do not change the roster store, Team PRs, or the Settings layout unless copy/timing must change (it should not).

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `team-roster`: Search people must typeahead on partial queries using case-insensitive prefix on display-name tokens, while keeping the two-character floor, group exclusion, and account/unique-name matches.

## Impact

- `src/server/ado/client.ts` identity search (`searchIdentities`) and `src/server/ado/client.spec.ts`.
- `src/features/board/settings-panel.tsx` only if client-side filtering is needed after a server result (prefer server-side match quality).
- `src/features/board/settings-panel.spec.ts` and roster action tests as needed.
- No constitution change unless a new API requires a new PAT scope. GETTING_STARTED only if Identity (Read) is not enough.
