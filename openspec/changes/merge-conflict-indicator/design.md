# Design

## Context

See proposal.md. Cristo graded this **ordinary**. Live tabs with PR articles are Open PRs and Approved PRs (`PullRequestCard`). Comment tabs use `CommentCard`. Azure DevOps list already returns `GitPullRequest.mergeStatus` (`notSet`, `queued`, `conflicts` / `2`, `succeeded`, `rejectedByPolicy`, `failure`); the schema is `.passthrough()` and the mapper ignores it.

Nightshift defaults from Cristo: empty-left footer on Approved PRs (do not add creator chrome); literal `*Has merge conflicts` (asterisk character, not italic); omit from agent paste; footer row is the author row, `margin-top: auto` so it sits at the visual bottom of the card; brand red `#c62828` (not the fetch-notice yellow).

## Goals / Non-Goals

**Goals:**

- Map only `conflicts` / `2` to `hasMergeConflicts` on `PullRequest` and `PullRequestCard` via `pullRequestCard()` so both PR tabs share it.
- Render a non-button footer on `.who`: author left when present, mark `margin-left: auto`.
- No extra ADO call (`/pullRequests/{id}/conflicts` unused).

**Non-Goals:**

- Comment cards, tab filters, extra GET per PR, Needs my review, creator row on Approved PRs, paste line for conflicts, treating `failure` / `rejectedByPolicy` as the same mark.

## Decisions

1. **Parse `mergeStatus` like PR `status`:** accept string and number. Only `conflicts` and `2` are true. Omitted, `notSet`, `queued`, `succeeded`, `rejectedByPolicy`, `failure` are false (no mark).
2. **One boolean on the card model**, set in `pullRequestCard()`, not a second fetch.
3. **Layout:** extend `.who` to a full-width row (flex or three-slot grid). Open PRs: avatar, name, mark. Approved PRs: empty left, mark right; do not pass `author`. `margin-top: auto` on `.who` so the row is the visual bottom of a tall article. The mark is `span`/`p`, not a link; article click-through unchanged except copy, description links, and the conflict mark.
4. **A11y:** visible text is enough; no extra button. Color `#c62828` on both the `!` and the words.
5. **Draft + conflicts** both show (top yellow Draft, bottom red mark).

Alternatives set aside: `/conflicts` API; Graph; hiding Approved PRs; showing author on Approved PRs just to neighbor the mark.

## Risks / Trade-offs

- [Main specs still say Team PRs / five tabs] → Deltas use live Open PRs / Approved PRs scenarios on the shared article.
- [Queued then conflicts] → Next refresh; no live ADO socket.
- [Narrow wrap] → Keep the mark in the right column so it does not sit under the avatar.
- [Fetch notice already uses `!`] → Different color and location.

## Migration Plan

No stored data. Next load of PR lists shows the mark when `mergeStatus` is conflicts.

## Open Questions

None.
