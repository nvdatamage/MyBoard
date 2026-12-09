# Tasks

## 1. Creator on the model

- [x] 1.1 Map `createdBy` display name and image onto the pull request in `src/server/ado/mapper.ts`, using `imageUrl` and otherwise `_links.avatar.href`. Verify `mapper.spec.ts` shows the name and image on the model, the avatar-href fallback, and an empty name when `displayName` is missing.
- [x] 1.2 Add optional `author` on the pull-request card and set it only from `pendingReviews`, using `initials()`. Verify `board-policy.spec.ts` shows the creator name, initials, and raw image on a Needs my review card, no author on an Approved PRs card, and "?" when the creator name is empty.

## 2. Card

- [x] 2.1 Proxy the pending author image through `avatarSrc` in `proxyTabs`. Verify `load-board.spec.ts` shows a pending author image that starts with `/api/avatar?url=`, and an approved card with no author.
- [x] 2.2 Show the author row when the card has an author, and remove "Open this pull request in Azure DevOps" from `pull-request-card.tsx`. Keep the article activation and the guard that ignores a click on an inner link. Verify `pull-request-card.spec.ts` shows the name and icon only when an author is present, finds no pull-request text link, opens the pull request from the article and from Enter, does not open it from a description link, and that `comment-card.spec.ts` still shows "Open this comment in Azure DevOps".
