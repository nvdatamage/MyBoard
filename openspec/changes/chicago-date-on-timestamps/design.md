# Design

## Context

See proposal.md for why the label is missing a date. `formatCentralTime` in `src/modules/board-policy/board-policy.ts` is the only formatter. It prints `h:mm AM/PM` in `America/Chicago`, replaces a narrow no-break space with a normal space, and appends `CST` or `CDT`. `displayComment` copies that string onto `publishedAt`. Comment cards, the thread modal, copy paste, and a reply just posted all print that field. Pull-request cards do not. Sort order still uses the raw ISO timestamps.

## Goals / Non-Goals

**Goals:**

- One label for every surface that already shows Central Time.
- Calendar-day Today and Yesterday in America/Chicago, including across the March and November offset changes.
- Tests that freeze the clock so July 15 and January 15 do not become Today when the suite runs on those Chicago days.

**Non-Goals:**

- A created time on Approved, Needs my review, or Team pull-request cards.
- A browser clock that flips Today at midnight.
- Tomorrow, weekday names, or "N days ago".
- A fallback for an empty `publishedAt`. An invalid `Date` still throws.
- Reply, resolve, or include-all-comments behavior, and any edit under another change directory.
- A constitution edit.

## Decisions

### Keep the existing formatter

Add an optional `now` argument to `formatCentralTime`, defaulting to the current instant. Keep `en-US`, `America/Chicago`, the clock options, the space replacement, and the `CST`/`CDT` suffix.

For a Chicago day that is not today or yesterday, format the date with `month: "short"`, `day: "numeric"`, and `year: "numeric"`, then the existing clock and zone: `Jul 15, 2026, 3:30 PM CDT`. For today or yesterday, replace only the date: `Today, 3:30 PM CDT` or `Yesterday, 3:30 PM CDT`.

`displayComment` keeps calling `formatCentralTime(comment.publishedAt)` so production uses the real clock. Do not thread `now` through `replyToThread` or the card builders.

Alternatives set aside: a second formatter in the components, a fixed UTC−6 calendar, and relative words beyond Today and Yesterday. A fixed offset disagrees with Chicago for the hour around summer midnight. `2026-07-16T05:30:00Z` is 12:30 AM CDT on July 16 and would be 11:30 PM on July 15 at a year-round UTC−6 offset.

### Compare Chicago calendar days

Read year, month, and day with `America/Chicago`. Yesterday is that calendar date minus one day, not the instant minus 24 hours. A 24-hour step is wrong on the short spring day: 12:30 AM CDT on 2026-03-09 minus 24 hours falls on March 7, so a March 8 comment would miss Yesterday.

Build the previous date from noon UTC on the Chicago date, then subtract one day. Noon UTC is morning in Chicago and stays off the 2:00 AM transition.

### Freeze the clock in tests

Direct `formatCentralTime` tests pass `now`. Tests that reach the formatter through `displayComment` or `replyToThread` set the system clock to the scenario's production instant, then restore it. Assert the full label there. A `toContain` of the clock time alone still passes if a date is prefixed, so it does not prove the date.

Component fixtures that already pass a finished string such as `3:30 PM CDT` stay. They do not call the formatter.

## Risks / Trade-offs

- [Suite runs on the fixture's Chicago day] → Freeze `now` or the system clock. Do not assert a dated July 15 label against the live clock.
- [Narrow no-break space in `en-US` times] → Keep the existing replacement so the string stays `3:30 PM CDT`.
- [Longer label on the author row] → `.od-nowrap` already keeps it on one line, which is the prototype's length. No CSS change. Crowding stays a layout limit of that row.
- [Reply label changes] → The reply uses `displayComment`. Update the one `4:00 PM CDT` equality. Do not otherwise change that test or the reply behavior.
- [Empty `publishedAt`] → Left as the current throw.

## Migration Plan

Labels are computed when the board loads, refreshes, or a reply returns. Nothing stored needs a rewrite. The next load shows the new label. Rollback is reverting the formatter and the expectations that lock its strings.
