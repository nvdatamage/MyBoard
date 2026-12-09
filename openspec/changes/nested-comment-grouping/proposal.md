# Proposal

## Why

Comments on my PRs and Replies to my reviews can group by pull request, but they cannot group by the person drawn on the card. Approved PRs and Open PRs already have Group by author. When both comment-tab groupings are on, the user needs author sections with pull-request sections nested inside, not two competing flat layouts.

## What Changes

- Those two tabs gain a "Group by author" checkbox. It is off by default. Approved PRs and Open PRs keep their own author checkboxes and do not gain this one.
- Author means the person named on the comment card (`comment.authorId` / `comment.authorName`), not the pull request creator. A blank name shows `?`. Two people with the same display name and different ids stay two sections.
- The choice is one shared in-memory signal for both comment tabs, like Group by pull request. It is not stored. Refresh keeps it. A browser reload clears it.
- Both off: one card grid. Author only: author sections with a card grid inside. Pull request only: today's PR sections. Both on: author outer, pull request inner. Author first in the filter row, then pull request.
- Out of scope: work-item overflow column, `.copy-meta`, Only mine, tagged filter, stored preference, Approved/Open grouping, membership, paste, `dialog.close()`.

## Capabilities

### New Capabilities

- `comment-grouping`: Comment-tab checkboxes, mixed/author/pull-request/nested layouts, shared in-memory choice, empty-tab behavior. Main specs do not have this capability yet.

### Modified Capabilities

- `board-shell`: A comment tab may stack full-width sections, including a section that contains sections. Pull-request tabs and mixed comment tabs stay a card grid. Linked work items are unchanged.

## Impact

- `src/features/board/board-page.tsx` and `board-page.spec.ts` for the checkbox, shared signal, and four layouts.
- Reuse `.pr-section` and `tab-filters`. Outer heading `h2`, inner `h3`, same heading class, no indent.
- `src/styles/app.spec.ts` only if a nested-section assertion is added.
- No `board-policy` membership change, no new package, no Azure DevOps write.
