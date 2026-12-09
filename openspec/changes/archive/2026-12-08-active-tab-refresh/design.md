# Design

## Context

See proposal.md. `reload()` in `board-page.tsx` runs on mount and on the header button. It sets every tab to `loading`, calls `loadPullRequests()` with no scope, publishes Approved, Needs my review, and Team PRs, then calls `loadThreads` for every returned pull request and publishes the two comment tabs plus a corrected Needs my review. `readProject` always requests the current user's created pull requests, the current user's reviews, and one creator query per saved teammate. The button text is "Refresh" or "Refreshing". The Settings gear is the next sibling in the header. Dim, the loading arc, the check, and the counter already live on each tab through `tabStatus`.

## Goals / Non-Goals

**Goals:**

- An icon at the trailing end of the tab row reloads one tab and fetches only what that tab shows.
- Mount and a browser reload keep today's five-tab sequence.
- A single-tab refresh does not write the other tabs' lists or statuses.

**Non-Goals:**

- A second in-app control that reloads every tab.
- A change to inclusion rules, the dim mix, the notch's string zero, or the roster schema.
- Refreshing a tab because the user selected it.

## Decisions

- **Placement.** A row wraps the tab list and the icon. The list takes the free width. The icon stays at the trailing end, aligned with the tabs. A row under the tabs was the alternative. It would push the cards down, so the icon sits beside the tabs instead. The header keeps the wordmark and the Settings gear.
- **Icon.** An inline SVG arrow, 24px, on a control with the gear's square metrics: white card, mauve border, purple mark. No visible word, so no slab label. `aria-label` is "Refresh", or "Refreshing" while that click is in progress, with `aria-busy` and `disabled` for the same interval. The accessible name is what `getByRole` already queries.
- **Who is refreshing.** The click captures the selected tab id before the first await. Switching tabs later does not retarget it. Mount uses a full load, not a captured tab. The button stays unavailable until the captured operation finishes.
- **Scopes.** `readPullRequests` takes `full | created | reviewer | team | replies`. Omitted means `full`, so `readBoard` and current tests stay on today's queries.
  - `full`: user creator, user reviewer, teammate creators, and the roster read.
  - `created`: user creator only. No roster read. Comments and Approved use it.
  - `reviewer`: user reviewer only. No roster read. Needs my review uses it.
  - `team`: user creator and teammate creators. Roster read. No reviewer query.
  - `replies`: user reviewer and teammate creators. Roster read. No separate user-creator query. Own pull requests still drop out in the inclusion rule.
- **Threads.** Comments, Needs my review, and Replies call `readThreads` with the scoped pull requests. Approved and Team do not. A full load still calls both phases for the full set.
- **What gets published.** `buildBoard` may return every tab. The page writes one list for a single-tab refresh. Needs my review waits for threads and writes the corrected list once. It does not paint the provisional list on that path. A full load still paints the provisional review list at phase one and replaces it at phase two. Approved on a full load stays the phase-one list.
- **Progress.** A single-tab refresh sets only that tab to `loading`, then `ready`, then `idle` after the existing hold. `finishReady` and `fail` must not call `allIdle()` for that path. The full load still marks all five, turns the three pull-request tabs ready first, then the comment tabs, and clears the checks together.
- **Failure.** Snapshot the lists at the start. On a failed single-tab refresh, restore that snapshot, set only the captured tab back to `idle`, and show the banner. A roster failure on Team still empties Team and shows "Could not read the team roster." The same failure on Replies skips the teammate queries, keeps the other tabs, and shows that banner. Comments, Approved, and Needs my review do not read the roster, so a roster problem cannot empty Team during those refreshes.
- **Server function.** `loadPullRequestsFn` keeps its GET method and gains a Zod scope. The page passes the scope through. No new package and no second API style.
- **Constitution.** The product sentence drops "beside Refresh" and the idea that the one control reloads every tab. Settings stay a header control. The icon reloads the active tab. Opening the page reloads every tab.

## Risks / Trade-offs

- [A partial pull-request set still makes `buildBoard` fill the other tab arrays] → The page ignores those arrays on a single-tab refresh.
- [Replies no longer issues the user's creator query] → Own pull requests are already excluded from that tab. A reply on a pull request the user neither reviews nor shares with a saved teammate was already absent.
- [The gear test expects the gear to be the next sibling of Refresh] → That assertion moves with the control. The gear stays in the header.
- [An older hold timer clears a newer refresh] → Starting a refresh clears the previous hold, which today's `reload` already does. The button being unavailable prevents a second click.

## Migration Plan

Page, stylesheet, reader scope, loader argument, constitution sentence, and the Refresh tests. Rollback puts the word button back in the header and points it at the full reload.
