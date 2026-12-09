# Design

## Context

See proposal.md. `PullRequest` keeps `creatorId` only. `mapPullRequest` reads `createdBy.id` and drops `displayName`, `imageUrl`, and `_links.avatar.href`, which the identity schema already allows. Approved PRs and Needs my review share `PullRequestCard` and `pull-request-card.tsx`. That component is an article with an inner link, "Open this pull request in Azure DevOps". Comment authors use `AuthorAvatar`, `initials()`, and `avatarSrc()` through `proxyTabs`. `proxyTabs` does not rewrite pull-request cards.

## Goals / Non-Goals

**Goals:**

- Needs my review shows the creator with the same avatar treatment as a comment author.
- Both pull-request tabs open from the card and do not print a pull-request text link.
- The creator image is proxied. The browser does not request the Azure DevOps image URL.

**Non-Goals:**

- An author row on Approved PRs, or a timestamp on the creator row.
- Any change to comment cards, the comment modal, inclusion, or the two-phase refresh.
- A new Azure DevOps request or a color change.

## Decisions

- **Copy the creator off the payload already fetched.** Add `creatorName` and `creatorImageUrl` on `PullRequest`. Map `createdBy.displayName`, and `createdBy.imageUrl` or else `createdBy._links.avatar.href`, the same fallback comments use. An empty name stays `""`. No second identity call.
- **Author only on the pending card.** Add optional `author` on `PullRequestCard` with `name`, `initials`, and `imageUrl`. `pendingReviews` sets it with `initials()`. `approvedPullRequests` omits it. `initials("")` is already `"?"`.
- **Proxy with the comment path.** `proxyTabs` runs the pending author `imageUrl` through `avatarSrc`. Approved cards have no image to proxy. The raw URL can remain on the pull request model that phase two already sends back, which is how comment image URLs already travel on threads.
- **Reuse the comment row.** When `author` is present, the card renders the existing `.who` block and `AuthorAvatar`, with the name and no time. Remove the "Open this pull request in Azure DevOps" anchor from both tabs. Keep the article click and Enter/Space handler, and keep the guard that ignores the activation when the target is a link, so a description link does not also open the pull request.

## Risks / Trade-offs

- [Some creators have no image] → The card shows initials, and an empty name shows "?".
- [A user who is also the creator of a review they owe sees their own name] → The row is the pull request creator. That is the person the tab was missing.
- [Archiving this beside `personal-ado-board` would keep the old "include the text link" and "show no commenter" sentences] → Those sentences are superseded for these two tabs. Retire them at archive time rather than editing the implemented change to describe work that is not built yet.

## Migration Plan

Mapper, card model, proxy, and the pull-request card component. Rollback drops `author` and restores the anchor.
