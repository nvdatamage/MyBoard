# Tasks

## 1. Renderer

- [x] 1.1 Add `marked` and `dompurify` with pnpm. Verify both names are in `package.json` and `pnpm install` exits 0.
- [x] 1.2 Add `src/features/board/rich-text.ts` and `rich-text.spec.ts`. HTML that starts with a known tag renders without its tags. Prose that only mentions a tag stays text. Markdown emphasis, a plain sentence, and a fenced code block follow the spec. Script elements, event handlers, and `javascript:` URLs are absent. Image URLs other than http and https are absent. http and https links are kept for a new tab. Verify `pnpm exec vitest run src/features/board/rich-text.spec.ts` exits 0.

## 2. Description field

- [x] 2.1 Map `description` from the pull request payload through `pullRequestSchema`, `mapPullRequest`, and the pull request model onto the pull request card. Default it to an empty string in the board-policy test factory. Verify the mapper spec covers a present description and `pnpm exec vitest run src/server/ado/mapper.spec.ts src/modules/board-policy/board-policy.spec.ts` exits 0.

## 3. Previews

- [x] 3.1 Add `src/features/board/rich-preview.tsx` and the preview CSS in `src/styles/app.css`: three-line clamp for the card, no clamp for the modal, images limited to the preview width, headings at body size, existing ink and link colors. Use the preview for each human comment in `comment-dialog.tsx` and in place of the raw snippet in `comment-card.tsx`. Leave `snippet()` in place. Verify the comment card and dialog tests cover emphasis, the three-line card, the full modal, a link click that does not open the modal, and a literal title, and that `pnpm exec vitest run src/features/board/comment-card.spec.ts` exits 0.
- [x] 3.2 Change `pull-request-card.tsx` from one outer anchor to an article that opens the pull request in a new tab unless the click is an inner link. Show the description preview under the title only when the trimmed description is non-empty. Keep the title literal. Verify `pull-request-card.spec.ts` covers a formatted description, an empty description, a literal title, and a link click that does not open the pull request, and that `pnpm exec vitest run src/features/board/pull-request-card.spec.ts` exits 0.
- [x] 3.3 Verify `pnpm lint`, `pnpm typecheck`, and `pnpm test` exit 0.
