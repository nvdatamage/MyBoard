# Proposal

## Why

The comment modal opens against the left edge of the window. It is not centered, so the thread is harder to read and looks broken.

## What Changes

- The open comment modal is perfectly centered on the horizontal axis of the viewport.
- Its vertical center sits slightly above the viewport's vertical center.
- A short modal keeps at least 24px of canvas between itself and each viewport edge. A tall modal scrolls inside its own box instead of leaving the screen.
- The modal stays light. Its content, close control, backdrop, and Azure DevOps link do not change.

### New Capabilities

- `comment-dialog`: Where the open comment modal sits in the viewport.

### Modified Capabilities

- None. `openspec list --specs` is empty. The content of the modal stays in the existing change specs.

## Impact

- CSS for `.modal` in `src/styles/app.css`. No new dependency and no Azure DevOps change. `app.css` is also being edited by the preview-rich-content fix, so this change applies after that file is copied back.
