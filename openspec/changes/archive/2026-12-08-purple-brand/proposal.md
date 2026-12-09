# Proposal

## Why

The board still uses the Facebook blue from the first prototype. The header, links, focus ring, count notch, and favicon are `#3b5998`, and the page, tabs, and borders are the matching blue-greys. The brand should be purple, with a second color besides the white cards.

## What Changes

- Replace `#3b5998` with `#563373`. That includes the header, every text link, the focus outline, the selected tab's top edge, the card hover border, the avatar fallback, the count notch, and the favicon square.
- Text links include comment cards, the comment modal, and links inside a formatted preview.
- Add `#A491B3` as a secondary color. Use it for the borders, a band under the header, and the unselected tab's top edge. Do not replace the white cards with it.
- The bold fact and work labels (PR, Thread, Project, Repository, and Work) use the darker primary `#563373`. The values beside them stay ink.
- The page background and the unselected tab fill become light mixes of `#A491B3` and white, so `#d8dfea`, `#e7ebf2`, and `#bdc7d8` are gone.
- White cards, the pale yellow draft badge and code highlight, the green ready check, the ink text, and the white wordmark stay.

`openspec list --specs` is empty. `add-favicon`, `personal-ado-board`, and the tab changes are complete and not archived, so this does not edit a main spec. It supersedes the navy `#3b5998` favicon fill and the Facebook blue tokens those changes name.

## Capabilities

### New Capabilities

- `brand`: The board's purple primary, mauve secondary, and the surfaces that stay as they are.

### Modified Capabilities

- None.

## Impact

- `src/styles/app.css` tokens, the notch, and the new header band and label color.
- `public/favicon.svg` fill. The white M drawn as paths stays. No `<text>` element.
- `src/routes/__root.spec.ts` and a stylesheet assertion. No new packages, and no change to card behavior or Azure DevOps calls.
- `openspec/changes/personal-ado-board/myboard-proto.html` stays the original reference and is not recolored.
