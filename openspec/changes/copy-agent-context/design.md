# Design

## Context

See proposal.md. `CopyAgentMetadata` is already a `type="button"` on both card types, at the end of the first fact line. `.copy-meta` removes the border and locks the control to 28×28. One component covers every tab. `agent-metadata` is now a main spec.

## Goals / Non-Goals

**Goals:**

- One string feeds the text node, `title`, and accessible name.
- The clipboard icon stays first and `aria-hidden`. While the button says "Copied", that icon is a green check.
- The button uses the header refresh and settings-gear chrome at compact scale: `var(--link)` color, `var(--card)` background, `1px solid var(--line)` with `border-bottom-width: 4px`, 12px type, tight padding and gap, no 48px minimum, and hover that keeps the card background.
- The button remains in the fact line. A layout check moves it to its own row only when it does not fit.

**Non-Goals:**

- Changing the paste, the class name, or the file name.
- A new card row for the button when it fits.
- Editing rules outside `.copy-meta` in `app.css`.

## Decisions

1. Keep the component and the `.copy-meta` slot. Drop the fixed 28px box, `padding: 0`, `border: 0`, the 20px inherited type, and the mauve hover fill. Keep `inline-flex`, `margin-left: auto`, and the link color. Match `.refresh` / `.settings-gear`: `background: var(--card)`, `border: 1px solid var(--line)`, `border-bottom-width: 4px`, and hover/focus-visible that keep `background: var(--card)`. Do not set `min-height` or `min-width` to 48px. Use `font-size: 12px`, `padding: 2px 6px`, `gap: 4px`, and 12px SVG so the control is smaller than the header gears and smaller than the current 20px / 4px 8px / 8px-gap treatment.
2. Success swaps the SVG for a green check and sets the shared string to "Copied" for the existing 2000ms. Failure restores the clipboard icon and "Copy Agent Context" and leaves the status span as "Could not copy."
3. Wrap is measured, not guessed from a breakpoint. After layout, if the button's top is below the first fact line's first row, a class puts the button on a full-width row under the facts. When it fits, that class is absent. jsdom does not lay the card out, so the tests assert the class rule and the measure's true and false results, not pixel positions in the page test.

Alternatives set aside: always using a separate row, the 48px `min-height` / `min-width` from the header gears, 20px type, and mauve hover. The user asked for the fact line, a separate row only when the button must wrap, and gear-like chrome that is smaller overall.

## Risks / Trade-offs

- [The success label is shorter, so the button's width changes for two seconds] → Accepted. The words and the icon change together.
- [`board-tabs-and-fetch-notices` also edits `app.css`] → This change touches only `.copy-meta`.

## Migration Plan

No stored data. The next board load shows the labeled button.

## Open Questions

None.
