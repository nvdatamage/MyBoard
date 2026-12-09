# Design

## Context

See proposal.md. `CommentDialog` is read-only: header Close, conversation, code, ADO link. Comments on my PRs cards use `unansweredComments`, which drops a thread when the current user wrote the latest human comment and stores `conversation` as that one comment. Replies to my reviews already stores the slice from the user's first comment. One `GET` helper in `src/server/ado/client.ts` never POSTs or PATCHes. Constitution sections 1, 5, and 6 and GETTING_STARTED still say the server is read-only toward Azure DevOps. Nested grouping checkboxes stay; this checkbox is first beside them. Cristo graded this **hard**.

Inspiration used as behavior, not chrome: Azure DevOps keeps Reply and Resolve as two controls on the thread (no combined Reply & resolve here). Facebook-style threads put the composer under the comments. This board stays purple `#563373` on white, mauve Close-style borders, 24px modal inset. No Facebook blue.

## Goals / Non-Goals

**Goals:**

- Amend constitution 1, 5, and 6 so the server may POST one text comment on an existing PR thread and PATCH that thread to `fixed`, still never exposing the token.
- Document **Pull Request Threads (Read & Write)** in GETTING_STARTED without retitling Node 26. Code (Read) and Work Items (Read) stay. Do not document git push.
- Two board-policy lists for Comments on my PRs, both built from already-loaded PRs. The page picks which list the checkbox points at. Full human thread in that tab's modal; card face and Copy Agent Metadata stay the shown comment.
- One dialog for both tabs: Resolve in the header, composer under the comments, Enter is a newline, Reply posts, Resolve does not post.

**Non-Goals:**

- Client-side re-derivation of inclusion rules.
- Refetch after Reply or Resolve.
- Won't fix, Closed, By design, Pending, un-resolve, Reply & resolve, votes, new threads, edit/delete comments.
- Stored checkbox, extra thread statuses, Node toolchain, changing own-PR paste to the full thread.
- New modal component or Facebook/ADO visual clone.

## Decisions

1. **Constitution wording.** Drop “read-only” from the product sentence. Keep one page, token in the process, browser never sees it. The server reads Azure DevOps, may write the roster file, and may post one text reply on an existing pull-request thread or mark that thread Resolved. Section 5: the server is not read-only toward Azure DevOps for those two writes. Section 6: replace “Do not vote, comment, resolve, or edit work items” with a ban on votes, creating threads, editing or deleting comments, any status other than `fixed`, work-item edits, and git push. Pin the new product sentence in `constitution.spec.ts`. Align README and GETTING_STARTED “read-only” lines so they do not contradict the constitution. GETTING_STARTED 403 copy currently names Code (Read) and Work Items (Read); keep that for read failures. Write 403 uses the threads-scope sentence in the spec.

2. **Two lists in board-policy, not a client filter.** Keep `unansweredComments` as the default (latest human is someone else). Add `activeCommentsOnMyPrs`: same own-open-PR Active/Pending threads that already have a human comment by someone else, including when the current user replied last. Card face is `latestHuman`. Sort each list by that face's `publishedAt` descending. `loadThreads` / `ThreadPhasePayload` returns both. The Comments on my PRs page shows `unanswered` or `activeCommentsOnMyPrs` from a signal. That is list selection, not re-filtering. No extra ADO call when the checkbox flips.

3. **Full thread on Comments on my PRs.** Both of those lists pass every human comment as `conversation`. `card.comment` remains the face. `agentMetadata` for that tab still pastes `[card.comment]`. Replies paste still uses `card.conversation` (after a reply, the new comment is already in that array).

4. **Writes stay on the server.** New `createServerFn` POST handlers in `board-functions.ts` call new `AdoReader` methods. The existing GET `request` helper stays GET-only. A separate write helper sends JSON, Authorization, and `Content-Type: application/json`, still logging status and project only.

   - Reply: `POST …/{project}/_apis/git/repositories/{repositoryId}/pullRequests/{pullRequestId}/threads/{threadId}/comments?api-version=7.1` with `{ "content": trimmed, "commentType": 1 }` (`text`). Reject empty trimmed content and content over 20,000 characters before fetch. Map the JSON with the existing comment mapper. Return `Result<DisplayComment>` (avatar proxied like load-board). Never return the token.
   - Resolve: `PATCH` the thread URL with `{ "status": "fixed" }` and no other fields. Return `Result<true>` (or an empty ok). Do not POST a comment.

   403 → board-policy message: the token needs Pull Request Threads (Read & Write) on that organization. 401 stays the existing rejected-token path. Integer ids only in the URL.

5. **In-memory apply after success.** Board-page already holds the tab arrays. After Reply, append the returned comment to the open card's `conversation`, update `card.comment` when that tab's face rule says so (Comments on my PRs: latest human; Replies: still `latestOther`), then rebuild the two Comments lists and the replies list with small board-policy helpers (`applyReply`, `dropResolved`). Checkbox off + Comments on my PRs reply → card leaves unanswered (user is now last) while the modal stays open on that card. Checkbox on → card stays with the new face. Resolve → close modal, drop the key from every comment list. Failure leaves modal and cards; page `errors` gets the message.

6. **Composer chrome.** Header row: title, Resolve, Close. Resolve uses the existing `.close` class (purple text, mauve border, 4px bottom). Composer sits in `.modal-body` immediately after `Conversation`, still inside the 24px inset and the modal's own scroll. Replies tab (`codeFirst`): code, comments, composer. Comments on my PRs: comments, composer, code. Then the ADO link. Textarea plus a Reply button with the same `.close` class — two explicit controls, no Facebook primary blue, no combined control. `Enter` stays a newline (`<textarea>` default). Reply is `type="button"`. Disable Reply and Resolve while a write is in flight. Empty Reply does not call the server.

7. **Checkbox.** Signal, default false. First label in the Comments on my PRs `tab-filters` cluster, same `group-by-pr` markup as “Group by author”. Label exactly `Include all active comments`. `reload` of the tab must not reset it. A full page load starts unchecked. `visibleCount("comments")` and empty state use the list currently shown.

8. **Tests own the writes.** `client.spec.ts` stubs fetch: POST body, PATCH body, empty skipped, over-length skipped, 403 message, no token in the result. `board-policy.spec.ts` covers the extra list, user-only threads excluded, face, full conversation, apply-reply / drop-resolved, replies paste including the new comment, own-PR paste still one comment. `board-page.spec.ts` covers checkbox placement, default off, other tabs omit it, count, Reply/Resolve success and failure. Keep the known typecheck pair (`board-page.spec.ts` `close`, `client.ts` `organization`) unpatched.

Alternatives set aside: threads-only vs Code write documented as git push (user PAT already writes; document the narrower threads scope); client merge of unanswered+extras; storing the checkbox; Reply & resolve; cloning ADO's status menu.

## Risks / Trade-offs

- [Constitution currently forbids the feature] → Amend 1, 5, and 6 and the pinned sentence in the same change as the writes.
- [A PAT with only Code (Read) 403s on POST/PATCH] → Document Pull Request Threads (Read & Write); 403 names that scope; this user's Code (Read & Write) is enough to ship.
- [Code (Read & Write) can also push] → Do not add a push workflow or extra git scopes in GETTING_STARTED.
- [Local list drift vs Azure DevOps until refresh] → Accept; spec forbids refetch. Refresh still reloads the active tab from ADO.
- [Composer on a tall thread sits below the fold] → Spec requires it inside the existing scroll cap, not a sticky footer (sticky would fight the 24px inset).
- [Nested grouping unarchived] → Add the checkbox first in the existing filter row; do not rewrite grouping.

## Migration Plan

No stored data. Operators who mint a new PAT add Pull Request Threads (Read & Write). Existing Code (Read & Write) tokens keep working. Rollback is revert of constitution, GETTING_STARTED, client writes, dialog, and policy lists.

## Open Questions

None. Resolve on both tabs, replied-last checkbox, latest-human face, full-thread modal, and two controls are locked.
