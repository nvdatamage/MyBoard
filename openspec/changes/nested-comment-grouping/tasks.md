# Tasks

## 1. Comment-tab author checkbox

- [x] 1.1 Add a shared "Group by author" checkbox on Comments on my PRs and Replies to my reviews, in `tab-filters` before Group by pull request. Default off. Do not store it. Bind both comment panels to one signal. Leave Approved and Open author checkboxes unchanged. Verify `src/features/board/board-page.spec.ts`: both comment-tab boxes start unchecked, Open PRs does not use that comment-tab box, checking author on Comments groups Replies, refresh keeps it, and an empty comment tab shows both checkboxes, "Nothing matches.", and no section.

## 2. Author and nested layouts

- [x] 2.1 Author-only: walk the current list into `.pr-section` blocks keyed by `comment.authorId`, headed by `comment.authorName` or `?`. Nested: reuse `groupCommentsByPullRequest` inside each author. Outer heading `h2`, inner `h3`, same heading class. Pull-request-only layout stays as it is. Verify `src/features/board/board-page.spec.ts`: two authors, blank name `?`, same name different ids, order follows the current list, two repositories stay two inner sections, the same pull request under two authors is two inner sections, and two threads by one person on one PR share one inner heading. Do not edit `dialog.close()`. Do not change `displayedWorkItems` or `.copy-meta`.
