# Tasks

## 1. Dated Central Time label

- [x] 1.1 Extend `formatCentralTime` with an optional `now` that defaults to the current instant. For a Chicago day that is neither today nor yesterday, lead with the short month, day, and year, then the existing clock time and `CST` or `CDT`, and keep the narrow-space replacement. Verify `board-policy.spec.ts` with `now` injected: `2026-07-15T20:30:00Z` produced at `2026-07-17T17:00:00Z` is `Jul 15, 2026, 3:30 PM CDT`, `2026-01-15T20:30:00Z` produced at `2026-01-17T17:00:00Z` is `Jan 15, 2026, 2:30 PM CST`, and the July 15 instant produced at `2026-07-14T17:00:00Z` stays `Jul 15, 2026, 3:30 PM CDT`.
- [x] 1.2 Treat today and yesterday as America/Chicago calendar days, with yesterday as the previous calendar date rather than a 24-hour step. Verify `board-policy.spec.ts` with `now` injected: July 15 produced at `2026-07-15T21:00:00Z` is `Today, 3:30 PM CDT`; produced at `2026-07-16T17:00:00Z` is `Yesterday, 3:30 PM CDT`; produced at `2026-01-16T12:00:00Z`, `2026-01-16T05:59:00Z` is `Yesterday, 11:59 PM CST` and `2026-01-16T06:01:00Z` is `Today, 12:01 AM CST`; produced at `2026-07-16T12:00:00Z`, `2026-07-16T04:59:00Z` is `Yesterday, 11:59 PM CDT` and `2026-07-16T05:01:00Z` is `Today, 12:01 AM CDT`; `2026-03-08T13:30:00Z` produced at `2026-03-09T05:30:00Z` is `Yesterday, 8:30 AM CDT`.

## 2. Shared label on the board and in the paste

- [x] 2.1 Keep `displayComment` on the same formatter and the real clock. In the paste tests that already expect `3:30 PM CDT` and `4:00 PM CDT`, freeze the clock off July 15 and July 16 and assert the full labels `Jul 15, 2026, 3:30 PM CDT` and `Jul 15, 2026, 4:00 PM CDT`. Add a frozen clock on July 15 that asserts `Today, 3:30 PM CDT` in the paste. Verify those `board-policy.spec.ts` assertions pass. Leave fixtures that already pass a finished time string unchanged.
- [x] 2.2 Update the reply mapping equality in `src/server/ado/client.spec.ts` from `4:00 PM CDT` to `Jul 15, 2026, 4:00 PM CDT`, with the clock frozen off July 15 and July 16. Verify that assertion passes. Do not change reply or resolve behavior, and do not edit another change directory.
- [x] 2.3 Leave comment cards, the thread modal, and pull-request cards formatting nothing of their own. Verify `comment-card.spec.ts`, `board-page.spec.ts`, and the pull-request card spec still pass, including the expectation that a pull-request card has no time element.

## Workflow follow-up

- Archive this change only after the user asks, once the work has been reviewed and landed.
