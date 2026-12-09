# Design

## Context

See proposal.md. `readProject` in `src/server/ado/client.ts` lists active pull requests for one user with `searchCriteria.creatorId` and `searchCriteria.reviewerId`. `pendingReviews` is the only builder that sets `author` on a card. `pullRequestCard` leaves it off. Phase one publishes Approved PRs and a provisional Needs my review. Settings and `data/team.sqlite` come from `team-roster`.

## Goals / Non-Goals

**Goals:**

- Team PRs shows active pull requests created by the current user or a saved teammate.
- The card shows the creator, the Draft badge, and opens the pull request from the article.

**Non-Goals:**

- Pull requests where a teammate is only a reviewer.
- Abandoned or completed pull requests.
- A second database or a change to the other four inclusion rules.
- Waiting for comment threads before the tab is ready.

## Decisions

- **Query.** At the start of `readPullRequests`, read teammate ids from the roster store. Inside each project, keep the current user's creator and reviewer queries. Add one `searchCriteria.creatorId` query per saved id, `searchCriteria.status=active`. Dedupe by pull request id. Do not add reviewer queries for teammates. The same project concurrency of four stays.
- **Rule.** `teamPullRequests` in `board-policy` keeps a pull request when its status is active and `creatorId` is the current user or a saved id. It sets `author` from `creatorName`, `initials()`, and `creatorImageUrl` on every card, including the current user's. Sort by pull request id descending.
- **Page.** Insert `{ id: "team", label: "Team PRs" }` before Settings. Phase one sets it ready and replaces that list. Phase two does not replace it. The notch uses the same loading, ready, and count behavior as Approved PRs. `proxyTabs` proxies the team author image through `avatarSrc`.
- **Roster failure.** If the roster file cannot be read, the other tabs still load from the current-user queries, Team PRs shows no cards, and the banner names the roster error.
- **Constitution.** The product tab sentence becomes Comments on my PRs, Approved PRs, Needs my review, Replies to my comments, Team PRs, Settings.

## Risks / Trade-offs

- [Each teammate adds one pull-request query per project] → The queries sit in the project walk that already happens. They do not add a second walk. A large team makes Refresh slower.
- [Apply this before `team-roster` and the store does not exist] → This change depends on that store. Apply `team-roster` first.

## Migration Plan

Policy, client fan-out, loader, and the tab. Rollback removes the extra creator queries and the tab. The roster file stays.
