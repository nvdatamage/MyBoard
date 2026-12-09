# Tasks

## 1. Constitution

- [x] 1.1 Write `constitution.md` from the constitution decision in design.md. Verify the file names Solid, TanStack Start, server functions, Zod, Tailwind, Vite, Nitro as a local runtime, pnpm, Vitest, and the pure board module, and that it forbids Supabase, Drizzle, SQLite, oRPC, OpenAPI, MCP, CI, a hosted deploy, `npm`, and `yarn`.
- [x] 1.2 Write `AGENTS.md` that points at `constitution.md` and `/worktree-subagents`. Verify it says `constitution.md` is the source of truth and that application code is written from an isolated worktree.

## 2. App skeleton

- [x] 2.1 Add `package.json` and `vite.config.ts` for a TanStack Start app on port 3000 with the Solid, Tailwind, and Nitro plugins and no PWA plugin. Verify the scripts are `dev`, `lint`, `typecheck`, and `test`, and that the manifest does not depend on Supabase, Drizzle, oRPC, ag-Grid, ag-Charts, or Playwright.
- [x] 2.2 Add TypeScript, ESLint, and Vitest config, gitignore `src/routeTree.gen.ts` and `.env`, and `.env.example` with an empty `CLAUDE_ADO_PAT`. Verify `pnpm install` succeeds.
- [x] 2.3 Add the thin root and index routes, `src/styles/app.css` taken from the tokens in `myboard-proto.html`, and a README for local run. Verify the README tells the user to export `CLAUDE_ADO_PAT` or use a gitignored `.env` without a `VITE_` prefix, does not mention deploy or CI, and `pnpm typecheck` generates the route tree.

## 3. Board policy

- [x] 3.1 Add the normalized types plus snippet, America/Chicago formatting, and the code window in `src/modules/board-policy`. Verify `board-policy.spec.ts` covers a snippet at 100 characters with no ellipsis, a longer snippet with `...`, 2026-07-15T20:30:00Z shown as 3:30 PM CDT, 2026-01-15T20:30:00Z shown as 2:30 PM CST, three surrounding lines, and a highlighted range cut at 40 lines.
- [x] 3.2 Implement the four inclusion functions in that module. Verify `board-policy.spec.ts` passes the scenarios in `unanswered-comments`, `approved-pull-requests`, `pending-reviews`, and `comment-replies`, including drafts, Active and Pending versus resolved statuses, system and deleted comments, votes 10, 5, 0, -5, and -10, declined required reviewers, `votedFor` not counted as reviewers, and a comment on the user's own pull request staying off the replies tab.

## 4. Azure DevOps reader

- [x] 4.1 Add Zod schemas and the mapper in `src/server/ado`. Verify the mapper spec keeps non-deleted text comments in time order, drops system and code-change comments, maps `fixed` as resolved, does not turn `votedFor` into reviewers, and takes a work item's project from its URL.
- [x] 4.2 Implement the read client for connection data, projects, both active pull-request queries, threads, and work items, with continuation tokens and a concurrency cap of four. Verify a fixture test returns cards from a project that succeeded and names a project that failed, and that a missing token produces the `CLAUDE_ADO_PAT` message.
- [x] 4.3 Implement lazy file fetch and the same-origin avatar proxy. Verify a fixture test prefers the thread iteration commit, falls back to `lastMergeSourceCommit`, returns comments plus the code-selection failure when the file request fails, and that a 401 message and the avatar response do not contain a fake token.

## 5. Board page

- [x] 5.1 Add the board server functions in `src/features/board` so they call the reader and then the policy module and return a result value. Verify a loader test with a fake reader returns all four tabs and the payload does not contain the token.
- [x] 5.2 Build the page shell to match `myboard-proto.html`: blue header, slab wordmark, Refresh, four tabs, card grid, and empty states. Verify `board-page.spec.ts` shows the tab order from the board-shell spec, marks Refresh busy while loading, reloads all tabs from any selected tab, and does not reload when switching tabs.
- [x] 5.3 Build the comment cards and light dialog to match `myboard-proto.html` for "Comments on my PRs" and "Replies to my comments", including the profile icon or initials, a three-line formatted preview, Central Time, the full formatted comment in the dialog, highlighted code, and the link "Open this comment in Azure DevOps". The card does not display the 100-character snippet. Verify the component test opens the dialog from the card, shows both authors on a reply thread, and that the Azure DevOps link uses a new tab without being required to open the dialog.
- [x] 5.4 Build the pull-request cards for "Approved PRs" and "Needs my review" as articles, including the Draft badge, a three-line formatted description when the description is non-empty, and the inner link "Open this pull request in Azure DevOps". Verify the component test shows number, title, project, repository only when it differs, and work items, and that activating the card opens the pull request URL in a new tab with no dialog.
- [x] 5.5 Show the last result after a failed refresh, the first-load error, the missing-token message with no input, and a named project failure. Verify `board-page.spec.ts` covers those board-shell scenarios and the token string is absent.

## 6. Integration

- [x] 6.1 Run `pnpm lint`, `pnpm typecheck`, and `pnpm test`. Verify all three exit 0.
