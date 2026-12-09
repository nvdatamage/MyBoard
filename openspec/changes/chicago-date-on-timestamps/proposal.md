# Proposal

## Why

Comment labels show only a clock time, so comments from different days look alike and progress is hard to follow. The board already requires a date and time in America/Chicago, and the prototype already showed a calendar date with that clock time.

## What Changes

- **BREAKING:** A comment's Central Time label keeps the existing clock time and `CST` or `CDT`, and leads with a calendar date: month abbreviation, day, and year, as in `Jul 15, 2026, 3:30 PM CDT`.
- The label says `Today` or `Yesterday` instead of that date only when the instant's America/Chicago calendar day is the current Chicago day or the previous Chicago calendar day at the moment the label is produced. A future day stays a real date. `Tomorrow`, weekday names, and counts of days ago are not used.
- The copy paste uses that same label. Comment cards, the thread modal, and a reply just shown use it because they already print the shared label.
- Pull-request cards on Approved PRs, Needs my review, and Team PRs stay without a created time.
- The word updates when the board builds the label (load, refresh, or a reply). It does not tick over in the browser at midnight.
- "Today" follows America/Chicago, which is CST or CDT. It does not use a fixed UTC−6 offset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-shell`: The Central time requirement gains the calendar date, and Today or Yesterday only for the matching Chicago day.
- `agent-metadata`: Full comment text pastes that same label.

`unanswered-comments`, `comment-replies`, and `comment-dialog` keep saying Central Time and consume this label. They do not gain their own format.

## Impact

- `formatCentralTime` in `src/modules/board-policy/board-policy.ts`, which is the only place that builds the label. `displayComment` already copies it onto `publishedAt`.
- Exact expectations in `board-policy.spec.ts` and the reply `publishedAt` equality in `src/server/ado/client.spec.ts`. Component fixtures that pass a finished time string stay as they are.
- No constitution edit. America/Chicago already lives in the pure board module.
- No change to reply, resolve, or include-all-comments behavior, and no edits under the other active change.
