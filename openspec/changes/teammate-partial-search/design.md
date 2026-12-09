# Design

## Context

See proposal.md. Settings already live-searches after two trimmed characters via `searchPeople` → `searchIdentities` → IMS `GET /_apis/identities` with `searchFilter=General` and `filterValue` set to the trimmed query. Groups are dropped, results cap at 20, saved teammates and the token owner are hidden in the panel. There is a stale-request generation counter and no debounce. Matching quality is whatever IMS General returns; tests stub `"pa"` → Paul and do not pin prefix typeahead.

Cristo graded this **ordinary**. Nightshift defaults: token prefix including last names, two-character floor, keep account/unique-name matches, no substring (`dison` need not match Madison).

Jet proved IMS General is exact-only on this PAT, IMS tweaks returned 0, and Identity Picker is 401. The user chose **server-side Graph users**: an unfiltered org page is the Azure member-list pattern; keep that list on the server, prefix-filter, never send the directory to the browser.

## Goals / Non-Goals

**Goals:**

- `searchIdentities` typeaheads with case-insensitive display-name token prefixes using a **server-side** Graph user list (in-memory cache), still drop groups, still cap 20, same PAT.
- Fixture tests for `"mad"` / Madison-style and `"Cal"` / Calvin+Caleb-style (and a last-name prefix), not only `"pa"` → Paul.

**Non-Goals:**

- Client-only filtering of empty ADO hits.
- Sending the org directory to the browser.
- Identity Picker (401 on this PAT).
- Dropping the two-character minimum.
- Fuzzy / typo search.
- Hardcoding Madison, Calvin, or Caleb in production data.
- Changing roster SQLite, Team PRs, or Settings layout.

## Decisions

1. **Match mode is case-insensitive prefix on whitespace-separated and comma-separated display-name tokens**, including last names (`Cal` matches Calvin, Caleb, and Calhoun). Whole-string-only prefix would miss given names when ADO stores `Smith, Madison`. Substring is out of scope.
2. **Keep account name and unique name** on the same search. If a DisplayName-only query would drop those, keep a General (or equivalent) query in the mix or merge results, still cap 20.
3. **Graph users on the server.** `GET /_apis/graph/users` already returned 200 with this PAT and ignores the query string. Cache pages in process memory (walk continuation until the cache is complete or until 20 prefix matches are filled). Filter display-name tokens (and account/mail local-part if present on the Graph user) with the same case-insensitive prefix rules. Return at most 20 people. Do not put the list in the browser. Constitution stays read-only toward Azure DevOps. Do not edit GETTING_STARTED unless a new scope is actually required (this PAT already reads Graph users).
4. **Keep live `onInput`, generation guard, cap 20, group drop, hide saved/self.** Do not add debounce unless the cache fill forces it.
5. **Tests own the examples.** Stub Graph user pages in `client.spec.ts` (Madison / Calvin / Caleb-shaped). Production search remains whatever people exist in the org.

Alternatives set aside: client-only filter; Identity Picker extra PAT; one-character search.

## Risks / Trade-offs

- [Graph first page is ~499 users] → Cache on the server; filter in `searchIdentities`; never ship the page to Settings.
- [Live search would refetch Graph every keystroke] → Reuse the in-memory cache; generation guard still drops stale filters.
- [Display-name order `Last, First` vs `First Last`] → Token prefix, not whole-string prefix.
- [Short prefixes + cap 20 hide later hits] → Keep ADO ordering and cap 20; do not paginate in this change.
- [Broader matching increases live-search traffic] → Keep the generation counter; no debounce unless a chosen API requires it.

## Migration Plan

No stored data. Next Settings search uses the new match behavior. Rollback is revert of `searchIdentities` and tests.

## Open Questions

None. Substring, one-character search, and fuzzy match stay out of scope unless a later change asks for them.
