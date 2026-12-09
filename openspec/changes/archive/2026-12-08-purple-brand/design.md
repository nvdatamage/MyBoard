# Design

## Context

See proposal.md. `:root` in `src/styles/app.css` sets `--header` and `--link` to `#3b5998`, `--focus` to `3px solid #3b5998`, `--canvas` to `#d8dfea`, `--tab` to `#e7ebf2`, and `--line` to `#bdc7d8`. `.tab-count` hardcodes `#3b5998`. Comment cards, the modal close control, and `.rich-preview a` use `--link`. The favicon square in `public/favicon.svg` is `#3b5998` with a white M drawn as paths. The dim-loading rules mix the existing tokens and do not name a second blue.

## Goals / Non-Goals

**Goals:**

- One primary, `#563373`, for every place that is Facebook blue today.
- `#A491B3` visible as its own color, not as a replacement for white cards.
- The remaining blue-greys become mixes of that secondary and white.

**Non-Goals:**

- Recoloring `myboard-proto.html`. It stays the original reference.
- Changing card contents, the loading dim formula, the yellow badge, the green check, or the ink.
- A new package or a webfont.

## Decisions

- **Tokens.** `--header` and `--link` become `#563373`. `--focus` becomes `3px solid #563373`. `--line` becomes `#A491B3`. `--canvas` becomes `color-mix(in srgb, #A491B3 38%, #ffffff)`. `--tab` becomes `color-mix(in srgb, #A491B3 18%, #ffffff)`, lighter than the canvas so an unselected tab still sits on the page. Painting the whole canvas `#A491B3` was rejected: the secondary would become the page and the band, borders, and labels would disappear into it.
- **Notch.** `.tab-count` uses `background: var(--header)` instead of a hardcoded blue, so the corner cannot drift from the primary.
- **Secondary spots.** `.bar` gets a `4px` bottom border of `#A491B3`, the band under the header. An unselected tab's `4px` top edge uses `#A491B3` instead of `--tab`, and hover keeps that edge. The selected tab's top edge stays `var(--header)`. Card faces, the modal face, and `--card` stay `#ffffff`.
- **Fact labels.** `.pair strong` and `.work-label` use `#563373`. Those rules cover PR, Thread, Project, Repository, and Work. The mauve `#A491B3` was too light for that bold text on a white card. The values beside the labels stay `--ink`. Titles and author names stay `--ink`.
- **Favicon.** The rect fill becomes `#563373`. The M stays white paths. Do not add a `<text>` element.
- **What follows the tokens.** Refresh and Close text, comment-card links, modal links, preview links, the selected-tab edge, the hover border, the avatar fallback, and the dim-loading mixes already point at these tokens. They are not given a separate blue.

## Risks / Trade-offs

- [The pale tab mix can sit close to the pale canvas] → The secondary top edge and the primary selected edge keep the tabs distinct. The 18% tab mix is lighter than the 38% canvas mix.
- [Mauve was too light for the bold labels on a white card] → Those labels use the primary `#563373`. Borders, the header band, and the unselected tab edge stay `#A491B3`.
- [The Refresh label uses `--link`, so it turns purple on white] → That is the same link color as the comment cards.

## Migration Plan

Stylesheet and favicon only. Rollback restores the Facebook blue tokens, the hardcoded notch, and the favicon fill.
