# Design

## Context

See proposal.md. `SettingsPanel` renders `alwaysIncludedCopy`, then an `h3` "Manage your team", then a label whose visible text is "Search people", then results, an `<hr>`, then "Your team". Saved rows have a Remove button. `listTeam` returns only sqlite rows. `team-store.add` already refuses the current user's id. `readAuthenticatedUserId` reads `connectionData` and returns the id only. The heading element is an `h3` with margin removed and no explicit weight. The search section still ends with the rule after the results.

## Goals / Non-Goals

**Goals:**

- The heading is first and bold, the deleted sentence is gone, and the search icon sits inside the field.
- The token owner is a last row with a disabled Me button and the grey note, and is not written to sqlite.

**Non-Goals:**

- Moving the gear, the modal, or the horizontal rule.
- Sorting saved teammates.
- A new package or a second identity API.

## Decisions

- **Heading.** Delete the paragraph and `alwaysIncludedCopy`. Set `font-weight: bold` on the "Manage your team" heading so the weight does not depend on the user-agent `h3` style. "Your team" stays a normal heading. The heading text is "Manage your team", not "Managed your team".
- **Search field.** Remove the visible `<span>Search people</span>`. Keep `aria-label="Search people"` on the input so the accessible name and the existing searchbox query stay. An inline SVG magnifying glass, `aria-hidden`, sits inside the field on the leading side. The input gets leading padding so typed text clears the icon. No icon font.
- **Who "Me" is.** `listTeam` keeps reading sqlite and also reads the same `connectionData` document. It returns `{ teammates, me, rosterError?, identityError? }`. `me` uses `authenticatedUser.id`, then `displayName`, `providerDisplayName`, or `customDisplayName`, and `identityImageUrl(id)` through the existing avatar proxy. An empty name is shown as "Me". `add` and `remove` still return the teammate array and still refuse to store the current user. The panel keeps `me` from the list call and does not append it to the saved array.
- **Order.** Render `teammates`, then `me`. The Me row uses the same avatar and name treatment. Under the name, a normal-weight line in grey mixed from `--ink` toward white reads "You are always included on your own team." The button is `disabled`, its text is "Me", and its color is that same grey rather than the purple link. A click handler is absent.
- **Search.** `visibleResults` also drops `me.id`, the same way it drops saved ids.
- **Failures.** `listTeam` returns one ok value: `{ teammates, me, rosterError?, identityError? }`. `me` is null when `connectionData` fails. A roster-file failure sets `rosterError`, leaves `teammates` empty, and still includes `me` when the identity read succeeded. A missing token stays the existing not-ok result, and the panel shows that banner with no Me row. The two file and identity failures do not hide each other.

## Risks / Trade-offs

- [`listTeam` changes from an array to `{ teammates, me, rosterError?, identityError? }`] → Only the settings panel and its server function consume it. `add` and `remove` stay arrays.
- [The user-agent already bolds `h3`] → The explicit weight is what the requirement checks, so a later margin reset cannot quietly unbold it.
- [connectionData may omit a display name] → The row name falls back to "Me", and the note and disabled button still render.

## Migration Plan

Panel, stylesheet, `listTeam` payload, and the settings panel tests. Rollback restores the sentence, the visible label, and a team list with no Me row.
