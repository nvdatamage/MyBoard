# Design

## Context

See proposal.md. `src/routes/__root.tsx` sets the title through the route `head` and renders it with `HeadContent`. There is no icon link. Header navy is `#3b5998` in `src/styles/app.css`.

## Goals / Non-Goals

**Goals:**

- One SVG the browser tab can load from this app.
- The head link lives next to the existing title metadata.

**Non-Goals:**

- Apple touch icons, a manifest, or a generated raster.
- A change to the wordmark in the header.

## Decisions

- **File.** `public/favicon.svg`. TanStack Start serves `public/` at the site root, so the href is `/favicon.svg`.
- **Mark.** A square `rect` filled `#3b5998`. The M is two or three filled paths in `#ffffff`, not a `<text>` element, so the icon does not depend on Iosevka or any other font being installed.
- **Head.** Add `{ rel: "icon", href: "/favicon.svg", type: "image/svg+xml" }` to the `links` returned by the route `head` in `src/routes/__root.tsx`.
- **Check.** A test reads `public/favicon.svg` for the navy fill and an M-shaped path, and asserts the head links include that href. No browser screenshot is required for this change.

## Risks / Trade-offs

- [Some browsers cache a missing favicon] → The href is stable at `/favicon.svg`. A hard reload picks it up during local dev.

## Migration Plan

Add the file and the link. Rollback is deleting both.
