# Proposal

## Why

The thread modal is read-only, so answering or resolving still means leaving the board. Comments on my PRs also hides threads the user already answered even while Azure DevOps still treats them as Active or Pending. Those threads need a way back onto the tab without changing the default unanswered list.

## What Changes

- **BREAKING**: The constitution no longer forbids posting one text reply on an existing pull-request thread or marking that thread Resolved (`fixed`). The server still must not vote, edit work items, create threads, edit or delete comments, set any other thread status, or push code. The browser still never sees the token.
- **BREAKING** for new PATs: GETTING_STARTED adds **Pull Request Threads (Read & Write)** as the write scope for reply and Resolve. Code (Read) and Work Items (Read) stay. This user's token already has Code (Read & Write); that is enough to ship. Do not document a git-push workflow.
- One `CommentDialog` for both comment tabs: Reply composer under the comments, Resolve in the header, Close kept. Enter inserts a newline. Reply sends. Resolve PATCHes `fixed` and does not post a comment.
- Comments on my PRs modal shows the full human thread. Copy Agent Metadata on that tab still pastes the single card comment.
- Checkbox on Comments on my PRs only, first in the filter row, label exactly `Include all active comments`, off by default, in memory, kept across refresh, cleared on reload. It adds threads excluded only because the user replied last (still own open PRs, Active or Pending, still a human comment by someone else). Card face is the latest human comment. Corner count and empty state follow the visible list.
- No prototype. Controls follow this board (purple `#563373` on white, mauve border like Close), not Facebook chrome. ADO-like Reply vs Resolve as two controls; Facebook-like composer at the bottom of the conversation.

## Capabilities

### New Capabilities

- `pr-thread-writes`: server-only POST of one text comment on an existing thread and PATCH of that thread to `fixed`; token never in the client; empty replies rejected; 403 names the threads write scope.

### Modified Capabilities

- `unanswered-comments`: full-thread modal, Reply and Resolve, checkbox and the wider list, card face for included threads, visible-list count.
- `comment-replies`: Reply and Resolve in the same modal; card stays after a reply; card leaves after `fixed`.
- `comment-dialog`: composer and header Resolve scroll inside the existing modal cap.
- `board-shell`: Comments on my PRs corner uses the visible list when the checkbox is on.
- `agent-metadata`: a successful reply on Replies to my reviews is in that tab's paste slice.

## Impact

- `constitution.md` sections 1, 5, and 6; `constitution.spec.ts`; GETTING_STARTED PAT scopes (do not retitle Node 26).
- `src/modules/board-policy`, `src/server/ado/client.ts`, board server functions, `comment-dialog.tsx`, `board-page` filter row.
- Nested grouping and group-by-PR layouts stay; this checkbox sits first beside them.
- Out of scope: Won't fix / Closed / By design / Pending / un-resolve, Reply & resolve, votes, new threads, stored checkbox, Node toolchain, changing own-pr paste to the full thread.
