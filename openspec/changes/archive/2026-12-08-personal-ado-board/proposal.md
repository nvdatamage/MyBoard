# Proposal

## Why

Review work in Azure DevOps is spread across projects, and the questions that matter day to day — unanswered comments on my pull requests, pull requests that are actually approved, reviews I have not started, and replies still sitting on my comments — are not one view. A local personal board should answer those four questions on one page.

## What Changes

- Add a local, read-only personal board: one page, four tabs, and a refresh control that reloads every tab from Azure DevOps.
- Tab 1 lists human comments on the signed-in user's open pull requests that the user has not answered, while the thread would still fail a comment-resolution merge check.
- Tab 2 lists the user's open pull requests whose required reviewers have voted Approved, with no Waiting for author vote and no other blocking vote.
- Tab 3 lists open pull requests where the user is a direct reviewer, has no human comment on the pull request, has not declined, and has not voted. Approval, approval with suggestions, rejection, and waiting for author all remove it.
- Tab 4 lists the user's comments on other people's open pull requests that someone has replied to, while the thread would still fail a comment-resolution merge check.
- Comment tabs open a light detail view. Pull-request tabs open the pull request in Azure DevOps.
- The visual system is a wide, large-element take on Facebook circa 2005: blue header, white cards, cool grey text, chunky borders, and a light modal.
- Add a project constitution and agent instructions adapted from the automacro template, with this repo's smaller local scope written into those rules.
- No database. The board shows the latest fetch. No sign-in screen. The process environment holds the Azure DevOps token, and the browser never sees it.
- No continuous integration, no deployment target, and no hosted backend.

Assumptions recorded here so the specs can stay precise:

- "Open" means Azure DevOps pull request status `active`, including drafts. Completed and abandoned pull requests are out.
- The board reads every example project the token can access, not one repository.
- "Me" is the identity that owns the token. Reviewer membership through a group, without the user listed on the pull request, does not count.
- A thread still blocks comment resolution when its status is Active or Pending. Fixed (the UI's Resolved), Won't fix, Closed, and By design do not. Threads with no status, and system or code-change-only threads, are not comments.
- "I have not replied" means the latest human comment in the thread is by someone else.
- Tab 2 treats only vote 10 as Approved. Approved with suggestions does not satisfy a required reviewer. Waiting for author and Rejected block even when the reviewer is optional. A failing build does not, by itself, remove a pull request from Tab 2.
- Times use America/Chicago and show CST or CDT to match the clock.
- Repository name is shown only when it differs from the project name, ignoring case.

### New Capabilities

- `board-shell`: The single page, four tabs, refresh, shared card chrome, Central Time, Azure DevOps links, and loading, empty, and error states.
- `unanswered-comments`: Tab 1 inclusion, the comment card, and the comment modal with code context.
- `approved-pull-requests`: Tab 2 inclusion and the pull-request card that opens Azure DevOps.
- `pending-reviews`: Tab 3 inclusion and the same pull-request card.
- `comment-replies`: Tab 4 inclusion, the reply-focused card, and the conversation modal.

### Modified Capabilities

- None. `openspec list --specs` is empty.

## Impact

- New application in this repository. Nothing here is replaced.
- Reads the example Azure DevOps Git and Work Item APIs with the existing personal access token. It does not vote, comment, resolve, or edit work items.
- Local dev server only. Token stays in the server process.
