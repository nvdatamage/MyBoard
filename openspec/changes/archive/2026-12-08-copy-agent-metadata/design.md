# Design

## Context

See proposal.md. A card is an `article`. Its click and key handlers open the pull request or the comment modal, and they already ignore an anchor. `CommentCard` carries the shown comment, the reply conversation, the file range, and the thread URL. It does not carry the pull request description, the raw repository name, the thread status, or the creator name. `PullRequestCard` carries the full description. Approved cards leave `author` unset so the creator row stays off. Needs my review and Team PRs set `author`. The repository label is omitted when it matches the project. Domain text belongs in `src/modules/board-policy`. The token must not appear in a client string.

## Goals / Non-Goals

**Goals:**

- One pure function builds the paste. The button only writes to the clipboard and reports success or failure.
- The button is excluded from the card's open handler the same way a link is.

**Non-Goals:**

- A button that copies every card on the tab.
- Reviewer votes, file source, or a call to Azure DevOps.
- Editing the `pr-review-comments` skill.

## Decisions

- **Paste in the pure module.** `agentMetadata` takes the card fields and the tab and returns the labeled text. The component does not assemble lines. An alternative was building the string in the click handler. That would leave the contract untested without rendering.

- **Fields the card already almost has.** Comment cards gain `description`, `repositoryName`, `threadStatus`, and `creatorName`. Pull request cards gain `repositoryName` and `creatorName`. Team cards gain `createdByCurrentUser`. `repositoryName` is the repository's real name, not the optional display label. Approved cards set `creatorName` and still leave `author` unset, so the visible row stays gone. An alternative was a second metadata object beside the card. The card is already the client model.

- **Mode from the tab.** Needs my review, Comments, and Replies map to `review-others`, `own-pr`, and `resolve-threads`. Approved maps to `none` plus the approved sentence. Team maps through `createdByCurrentUser`. The page passes the tab id into the card.

- **Click and key isolation.** The open handler returns when the event target is inside the copy button, and the button stops propagation. The button is `type="button"`. An alternative was placing the button outside the article. That avoids the handler change and makes the control sit off the card.

- **Result text.** Success sets the button's accessible name and hover text to "Copied" for about two seconds, then restores "Copy Agent Metadata". Failure shows "Could not copy." in a status that does not include the paste. Tests stub `navigator.clipboard.writeText`. There is no prompt fallback.

- **Icon.** An inline clipboard SVG, `aria-hidden`, about 16px, in a button about 28px at the end of the card's first fact line. No new package.

## Risks / Trade-offs

- [Clipboard permission fails in the browser] → The status says "Could not copy." The card stays as it was.
- [Extra card fields change fixture literals] → Update the board fixtures in the same task. Do not render the new fields except through the paste and the existing rows.
- [Approved creator name leaks into the card] → The row stays gated on `author`. A test copies an approved card and asserts the name is absent from the article and present in the paste.

## Migration Plan

No data migration. Removing the button and the extra fields restores the current cards.

## Open Questions

None.
