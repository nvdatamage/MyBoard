# Design

## Context

See proposal.md for why. The board already filters in `board-policy` and renders tabs, the group-by-pull-request checkbox, and a single `error()` banner in `board-page`. `phaseError` joins roster and project failures into one string. "Approved PRs" keeps only the current user's created pull requests. "Team PRs" keeps the current user and saved teammates. "Needs my review" is a separate list with a stricter reviewer rule.

## Goals / Non-Goals

**Goals:**

- Four visible tabs, with the new checkboxes as view state on the page.
- Author grouping and "Only mine" applied to lists the page already holds.
- "Include all PRs I am tagged in" changes what "Open PRs" fetches, because those pull requests are not in the team query.
- Fetch failures become a list beside the Settings gear.

**Non-Goals:**

- Persisting the new checkboxes.
- Changing the Settings dialog's own alerts.
- Changing who counts as a saved teammate.

## Decisions

1. Keep the tab id `team` and change its label to "Open PRs". Remove the `review` id. The visible order is approved, team, comments, replies. The first tab is selected on open.
2. "Only mine" and "Group by author" are per-tab signals, default false, not stored. They do not start a reload. "Only mine" filters the loaded approved or open list to `creatorId === current user`. "Group by author" walks that filtered list in its current order and sections it by creator id. The heading is the creator's display name, or "?".
3. "Include all PRs I am tagged in" is an "Open PRs" signal, default false. Checking it, or checking "Only mine" while it is on, updates the signals first. "Only mine" forces the tag signal false. Turning the tag signal on while "Only mine" is on does not change either signal. When the tag signal actually changes, "Open PRs" refreshes with the new scope. A direct reviewer entry for the current user that has not declined is the tag. Group membership is not.
4. Approved refresh reads the current user and saved teammates, matching the default (unchecked) list. The page then applies "Only mine" locally. Open refresh reads that same creator set, and also reviewer pull requests only while the tag signal is on.
5. Replace the joined `error()` string with the list of messages already produced today: `Could not read project ${project}.`, the roster failure, and a failed read's message. Each entry is one line. The banner above the tabs goes away. The exclamation is a button labeled "Fetch problems", dark yellow, immediately before the Settings gear. It toggles the list and does not open Settings. No messages means no button.
6. "Replies to my reviews" is a label change. The reply inclusion rule stays. Paste mode `review-others` stays for someone else's pull request. The review tab's paste path goes away with the tab.

Alternatives considered: renaming the `team` id to `open` touches every scope and fixture for a label change. Always fetching reviewer pull requests would ignore the scoped-read scenario for the unchecked tag box. Sharing "Only mine" across Approved and Open would make one tab's control change the other tab, which the specs keep separate.

## Risks / Trade-offs

- [Approved's default set grows from "mine" to "mine and teammates"] → The unchecked "Only mine" box is that wider set, which is the requested off state. The old set is one check away.
- [Turning the tag box on waits for a refresh] → The control updates immediately and that tab shows its loading mark. Cards already loaded stay until the new list arrives.
- [A forced-off tag box can leave reviewer-only cards in memory] → The visible list uses the team filter at once. The next refresh uses the narrow scope.

## Migration Plan

No stored data moves. Deploy is the next board load. Rollback is the previous page.

## Open Questions

None.
