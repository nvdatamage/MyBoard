# Design

## Context

See proposal.md. Settings already live-searches after two trimmed characters via `searchPeople` → `searchIdentities` → IMS `GET /_apis/identities` with `searchFilter=General` and `filterValue` set to the trimmed query. Groups are dropped, results cap at 20, saved teammates and the token owner are hidden in the panel. There is a stale-request generation counter and no debounce. Matching quality is whatever IMS General returns; tests stub `"pa"` → Paul and do not pin prefix typeahead.

Cristo graded this **ordinary**. Nightshift records these defaults from his recommended approach (not a user interview): token prefix including last names, keep the two-character floor, keep account/unique-name matches, IMS first then Identity Picker, no org-directory download, no substring requirement (`dison` need not match Madison).

## Goals / Non-Goals

**Goals:**

- Prove whether current IMS General already prefix-matches display-name tokens in this org; if it does, pin it with tests and leave the URL.
- If it does not, the smallest server change that typeaheads: IMS tweak (`filterValue` wildcard or `searchFilter=DisplayName`), then Identity Picker, still server-side, same PAT, still drop groups, still cap 20.
- Fixture tests for `"mad"` / Madison-style and `"Cal"` / Calvin+Caleb-style (and a last-name prefix), not only `"pa"` → Paul.

**Non-Goals:**

- Client-only filtering of empty ADO hits.
- Prefetching Graph/entitlement users to filter locally.
- Dropping the two-character minimum.
- Fuzzy / typo search.
- Hardcoding Madison, Calvin, or Caleb in production data.
- Changing roster SQLite, Team PRs, or Settings layout.

## Decisions

1. **Match mode is case-insensitive prefix on whitespace-separated display-name tokens**, including last names (`Cal` matches Calvin, Caleb, and Calhoun). Whole-string-only prefix would miss given names when ADO stores `Smith, Madison`. Substring is out of scope.
2. **Keep account name and unique name** on the same search. If a DisplayName-only query would drop those, keep a General (or equivalent) query in the mix or merge results, still cap 20.
3. **Prove then choose the API**, in order: (1) existing IMS General, (2) contained IMS tweak, (3) Identity Picker the ADO people picker uses. Do not download the org directory. Constitution stays read-only toward Azure DevOps. GETTING_STARTED / constitution change only if picker needs more than Identity (Read).
4. **Keep live `onInput`, generation guard, cap 20, group drop, hide saved/self.** Do not add debounce unless the chosen API forces it.
5. **Tests own the examples.** Use Madison / Calvin / Caleb-shaped fixtures in `client.spec.ts` (and panel tests if the panel still maps the list). Production search remains whatever people exist in the org.

Alternatives set aside: client-only filter (empty IMS stays empty); Graph dump (extra scopes); one-character search (rate limit, existing spec).

## Risks / Trade-offs

- [IMS General does not typeahead given names] → Fall through the API order in Decision 3; do not “fix” only the panel.
- [Identity Picker is preview-shaped / extra scope] → Stop for a PAT/scope change; do not silently add a constitution or GETTING_STARTED requirement.
- [Display-name order `Last, First` vs `First Last`] → Token prefix, not whole-string prefix.
- [Short prefixes + cap 20 hide later hits] → Keep ADO ordering and cap 20; do not paginate in this change.
- [Broader matching increases live-search traffic] → Keep the generation counter; no debounce unless a chosen API requires it.

## Migration Plan

No stored data. Next Settings search uses the new match behavior. Rollback is revert of `searchIdentities` and tests.

## Open Questions

None. Substring, one-character search, and fuzzy match stay out of scope unless a later change asks for them.
