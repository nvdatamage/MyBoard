# Design

## Context

See proposal.md. `BoardPage` renders comment cards with `<For each={commentCards(tab.id)}>`. `unansweredComments` and `commentReplies` already sort newest first. A comment card key is `project:repositoryId:pullRequestId:threadId`, and the card already has `repositoryId`. Tab panels stay mounted and use the `hidden` attribute. A single-tab refresh replaces one list and does not remount the page. A browser reload does.

## Goals / Non-Goals

**Goals:**

- One boolean signal drives both comment tabs.
- Grouping walks the list that is already newest first. It does not sort again.

**Non-Goals:**

- Grouping Approved PRs, Needs my review, or Team PRs.
- Saving the checkbox in sqlite, local storage, or the server.
- Changing what a comment card shows.

## Decisions

- **One signal, two checkboxes.** `grouped` starts false. Each comment panel has its own checkbox bound to that signal, so a hidden tab keeps the same choice. Checking either box updates both. An alternative was one checkbox above the tab row. The spec puts the control on the comment tabs only.

- **Group by walking the current list.** Section key is project, `repositoryId`, and pull request id. Walking newest-first, the first card of a pull request opens its section, and later cards of that pull request append. Section order and the order inside a section then match the spec without a second sort. Two repositories that share a pull request number stay apart because `repositoryId` is in the key.

- **Layout.** The checkbox sits above the cards or the empty message, so an empty tab still shows it. A section is a full-width block with a heading `PR {id} {title}` and the existing card grid inside. Mixed view keeps today's `<For>`.

- **Refresh.** The signal lives on the page, so replacing one tab's cards does not clear it. Reloading the document constructs the page again and starts unchecked.

## Risks / Trade-offs

- [A hidden checkbox and a visible one disagree] → Both read and write the same signal. A test checks the box on Comments and asserts the Replies panel is grouped.
- [Walking a list that is not newest-first would order sections wrong] → Do not re-sort inside the grouper, and do not change the two existing sorts.

## Migration Plan

No data migration. Removing the signal and the section markup restores the mixed list.

## Open Questions

None.
