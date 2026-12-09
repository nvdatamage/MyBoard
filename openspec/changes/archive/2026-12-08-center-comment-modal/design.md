# Design

## Context

See proposal.md. The comment modal is the `<dialog class="modal">` in `src/features/board/comment-dialog.tsx`. `.modal` in `src/styles/app.css` is `position: fixed` with `margin: 0`, `left: 50%`, `top: 42%`, and `transform: translate(-50%, -50%)`. `max-height` is `calc(84vh - 48px)` and `overflow` is `auto`. Width is `min(720px, calc(100vw - 48px))`. Those declarations center the box. A tall thread can sit 24px from the top because the cap is shorter than the viewport.

## Goals / Non-Goals

**Goals:**

- The open dialog's box is centered by our own CSS, not by the user agent.
- A short dialog and a tall dialog both keep the centers named in the spec.

**Non-Goals:**

- A new dialog component, animation, or change to the comment body, code block, close button, or backdrop color.
- Centering pull-request navigation. Those cards open a new browser tab.

## Decisions

- **Place the dialog itself.** `position: fixed`, `margin: 0`, `left: 50%`, `top: 42%`, and `transform: translate(-50%, -50%)` on `.modal`. `margin: 0` is required so a reset cannot leave a leftover auto margin fighting the transform. The horizontal center is then 50% of the viewport. The vertical center is 42% of the viewport height, 8 points above the true middle.
- **Keep the box on screen.** `max-height` becomes `calc(84vh - 48px)` and `overflow` stays `auto`. Half of that height is `42vh - 24px`, so a full dialog whose center is at 42% still starts 24px from the top. Width stays `min(720px, calc(100vw - 48px))`, which already leaves 24px on the left and the right. An alternative was extra bottom margin on a stretched dialog. That offset changes with the content height, so it does not hold 42%.
- **Test the stylesheet.** jsdom does not lay out a viewport, so `comment-dialog` coverage reads `src/styles/app.css` and asserts these declarations: `position: fixed`, `margin: 0`, `left: 50%`, `top: 42%`, `transform: translate(-50%, -50%)`, and `max-height: calc(84vh - 48px)`. A browser check of an open comment confirms the box is not on the left edge.

## Risks / Trade-offs

- [A very tall thread scrolls inside a shorter box than today's `100vh - 48px`] → The raised center cannot stay 24px from the top if the box is almost the full viewport. The shorter cap is the trade.
- [Stto's `app.css` edit lands after this plan] → Apply rsyncs the main checkout after that file is copied back, and changes only the `.modal` rule.

## Migration Plan

CSS and one test. Rollback restores the previous `.modal` rule.
