# Design

## Context

See proposal.md. `board-page.tsx` renders five card tabs and then a Settings tab with no notch. `SettingsPanel` paints search results and saved people as two `ul.settings-list` blocks with the same row chrome. `choosePerson` adds, or removes when the id is already saved. The comment modal is a `<dialog class="modal">` centered with `left: 50%`, `top: 42%`, and `transform: translate(-50%, -50%)`. The header is `.bar` with the Refresh button at the end of `.bar-inner`.

## Goals / Non-Goals

**Goals:**

- A gear after Refresh opens the roster in a modal.
- Saved people and search results are separate, and saved ids are omitted from results.
- The search section is headed "Manage your team" and ends with a horizontal rule after its results.

**Non-Goals:**

- A new identity request, a schema change, or a different roster file.
- Moving Team PRs or changing its inclusion rule.
- A webfont icon.

## Decisions

- **Gear.** An inline SVG gear button with `aria-label="Settings"` sits immediately after the Refresh button. It is not a tab and has no count notch. `settingsTab` is removed. `selected` stays a card-tab id. The constitution tab sentence drops Settings.
- **Modal.** A `<dialog class="modal">` uses the same placement as the comment dialog. It has a title "Settings", a Close control, backdrop click, and Escape through the dialog's close event. Opening it does not call `setSelected`.
- **Search section, then the team.** The always-included sentence stays at the top of the modal. Under it, a heading reads "Manage your team", then the search field, then the result list of add buttons. An `<hr>` comes after that whole section, after the results, and marks the section ending. It does not sit under the heading. After the rule, a "Your team" section uses a bordered block filled with `color-mix(in srgb, #A491B3 28%, #ffffff)`.
- **Filter.** Render results with `saved` ids removed. After a successful add, that id is gone from the visible results. `choosePerson` only adds. The "click the result again to remove" behavior and its test go away. After a successful remove, if the last search payload included that person, they show in the results again because they are no longer saved.
- **Current user.** Adding the current user still creates no row, and the existing copy stays.

## Risks / Trade-offs

- [The comment dialog and the settings dialog can both be open] → Opening Settings does not open a comment. A comment dialog that is already open stays open behind the settings dialog. Closing Settings does not close the comment.
- [The server still returns saved people in the search payload] → The panel hides them. No second query is required.

## Migration Plan

Header, dialog, panel filter, tests, and the constitution sentence. Rollback restores the Settings tab.
