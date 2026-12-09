# Proposal

## Why

Comment bodies and pull request descriptions arrive from Azure DevOps as Markdown, and sometimes as HTML. The board prints that source as plain text, so bold, lists, links, and tags show up as characters instead of a preview.

## What Changes

- Each human comment in the comment modal renders as a formatted preview. A body that is HTML renders as HTML. Every other body renders as GitHub-flavored Markdown, which leaves a plain sentence as that sentence.
- The comment card replaces the raw snippet with the same preview, clamped to three lines. `personal-ado-board` still defines a plain 100-character snippet helper, and main specs are empty, so this change does not edit a main spec. The card stops showing that raw string.
- Approved PRs and Needs my review show the pull request description under the title when the description is non-empty, clamped to three lines and rendered the same way. The list payload already includes the description. An empty description adds no block.
- Pull request titles, work item titles, and the code selection in the modal stay literal text.
- Preview links open in a new tab. A link inside a card does not also fire the card's own action.
- Rendered HTML is sanitized. Scripts, event handlers, and `javascript:` URLs do not run or remain.

## Capabilities

### New Capabilities

- `rich-text`: Sanitized HTML and Markdown previews for comment bodies and pull request descriptions.

### Modified Capabilities

- None. `openspec list --specs` is empty.

## Impact

- Comment modal, comment cards, and the two pull request cards.
- The pull request mapper gains the description field already present on the list payload. No new Azure DevOps request.
- Two libraries: a Markdown parser and an HTML sanitizer. No write access to Azure DevOps, and the token stays off the client.
