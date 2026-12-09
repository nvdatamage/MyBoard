# Proposal

## Why

Each card knows the pull request, but the only way to hand that item to an agent is to retype it. A review, a reply, or a resolve pass needs the title, description, number, author, work items, and the comment thread in one paste.

## What Changes

- Add a small clipboard button on every card. Hovering it says "Copy Agent Metadata". Activating it copies that item's metadata as plain text and does not open the card.
- The paste names the `pr-review-comments` mode that matches the tab: `review-others` on Needs my review, `own-pr` on Comments on my PRs, `resolve-threads` on Replies to my comments. Team PRs uses `review-others` or `own-pr` from who created the pull request. Approved PRs use no review mode.
- The paste includes the fields an agent needs to find the item and act: org, project, repository, pull request number, title, draft, URL, author when the card has one, work items, and the full description. Comment cards also include the thread, its status, the file range, and the full comment text. Replies include the conversation the modal already shows.

## Capabilities

### New Capabilities

- `agent-metadata`: The clipboard control and the plain-text handoff for one card.

### Modified Capabilities

- `unanswered-comments`: Activating the card opens the comment modal, except the copy control.
- `comment-replies`: Activating the card opens the conversation modal, except the copy control.
- `approved-pull-requests`: Activating the card opens the pull request, except the copy control.
- `pending-reviews`: Activating the card opens the pull request, except the copy control.
- `team-pull-requests`: Activating the card opens the pull request, except the copy control.

## Impact

- `src/features/board/comment-card.tsx` and `pull-request-card.tsx` gain the button and ignore it in the card's open handler.
- `src/modules/board-policy/board-policy.ts` builds the paste from the card. Comment cards gain the pull request description, the repository name, and the thread status so the paste can name them. Approved cards keep the creator off the visible row and still carry the creator name for the paste. Team cards record whether the current user created the pull request.
- `src/styles/app.css` sizes the button. No new package. The token stays off the paste and off the page.
