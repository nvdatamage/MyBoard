# Tasks

## 1. Dim the loading tab

- [x] 1.1 Add `tab-loading` on a tab button only while its status is `loading`, and mix that face 62% toward the canvas, including the selected tab. Leave the navy corner at full strength. Verify with a page test that a loading tab has the class, a ready tab does not, and `pnpm exec vitest run src/features/board/board-page.spec.ts` exits 0.

- [x] 1.2 Make `.tab-count-loading` an open white top arc that uses `tab-count-spin`. Under reduced motion, pulse it with `tab-count-pulse` and do not set `border-right-color: #ffffff`. Verify with a test that reads `src/styles/app.css` for those rules, and `pnpm exec vitest run` on that test exits 0.
