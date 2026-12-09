# Design

## Context

See proposal.md. Comment bodies render through `src/features/board/rich-text.ts` and `rich-preview.tsx`. The comment card and the comment modal both show that formatted preview. The card clamps it to three lines. The modal does not. `snippet()` in `src/modules/board-policy/board-policy.ts` still collapses whitespace to 100 characters and is not what the card displays. Pull request cards in `pull-request-card.tsx` are articles. Activating the card opens `adoUrl` in a new tab unless the event target is a link. A non-empty description is the same clamped preview. `mapPullRequest` copies `description ?? ""`. Tests run in jsdom. The board-policy module stays free of network and DOM libraries.

## Goals / Non-Goals

**Goals:**

- One renderer for comment bodies and pull request descriptions.
- Sanitized HTML assigned only after that renderer returns.
- The pull request card can contain a link without nesting anchors.

**Non-Goals:**

- Rendering titles, work item titles, or the code selection.
- A pull request modal. The full description remains in Azure DevOps.
- Proxying images with the token.
- Deleting `snippet()`. `personal-ado-board` still specifies that helper. The card stops displaying it.

## Decisions

- **Detect, then render.** Trim the body. It is HTML when it starts with a known tag from the spec and also has a closing tag, a second tag, or `/>`. HTML goes straight to the sanitizer. Everything else goes through GitHub-flavored Markdown with single newlines left as Markdown whitespace, then the same sanitizer. A plain sentence comes back as that sentence.
- **Libraries.** Add `marked` and `dompurify`. A hand-rolled Markdown parser and sanitizer is the rejected alternative: the preview has to survive hostile comment HTML. The constitution does not forbid these two libraries.
- **Where it lives.** `src/features/board/rich-text.ts` returns a sanitized HTML string and imports the two libraries. `src/features/board/rich-preview.tsx` renders that string with Solid's `innerHTML`. The board-policy module does not import either file. Server functions keep passing the source string through.
- **Sanitizer allowlist.** Keep the tags the preview needs: paragraphs, breaks, lists, headings, links, images, tables, emphasis, code, and block quotes. Allow `href`, `src`, `alt`, and table span attributes. Drop every other attribute, including event handlers. Keep `href` and `src` only for `http` and `https`. After sanitizing, set each remaining link to `target="_blank"` and `rel="noopener noreferrer"`.
- **Clamp.** The card preview has a three-line clamp and hidden overflow. The modal preview does not. Images use `max-width: 100%`. Headings inside a preview stay at the body size and bold, so a Markdown heading does not take over the card. Colors stay the existing ink, line, and link tokens.
- **Description field.** Add optional `description` on the pull request schema, map `description ?? ""` onto the pull request model, and copy it onto the pull request card. The test factory defaults it to `""`. The card renders a preview only when `trim()` is non-empty.
- **Pull request card shape.** Change the outer `<a class="card">` into an article with the same click and keyboard behavior the comment card uses: activate the card to open `adoUrl` in a new tab, and ignore the activation when the target is an inner link. The "Open this pull request in Azure DevOps" line becomes that link.
- **Tests.** Unit-test the renderer for the HTML, Markdown, script, and URL cases. Extend the comment card, comment dialog, and pull request card tests for the preview, the clamp class on cards only, literal titles, and a link click that does not run the card action. Extend the mapper test so a description on the payload reaches the model.

## Risks / Trade-offs

- [Attachment images on dev.azure.com need auth and will look broken] → The browser requests them with no token. Do not proxy them and do not put the token in a URL.
- [A long pull request description is cut at three lines and has no modal] → The card link still opens the pull request.
- [Markdown will format characters the author meant literally] → Azure DevOps stores these bodies as Markdown. Titles stay literal so a title is stable.
- [The comment card tests assert the raw snippet] → Update those assertions. Leave the `snippet()` unit tests in place.

## Migration Plan

Add the libraries, the renderer, the description field, and the preview markup. Rollback removes those and restores the raw snippet and the single pull request anchor.
