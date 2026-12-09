# Tasks

## 1. Constitution and PAT docs

- [x] 1.1 Amend `constitution.md` sections 1, 5, and 6 so the product is no longer described as read-only toward Azure DevOps, the server may write the roster file plus one text reply on an existing pull-request thread or mark that thread Resolved (`fixed`), the browser still never sees the token, and votes, new threads, edit/delete comments, other thread statuses, work-item edits, and git push stay forbidden. Verify `src/constitution.spec.ts` pins the new section 1 sentence.

- [x] 1.2 Update GETTING_STARTED PAT scopes to add **Pull Request Threads (Read & Write)** for reply and Resolve, keep Code (Read) and Work Items (Read), drop the line that forbids every Azure DevOps write except the roster, and leave Node 26 headings unchanged. Align the README “read-only” line with the constitution. Verify `constitution.spec.ts` (or the GETTING_STARTED describe) asserts the threads-scope sentence and that the file still names Code (Read) and Work Items (Read).

## 2. Board policy lists and apply helpers

- [x] 2.1 Change `unansweredComments` so `conversation` is every human comment while `card.comment` stays the latest other person. Add `activeCommentsOnMyPrs` for own open PRs, Active or Pending, at least one human comment by someone else, including when the current user replied last, face = latest human, sorted by that face’s `publishedAt` descending. Verify `board-policy.spec.ts`: default unanswered still hides user-last; the wider list shows that thread with the user’s face; user-only threads stay out; Comments on my PRs conversation is the full thread; Copy Agent Metadata on that tab still pastes only the face comment.

- [x] 2.2 Add `applyReply` and `dropResolved` (or equivalent) in board-policy. A successful reply appends the comment, updates the Comments on my PRs face to the latest human, and leaves the Replies face as latest other. Resolve removes the thread key. Verify policy tests: replies paste includes the new comment; own-PR paste still one comment; resolve drops the card from both Comments lists and from replies.

## 3. Server writes

- [x] 3.1 Keep the existing GET `request` helper read-only. Add a write helper that POSTs a comment (`commentType` text, trimmed content, max 20,000 characters) and PATCHes `{ "status": "fixed" }` on the thread URL with api-version 7.1. Empty or over-length bodies must not fetch. Map the posted comment without the token. 403 must use the Pull Request Threads (Read & Write) message. Verify `client.spec.ts` with a fake fetch: POST body, PATCH body and no extra fields, empty skipped, over-length skipped, 403 message, 401 still rejected-token, result has no Authorization header or token string. Do not patch the known `organization` typecheck debt.

- [x] 3.2 Expose reply and resolve as `createServerFn` POST handlers that take project, repository id, integer pull request id, integer thread id, and (for reply) content. Wire `loadThreads` to return both Comments lists. Verify function validators reject a non-integer id and that load-board tests (or client tests through the reader) return both lists from the same in-memory PRs.

## 4. Modal and Comments on my PRs checkbox

- [x] 4.1 In `CommentDialog`, put Resolve in the header with the `.close` class, keep Close, put a textarea and Reply (same class) immediately after the conversation, preserve `codeFirst` order (code → comments → composer vs comments → composer → code), keep the ADO link, make Enter a newline, disable both write controls while in flight. Verify `comment-dialog.spec.ts` still asserts the 24px / 42% modal rule, and `board-page.spec.ts` (or a dialog component test): Enter does not post, empty Reply does not call the server, Reply posts, Resolve PATCHes without posting, composer is inside `.modal-body`.

- [x] 4.2 Add `Include all active comments` as the first Comments on my PRs filter checkbox (`group-by-pr`), default off, in-memory only, kept across tab refresh, cleared on reload. `commentCards` and `visibleCount` for that tab use the wider list only while checked. Other tabs omit the checkbox. After reply/resolve, apply the policy helpers without refetch. Verify `board-page.spec.ts`: checkbox first and unchecked; Replies / Approved / Open omit it; checking adds a user-last card and the corner count; unchecking hides it; refresh keeps the check; reply with checkbox off removes the card and leaves the modal open; reply with checkbox on keeps the new face; resolve closes the modal and drops the card; copy on the card still does not open the modal. Do not patch the known `close` typecheck debt on `HTMLElement`.

## Workflow follow-up

- Archive the change after review. Daytime apply waits for an explicit ask.
