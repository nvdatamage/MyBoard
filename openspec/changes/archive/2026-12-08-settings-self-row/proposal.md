# Proposal

## Why

The settings modal opens with "Your pull requests are always included." above "Manage your team", and the search field is labeled "Search people". The signed-in person is missing from "Your team", so the list looks like it does not include them.

## What Changes

- Make "Manage your team" the first line of the settings panel and render it bold. The heading text stays "Manage your team".
- Remove the sentence "Your pull requests are always included."
- Show the person who owns the token as the last row of "Your team". That row is not stored. Its button is greyed out, disabled, and reads "Me". Inside that row, thin grey text reads "You are always included on your own team."
- Remove the visible "Search people" label. Put a search icon inside the search field. The field keeps the accessible name "Search people".

This supersedes the always-included sentence in unarchived `settings-gear`. `openspec/specs` is empty, so this does not edit a main spec.

## Capabilities

### New Capabilities

- `settings-dialog`: The heading, the search field, and the signed-in person's row in the settings modal.

### Modified Capabilities

- None.

## Impact

- `src/features/board/settings-panel.tsx` drops the sentence, bolds the heading, hides the current user from search results, and renders the Me row last.
- `src/styles/app.css` styles the bold heading, the icon inside the field, the grey note, and the disabled Me button.
- `src/server/roster/roster-actions.ts` returns the token owner with the saved list and does not insert that person into `data/team.sqlite`.
- `src/features/board/settings-panel.spec.ts` currently expects the deleted sentence and the visible "Search people" label.
- No new package. Saved teammates still add and remove as they do now. The gear, the modal placement, and the horizontal rule after the search section stay.
