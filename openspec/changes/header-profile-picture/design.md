# Design

## Context

See proposal.md for why. `BoardPage` renders `h1.brand.od-fill` "MyBoard" then the Settings gear. `.od-fill` on the heading pushes the gear right. There is no photo in that row.

`readPullRequests` already calls `connectionData` and keeps `userId` on `BoardRead` / `PullRequestPhasePayload`. It drops display name and image. Settings Me uses a second `connectionData` via `listTeam` → `readAuthenticatedIdentity` → `identityDisplayName` + `identityImageUrl(id, org)` → `avatarSrc` → `/api/avatar`. `AuthorAvatar` plus `.avatar` is the 48px square, no radius, mauve border, initials/`?` fallback.

Constitution: one current user, the token owner. The browser never sees the PAT. Keep `/api/avatar`.

## Goals / Non-Goals

**Goals:**

- Reuse `AuthorAvatar` immediately left of the wordmark.
- Carry Me's display name and proxied identity-image URL on the existing PR-phase payload so the header does not wait on Settings.
- Keep the gear on the right.

**Non-Goals:**

- A new avatar component, rounded photos, or a different header size.
- Calling `listTeam` or adding `/api/me` for chrome.
- Using `connectionData.imageUrl` / Graph avatar href for Me (Settings Me is identityImage).
- Click-to-Settings, display name in the header, favicon, Ready to merge authors.
- Patching the keep-debt typecheck pair.

## Decisions

### Extend the existing connectionData read, not listTeam

On the `connectionData` parse already inside `readPullRequests`, keep `identityDisplayName(authenticatedUser)` and `avatarSrc(identityImageUrl(userId, organization))` on `BoardRead`, then on `PullRequestPhasePayload`. `BoardPage` already `setCurrentUserId` after `loadPullRequests`; also keep `me` (name + image) there. Until that succeeds, omit the header icon.

`listTeam` also reads sqlite and repeats `connectionData`. Header chrome must not depend on opening Settings or on the roster file.

Set aside: mount-time `listTeam`, Graph/`imageUrl` for Me, a new `/api/me`.

### Left cluster, reuse AuthorAvatar

Wrap photo + `h1.brand` in a left cluster. Move `.od-fill` onto that cluster so the gear stays right. Render `AuthorAvatar` with the token owner's name, `initials()`, and proxied image. Same `.avatar` CSS (48px, square). Decorative: `aria-hidden="true"`, not a button. Missing image → initials; empty name → `"?"`. Missing identity → no icon.

Set aside: a smaller header size, a white plate behind the purple fallback, making the icon a Settings control.

### Purple-on-purple is accepted

Avatar fallback fill is `#563373`, the same as the header. The 1px mauve border still draws the square. Do not invent a contrasting plate.

## Risks / Trade-offs

- [Header has no photo until phase one identity is known] → Same as today's "Refreshing" first paint; tab refresh already re-runs `loadPullRequests`.
- [Proxy 401/404 on `/api/avatar`] → Keep `AuthorAvatar` `onError` initials fallback. Do not put raw ADO URLs in `img src`.
- [Ready to merge cards stay authorless] → Do not add creator avatars on that tab as part of this change.
- [Keep-debt typecheck pair] → Leave it. Do not patch `board-page.spec.ts` `close` or `client.ts` `organization`.

## Migration Plan

Nothing stored. Next load shows the icon when identity is known. Rollback is reverting the payload fields, the header cluster, and the tests that lock them.
