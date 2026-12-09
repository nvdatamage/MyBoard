# Proposal

## Why

Settings is a sixth tab, so opening it replaces the pull-request list. Inside it, search results and saved teammates are one continuous list. A saved person is only recognizable by a Remove button, and that person still appears in the search results.

## What Changes

- Replace the Settings tab with a gear button in the header, immediately after Refresh.
- The gear opens the existing roster controls in a light modal. The selected pull-request tab stays put.
- Saved teammates are a separate "Your team" block, not a continuation of the search results.
- The search area is a section headed "Manage your team". The section is the heading, then the search field, then the results. A horizontal rule after that whole section marks where it ends. The rule does not sit under the heading. "Your team" follows the rule.
- A person who is already saved does not appear in the search results. Choosing a result only adds that person. Remove stays on the saved row.
- The roster store, identity search, and the current-user rule stay as they are.

This supersedes the Settings-tab requirement in the unarchived `team-roster` change. `openspec/specs` is empty, so this does not edit a main spec.

## Capabilities

### New Capabilities

- `settings-dialog`: The gear, the settings modal, and the split between search results and the saved team.

### Modified Capabilities

- None.

## Impact

- `src/features/board/board-page.tsx` loses the Settings tab and gains the gear and dialog.
- `src/features/board/settings-panel.tsx` filters saved people out of results and splits the two lists.
- `constitution.md` no longer names Settings as a tab.
- No new package and no change to `data/team.sqlite` or the Azure DevOps identity call.
