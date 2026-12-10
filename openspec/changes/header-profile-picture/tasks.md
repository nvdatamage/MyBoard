# Tasks

## 1. Identity on the pull-request load

- [ ] 1.1 On the existing `connectionData` parse inside `readPullRequests`, keep the token owner's `displayName` (`identityDisplayName`) and proxied `imageUrl` (`avatarSrc(identityImageUrl(userId, organization))`) on `BoardRead`. Do not add a second identity round trip. Verify `client.spec.ts` covers a successful PR load returning those fields from `authenticatedUser` and that a missing display name is an empty string.
- [ ] 1.2 Thread those fields through `loadPullRequests` onto `PullRequestPhasePayload`. Verify `load-board.spec.ts` asserts the phase-one payload includes `displayName` and a `/api/avatar` URL for the token owner.

## 2. Header cluster

- [ ] 2.1 Wrap `AuthorAvatar` and `h1.brand` in a left cluster on `BoardPage`. Move `.od-fill` onto that cluster so the Settings gear stays right. Reuse `.avatar` (48px square). The icon is decorative, not a button, and the heading text stays "MyBoard" with no display name. Verify `board-page.spec.ts`: after a successful load the header `.avatar` sits before "MyBoard", the gear is still present, and the avatar is not a button.
- [ ] 2.2 Omit the header icon when identity is unknown (failed load without a user, or no token owner). Verify `board-page.spec.ts` has no header `.avatar` in that case and still shows "MyBoard" and the Settings gear.
- [ ] 2.3 Missing image uses `AuthorAvatar` initials fallback; empty display name shows "?". Verify `board-page.spec.ts` (or the existing `AuthorAvatar` / pull-request-card initials cases if they already lock this component) covers initials and "?".

## 3. Checks

- [ ] 3.1 Run `pnpm lint`, `pnpm typecheck`, and `pnpm test`. Lint and test exit 0. Typecheck may exit 2 only on the known keep-debt pair (`close` on HTMLElement in `board-page.spec.ts`, `organization` `string | undefined` in `client.ts`). Do not patch those two. Do not call `listTeam` for the header. Do not add `/api/me`. Do not edit another change directory.

## Workflow follow-up

- Archive this change only after the user asks, once the work has been reviewed and landed.
