# Proposal

## Why

Needs my review lists someone else's pull request and does not say who wrote it. The same cards, and Approved PRs, also print a blue "Open this pull request in Azure DevOps" line even though clicking the card already opens that pull request.

## What Changes

- A Needs my review card shows the pull request creator's name and profile icon. The icon is the creator's avatar, or initials when no image is available.
- Approved PRs do not gain that author row. Those cards are the current user's own pull requests.
- Approved PRs and Needs my review no longer show the text "Open this pull request in Azure DevOps". Clicking the card, or pressing Enter or Space on it, still opens the pull request in a new tab. A link inside the description does not.
- Comment cards keep "Open this comment in Azure DevOps". Clicking those cards still opens the comment modal.
- No new Azure DevOps request. The creator is already on the pull request payload.

`openspec list --specs` is empty. `personal-ado-board` is complete and not archived, so these requirements do not edit a main spec. They supersede that change's pull-request card sentences about the text link and about showing no commenter on Needs my review. The creator row is the pull request author, not a commenter.

## Capabilities

### New Capabilities

- `pending-reviews`: Needs my review shows the pull request creator and has no pull-request text link. The same capability name is already used by the unarchived `personal-ado-board` change.
- `approved-pull-requests`: Approved PRs have no pull-request text link and still show no creator. The same capability name is already used by the unarchived `personal-ado-board` change.

### Modified Capabilities

- None.

## Impact

- `src/server/ado/mapper.ts` keeps the creator display name and image that `createdBy` already carries. The identity schema already allows those fields.
- `src/modules/board-policy/board-policy.ts` puts that author on Needs my review cards only.
- `src/features/board/pull-request-card.tsx` renders the author row and drops the text link.
- `src/features/board/load-board.ts` proxies the author image the same way it proxies a commenter's image.
- Comment cards, the comment modal, inclusion rules, and the two-phase refresh stay as they are.
