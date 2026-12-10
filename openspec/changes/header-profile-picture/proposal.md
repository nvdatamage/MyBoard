# Proposal

## Why

The header wordmark has no owner mark even though Settings already shows the token owner's square photo. The board should show that same picture immediately left of "MyBoard" so the page is clearly the signed-in person's board.

## What Changes

- When the token owner's identity is known, a 48px square profile icon sits immediately left of the "MyBoard" heading.
- The icon is the same square treatment used elsewhere (`AuthorAvatar`): proxied photo when it loads, initials if the image fails, `?` if the name is empty.
- The icon is omitted until identity is known, and omitted when there is no token owner (same as Settings Me being null).
- The icon is decorative, not a control. The Settings gear stays the way to open Settings. The display name is not added beside the wordmark.
- Identity for the header comes from the existing `connectionData` load used for pull requests (`displayName` plus identity-image URL, then `/api/avatar`). Do not call `listTeam` for chrome, do not use a roster teammate, and do not add a new `/api/me`.

Out of scope: wounded pipelines, Manage my projects, roster storage, favicon, Ready to merge creator avatars, click-to-Settings, a smaller header avatar, showing the display name in the header.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-shell`: When the token owner is known, a 48px square profile icon sits immediately left of the "MyBoard" heading; omit it when identity is unknown.

`brand` already names the square avatar fallback as primary purple. This change reuses that treatment and does not add a brand requirement.

## Impact

- `src/features/board/board-page.tsx` wraps photo + wordmark in a left cluster; `AuthorAvatar` sits left of `h1.brand`; `.od-fill` moves onto that cluster so the gear stays right.
- `src/features/board/load-board.ts` and the ADO read path carry `displayName` and a proxied `imageUrl` on `PullRequestPhasePayload` from the `connectionData` call that already supplies `userId`.
- `src/styles/app.css` if the left cluster needs a row class; reuse `.avatar` (48px, square, mauve border).
- Tests: `board-page.spec.ts` (icon left of MyBoard, gear still right, no icon when identity is missing); `load-board.spec.ts` and `client.spec.ts` if the phase-one payload grows identity fields.
- No new package. Keep `/api/avatar`. Do not patch the keep-debt typecheck pair. Do not edit another change directory.
