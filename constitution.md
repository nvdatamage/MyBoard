# MyBoard — Project Constitution

This document is the source of truth for stack, architecture, and coding rules.

## 1. Product

A local personal Azure DevOps board. One page, Ready to merge, Review code, Comments on my PRs, Replies to my reviews, Wounded pipelines. Settings stay a header control. The refresh icon reloads the active tab. Opening the page reloads every tab. The process environment holds the token. The browser never sees it. The server reads Azure DevOps and may write the roster file plus one text reply on an existing pull-request thread or mark that thread Resolved (`fixed`).

## 2. Tech Stack

- **Solid + TypeScript** — UI and reactivity
- **TanStack Start** — Full-stack framework, routing, data loading
- **Server functions** — The only application boundary
- **Zod** — Schema validation at the network edge
- **Tailwind** — Styling, with board chrome taken from the visual source
- **Vite** — Bundling, dev server, HMR
- **Nitro** — Local runtime for server functions through the Vite plugin, not a host
- **pnpm** — The only package manager
- **Vitest + Solid testing library** — Unit and component tests
- **Pure board module** — Inclusion, snippet, America/Chicago time, and code-window slicing live in `src/modules/board-policy` with no network imports

## 3. Architecture

- **Vertical slices** — `src/features/board` owns the page, cards, modal, and server functions.
- **Pure module** — `src/modules/board-policy` is domain logic. Feature code calls it. The client does not re-filter.
- **Single server boundary** — Server functions in the board feature are the only application boundary. The client imports those functions and does not import the Azure DevOps client.
- **Zod at the network edge** — Azure DevOps JSON is parsed with Zod in `src/server/ado`.
- **Errors as values** — Server functions return a result value. Do not throw for expected failures.
- **Lightweight inversion of control** — Pass a reader into loaders in tests. Do not add a container.

## 4. Coding Standards

- Filenames are kebab-case. Tests are `*.spec.ts` next to the source they test.
- Prefer clear names over comments. Comments only for non-obvious constraints.
- KISS. DRY domain rules into the pure board module.
- Error messages tell the user what to do. Missing token: set `CLAUDE_ADO_PAT` and restart. Missing organization: set `ADO_ORGANIZATION` and restart.
- The access token never appears in a client payload, a log line, or an error string. Log status and project name only. Do not log request headers or a 401 body.

## 5. Trust

The browser is untrusted with the token. The server is not read-only toward Azure DevOps for one text reply on an existing pull-request thread or marking that thread Resolved (`fixed`). There is no sign-in screen and no second user. The identity that owns the token is the current user. The roster is a local file that stores teammates and selected projects, not an Azure DevOps write.

## 6. What Not to Do

- Do not add Supabase, Drizzle, `better-sqlite3`, oRPC, OpenAPI, or MCP. Use `node:sqlite` only for the roster file `data/team.sqlite`.
- Do not add a second API style.
- Do not put domain logic in the client.
- Do not use `npm` or `yarn`. Use `pnpm`.
- Do not collect tests in a `tests/` or `__tests__` tree.
- Do not add CI, a hosted deploy, `vercel.json`, a deploy script, or a workflow.
- Do not treat Nitro as a host. It is the local runtime only.
- Do not give the token a `VITE_` prefix.
- Do not vote, create a thread, edit or delete a comment, set a thread status other than Resolved (`fixed`), edit a work item, or push git.

## 7. Verification

- Unit-test the pure board module and the Azure DevOps mapper against the specs.
- Component-test the board page with fixture tab models. No test calls the network.
- `pnpm lint`, `pnpm typecheck`, and `pnpm test` must pass.
- No Playwright. No CI job.

## 8. Solid Reactivity Notes

- Components run once. Reactivity is fine-grained via signals.
- Do not destructure props. Access props as functions or use the reactive form.
- Signals are functions. Call them to read, and use setters to write.

## 9. How agents write code

`/worktree-subagents` is how application code is written. The rule is in `AGENTS.md`.
