# Design

## Context

See proposal.md. Each tab button in `src/features/board/board-page.tsx` already receives `loading`, `ready`, or idle through `TabCountNotch`. The corner spinner is `.tab-count-loading` in `src/styles/app.css`: a 12px ring with one transparent side and `tab-count-spin`. The reduced-motion block sets `animation: none` and `border-right-color: #ffffff`, which closes that ring into a still circle. The notch paints its own navy background, so dimming the button with `opacity` would fade the mark too.

## Goals / Non-Goals

**Goals:**

- Dim only the tab face for the tabs whose status is `loading`.
- Keep an open, moving mark in the corner, including under reduced motion.
- Restore the face when the status becomes `ready`, without changing the 700ms hold or the count.

**Non-Goals:**

- A new loading phase, a change to which cards appear, or a different check color.
- Dimming the Refresh button. It already reads "Refreshing".

## Decisions

- **Dim with a class, not opacity.** Add `tab-loading` on the tab button only while its status is `loading`. `.tab.tab-loading` mixes the idle fill and label 62% toward `--canvas`. The selected rule mixes `--card` and the navy top line the same way. The corner keeps `background: #3b5998`. An alternative was `opacity: 0.65` on `.tab`. That also fades the white mark and the green check, so the ready moment would not light the corner back up.
- **The mark is a top arc.** `.tab-count-loading` uses a transparent border and a white `border-top-color`, and keeps `tab-count-spin`. Under `prefers-reduced-motion: reduce`, that rule pulses opacity with `tab-count-pulse` and does not set `border-right-color`. The current reduced-motion lines for this class are replaced, not added beside them. An alternative was a three-dot mark. The arc stays in the 22px navy corner and does not need a new graphic.
- **Tests lock the class and the stylesheet.** A page test renders one loading tab and one ready tab and expects `tab-loading` only on the loading button. A stylesheet test reads `src/styles/app.css` and expects `tab-count-spin`, `tab-count-pulse`, and no `border-right-color: #ffffff` on `.tab-count-loading`. jsdom does not run the animation.

## Risks / Trade-offs

- [62% mix is too strong or too weak on the selected white card] → The selected mix uses `--card`, so a selected loading tab stays lighter than an unselected one and still reads as dimmer than a selected idle tab.
- [A later edit restores the reduced-motion ring] → The stylesheet test fails if `border-right-color: #ffffff` returns on `.tab-count-loading`.

## Migration Plan

CSS, one class on the tab button, and tests. Rollback removes `tab-loading` and restores the previous spinner rule.
