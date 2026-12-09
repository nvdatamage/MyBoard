# Proposal

## Why

On reviewer-of-the-day days the board has to show the team's open pull requests, not only the ones where the current user is a reviewer. The other days the four existing tabs still cover the current user's own review work.

## What Changes

- Add a Team PRs tab after "Replies to my comments" and before Settings.
- List active pull requests, including drafts, created by the current user or a saved teammate. Completed and abandoned stay off.
- A pull request created outside the team stays off even when a teammate is a reviewer.
- Drafts keep the yellow Draft badge. Every card shows the creator's name and icon. Clicking the card opens the pull request. There is no "Open this pull request in Azure DevOps" line.
- The list is ready with the other pull-request tabs, after pull requests are read, and does not wait for comment threads.
- An empty saved roster still shows the current user's active pull requests.

Apply `team-roster` first. This change reads that roster and does not invent a second store.

## Capabilities

### New Capabilities

- `team-pull-requests`: The Team PRs tab and its inclusion rule.

### Modified Capabilities

- None. `openspec/specs` is empty.

## Impact

- `readPullRequests` also queries `searchCriteria.creatorId` for each saved teammate while it walks projects.
- `board-policy` builds the team list. The other four inclusion rules stay as they are.
- The board page gains one tab, its notch, and the same two-phase progress as Approved PRs.
- Depends on the roster from `team-roster`.
