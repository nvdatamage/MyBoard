# Design

## Context

See proposal.md. `readPullRequests` walks projects and loads pull requests and work items. It does not call the threads endpoint. `readThreads` loads threads for those pull requests, four at a time, and does not walk projects again. Phase one publishes `approved` and a provisional `pending`. Phase two publishes `unanswered`, `replies`, and a corrected `pending`. `approved` stays the phase-one list. `BoardPage` sets every tab to loading on mount and on Refresh, and the button reads "Refreshing" until the checks clear.

The count notch in `tab-count-notch` uses the same top-right corner. This change owns that corner only while progress is showing.

## Goals / Non-Goals

**Goals:**

- Approved PRs and Needs my review can show a check before comment threads are fetched.
- The comment tabs show a check only after their threads are in.
- The button and the marks return to the idle display together.

**Non-Goals:**

- A per-project progress count.
- Repeating the project walk for the thread phase.
- Changing who belongs on each tab. `buildBoard` stays the inclusion rule.

## Decisions

- **Two phases, one project walk.** Split the reader into `readPullRequests` and `readThreads`. `readPullRequests` keeps today's identity call, project list, the two pull-request queries, and the work-item reads. It does not call the threads endpoint. `readThreads` accepts the pull requests already returned and loads threads for each, four at a time, the same cap as `projectConcurrency`. A project that failed in phase one is named again and does not hide the pull requests from projects that succeeded.
- **Tabs from partial data.** Phase one passes pull requests with empty thread lists. That provisional pass publishes `approved` and `pending`. A vote-0 review stays on Needs my review while its threads are empty, because the "already commented" exclusion needs thread text. Phase two passes the same pull requests with threads filled in and publishes `unanswered`, `replies`, and a corrected `pending`. Approved stays the phase-one list. `buildBoard` does not ignore threads: `pendingReviews` drops a vote-0 review when any thread has a human comment by the user.
- **Page state.** Replace the single `loading` flag with a status per tab: `loading`, `ready`, or `idle`. Mount and Refresh set all four to `loading` and set the button to "Refreshing". Phase one sets `approved` and `pending` to `ready` and replaces those two lists. Phase two sets `unanswered` and `replies` to `ready`, replaces those two lists, and replaces `pending` again from the second `buildBoard`. Approved is not replaced in phase two. Previous cards for a tab stay until that tab reaches `ready`. The first load leaves the panel empty and does not use the empty-tab copy.
- **Hold, then clear.** When the fourth tab reaches `ready`, all four checks are on screen. A 700ms hold later sets every status to `idle` and the button back to "Refresh". The component test uses fake timers so the hold is not a sleep.
- **Corner.** The mark is the top-right of the tab: a small navy `#3b5998` block. The spinner is white. The check is `#7dff9a`. Idle removes the block unless `tab-count-notch` has put the count there.
- **Failure.** A thrown auth error still fails the whole load and uses today's missing-token and rejected-token messages, with no checks. Any other project failure stays inside `failedProjects` and the phase still completes.

## Risks / Trade-offs

- [Phase one is still most of the wait, because it is the project walk] → The two pull-request tabs check as soon as that walk ends, and the comment tabs no longer block them.
- [The 700ms hold is arbitrary] → It exists so the last check is visible. The spec requires the checks to be seen before the label returns to "Refresh".

## Migration Plan

Change the reader and the page in place. Rollback restores the single `readBoard` wait.
