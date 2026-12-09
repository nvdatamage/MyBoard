# Tasks

## 1. Stylesheet

- [x] 1.1 Set `--header` and `--link` to `#563373`, `--focus` to `3px solid #563373`, `--line` to `#A491B3`, `--canvas` to `color-mix(in srgb, #A491B3 38%, #ffffff)`, and `--tab` to `color-mix(in srgb, #A491B3 18%, #ffffff)`. Point `.tab-count` at `var(--header)`. Add a 4px `#A491B3` band under the header, and use `#A491B3` for the unselected tab's top edge. Leave card white, draft and code highlight `#fff3a0`, the ready check `#7dff9a`, and the loading arc white. Verify `src/styles/app.spec.ts` asserts those tokens and spots, asserts the stylesheet does not contain `#3b5998`, `#d8dfea`, `#e7ebf2`, or `#bdc7d8`, and that `pnpm exec vitest run src/styles/app.spec.ts` exits 0.
- [x] 1.2 Color `.pair strong` and `.work-label` `#563373`. Those are the PR, Thread, Project, Repository, and Work labels. Leave borders, the header band, and the unselected tab edge on `#A491B3`. Verify `src/styles/app.spec.ts` expects `#563373` on those two rules and `pnpm exec vitest run src/styles/app.spec.ts` exits 0.

## 2. Favicon

- [x] 2.1 Change the favicon square to `#563373`. Keep the white M as paths and do not add a `<text>` element. Verify `src/routes/__root.spec.ts` expects `#563373` and `#ffffff`, rejects `<text>`, and still finds a path, and that `pnpm exec vitest run src/routes/__root.spec.ts` exits 0.
