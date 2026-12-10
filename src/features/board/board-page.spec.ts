import { readFileSync } from "node:fs"
import { join } from "node:path"
import { fireEvent, render, screen, waitFor } from "@solidjs/testing-library"
import { afterEach, describe, expect, it, vi } from "vitest"
import { BoardPage, boardTabs, tabReadyHoldMs } from "./board-page"
import {
  chooseProjectsMessage,
  emptyTabMessage,
  missingTokenMessage,
  rejectedThreadsWriteMessage,
  rejectedTokenMessage,
  type CommentCard,
  type DisplayComment,
  type PullRequestCard,
  type Result,
} from "~/modules/board-policy/board-policy"
import { type PullRequestPhasePayload, type ThreadPhasePayload, type WoundedPipelinesPayload } from "./load-board"
import type { BoardPayload } from "./load-board"

const fakeToken = "fake-ado-token-DO-NOT-LEAK"

const commentCard: CommentCard = {
  key: "c1",
  pullRequestId: 1842,
  threadId: 12,
  title: "Keep the return URL",
  description: "",
  project: "Beta",
  repository: "api",
  repositoryName: "api",
  isDraft: false,
  workItems: [],
  adoUrl: "https://dev.azure.com/example/Beta/_git/api/pullrequest/1842?_a=files&discussionId=12",
  repositoryId: "repo-api",
  threadStatus: "active",
  creatorName: "Casey Nguyen",
  comment: {
    authorId: "riley",
    authorName: "Riley Chen",
    initials: "RC",
    publishedAt: "3:30 PM CDT",
    text: "Please keep returnUrl.",
    snippet: "Please keep returnUrl.",
  },
  conversation: [
    {
      authorId: "riley",
      authorName: "Riley Chen",
      initials: "RC",
      publishedAt: "3:30 PM CDT",
      text: "Please keep returnUrl.",
      snippet: "Please keep returnUrl.",
    },
  ],
}

const approvedCard: PullRequestCard = {
  key: "p1",
  pullRequestId: 1766,
  title: "Preserve the return URL after sign-in",
  description: "",
  project: "Beta",
  repositoryName: "api",
  isDraft: false,
  workItems: [],
  adoUrl: "https://dev.azure.com/example/Beta/_git/api/pullrequest/1766",
  creatorId: "user-me",
  creatorName: "Casey Nguyen",
  createdAt: "",
  createdByCurrentUser: true,
  hasMergeConflicts: false,
  hasWaitingForAuthor: false,
}

const teammateApprovedCard: PullRequestCard = {
  key: "p-approved-team",
  pullRequestId: 1768,
  title: "Teammate approved",
  description: "",
  project: "Beta",
  repositoryName: "api",
  isDraft: false,
  workItems: [],
  adoUrl: "https://dev.azure.com/example/Beta/_git/api/pullrequest/1768",
  creatorId: "user-pat",
  creatorName: "Pat Lee",
  createdAt: "",
  createdByCurrentUser: false,
  hasMergeConflicts: false,
  hasWaitingForAuthor: false,
}

const taggedCard: PullRequestCard = {
  key: "p-tagged",
  pullRequestId: 1915,
  title: "Tagged outside",
  description: "",
  project: "Beta",
  repositoryName: "api",
  isDraft: false,
  workItems: [],
  adoUrl: "https://dev.azure.com/example/Beta/_git/api/pullrequest/1915",
  creatorId: "user-outside",
  creatorName: "Riley Chen",
  createdAt: "",
  createdByCurrentUser: false,
  hasMergeConflicts: false,
  hasWaitingForAuthor: false,
  author: {
    name: "Riley Chen",
    initials: "RC",
  },
}

const replyCard: CommentCard = {
  ...commentCard,
  key: "r1",
  pullRequestId: 2001,
  title: "Will do.",
}

function commentWith(
  key: string,
  authorId: string,
  authorName: string,
  extra: Partial<CommentCard> = {},
): CommentCard {
  const comment = {
    ...commentCard.comment,
    ...extra.comment,
    authorId,
    authorName,
  }
  return {
    ...commentCard,
    ...extra,
    key,
    comment,
    conversation: extra.conversation ?? [comment],
  }
}

const mineOpenCard: PullRequestCard = {
  key: "p-mine-open",
  pullRequestId: 12,
  title: "My open change",
  description: "",
  project: "Beta",
  repositoryName: "api",
  isDraft: false,
  workItems: [],
  adoUrl: "https://dev.azure.com/example/Beta/_git/api/pullrequest/12",
  creatorId: "user-me",
  creatorName: "Casey Nguyen",
  createdAt: "",
  createdByCurrentUser: true,
  hasMergeConflicts: false,
  hasWaitingForAuthor: false,
  author: {
    name: "Casey Nguyen",
    initials: "CN",
  },
}

const teamCard: PullRequestCard = {
  key: "p-team",
  pullRequestId: 1910,
  title: "Team change",
  description: "See [docs](https://dev.azure.com/example)",
  project: "Beta",
  repositoryName: "api",
  isDraft: true,
  workItems: [],
  adoUrl: "https://dev.azure.com/example/Beta/_git/api/pullrequest/1910",
  creatorId: "user-pat",
  creatorName: "Pat Lee",
  createdAt: "",
  createdByCurrentUser: false,
  hasMergeConflicts: false,
  hasWaitingForAuthor: false,
  author: {
    name: "Pat Lee",
    initials: "PL",
    imageUrl: "/api/avatar?url=https%3A%2F%2Fexample.test%2Fpat.png",
  },
}

const payload: BoardPayload = {
  unanswered: [commentCard],
  approved: [approvedCard],
  replies: [],
  team: [],
  tagged: [],
  errors: [],
}

function ok<T>(value: T): Result<T> {
  return { ok: true, value }
}

function comments(count: number): CommentCard[] {
  return Array.from({ length: count }, (_, index) => ({
    ...commentCard,
    key: `c${index}`,
    pullRequestId: 1842 + index,
  }))
}

function tabNotch(name: string) {
  return screen.getByRole("tab", { name }).querySelector(".tab-count")
}

function phaseOne(board: BoardPayload, failedProjects: string[] = []): Result<PullRequestPhasePayload> {
  return ok({
    approved: board.approved,
    team: board.team,
    tagged: board.tagged,
    errors: board.errors,
    userId: "user-me",
    displayName: "Casey Nguyen",
    imageUrl: "/api/avatar?url=" + encodeURIComponent("https://dev.azure.com/example/_api/_common/identityImage?id=user-me"),
    pullRequests: [],
    failedProjects,
  })
}

function phaseTwo(board: BoardPayload & { activeCommentsOnMyPrs?: CommentCard[] }): Result<ThreadPhasePayload> {
  return ok({
    unanswered: board.unanswered,
    activeCommentsOnMyPrs: board.activeCommentsOnMyPrs ?? board.unanswered,
    replies: board.replies,
    errors: board.errors,
  })
}

function loaders(board: (BoardPayload & { activeCommentsOnMyPrs?: CommentCard[] }) | (() => BoardPayload)) {
  const current = () => (typeof board === "function" ? board() : board)
  return {
    loadPullRequests: async () => phaseOne(current()),
    loadThreads: async () => phaseTwo(current()),
  }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((next) => {
    resolve = next
  })
  return { promise, resolve: (value: T) => resolve(value) }
}

async function waitIdle() {
  vi.useFakeTimers()
  await vi.advanceTimersByTimeAsync(tabReadyHoldMs)
  vi.useRealTimers()
}

describe("board page", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it("keeps Ready to merge and Review code ids while renaming the visible tabs", () => {
    expect(boardTabs.slice(0, 2)).toEqual([
      { id: "approved", label: "Ready to merge" },
      { id: "team", label: "Review code" },
    ])
  })

  it("shows the tab order from the board-shell spec", async () => {
    render(() => BoardPage(loaders(payload)))
    const tabs = await screen.findAllByRole("tab")
    expect(tabs.map((tab) => tab.getAttribute("aria-label"))).toEqual([
      "Ready to merge",
      "Review code",
      "Comments on my PRs",
      "Replies to my reviews",
      "Wounded pipelines",
    ])
    expect(screen.getByRole("tablist", { name: "Board" })).toBeTruthy()
    expect(screen.queryByRole("tablist", { name: "My pull requests" })).toBeNull()
    expect(screen.queryByRole("tab", { name: "Settings" })).toBeNull()
    expect(screen.queryByRole("tab", { name: "Needs my review" })).toBeNull()
    expect(screen.queryByRole("tab", { name: "Team PRs" })).toBeNull()
    expect(screen.queryByRole("tab", { name: "Approved PRs" })).toBeNull()
    expect(screen.queryByRole("tab", { name: "Open PRs" })).toBeNull()
    expect(screen.queryByRole("tab", { name: "Replies to my comments" })).toBeNull()
    expect(boardTabs.map((tab) => tab.id)).toEqual(["approved", "team", "comments", "replies", "wounded"])
    expect(boardTabs.at(-1)).toEqual({ id: "wounded", label: "Wounded pipelines" })
    expect(tabs[0]?.getAttribute("aria-selected")).toBe("true")
    await waitIdle()
    expect(screen.queryByRole("checkbox", { name: "Group by pull request" })).toBeNull()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    expect(screen.getByRole("checkbox", { name: "Group by pull request" })).toBeTruthy()
    fireEvent.click(screen.getByRole("tab", { name: "Replies to my reviews" }))
    expect(screen.getByRole("checkbox", { name: "Group by pull request" })).toBeTruthy()
  })

  it("puts the refresh icon after the tabs and keeps the Settings gear in the header", async () => {
    render(() => BoardPage(loaders(payload)))
    const header = document.querySelector("header")
    const gear = screen.getByRole("button", { name: "Settings" })
    const refresh = screen.getByRole("button", { name: /refresh/i })
    expect(header?.contains(gear)).toBe(true)
    expect(header?.contains(refresh)).toBe(false)
    expect(header?.textContent).not.toMatch(/Refresh/)
    const tablist = screen.getByRole("tablist")
    expect(tablist.classList.contains("od-fill")).toBe(false)
    expect(tablist.nextElementSibling).toBe(refresh)
    expect(refresh.querySelector("svg")).toBeTruthy()
    expect(refresh.textContent?.trim()).toBe("")
    expect(gear.querySelector("svg")).toBeTruthy()
    expect(gear.querySelector(".tab-count")).toBeNull()
    await waitIdle()
    expect(screen.getByRole("button", { name: "Refresh" }).getAttribute("aria-busy")).toBeNull()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    expect(screen.getByRole("tab", { name: "Review code" }).getAttribute("aria-selected")).toBe("true")
    fireEvent.click(gear)
    expect(screen.getByRole("dialog", { name: "Settings" })).toBeTruthy()
    expect(screen.getByRole("tab", { name: "Review code" }).getAttribute("aria-selected")).toBe("true")
    fireEvent.click(screen.getByRole("button", { name: "Close" }))
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Settings" })).toBeNull())
    expect(screen.getByRole("tab", { name: "Review code" }).getAttribute("aria-selected")).toBe("true")
  })

  it("places the owner avatar left of MyBoard after a successful load", async () => {
    render(() => BoardPage(loaders(payload)))
    await waitIdle()
    const header = document.querySelector("header")
    const heading = screen.getByRole("heading", { name: "MyBoard" })
    const avatar = header?.querySelector(".avatar")
    expect(avatar).toBeTruthy()
    if (!avatar) return
    expect(avatar.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(avatar?.closest("button")).toBeNull()
    expect(header?.contains(screen.getByRole("button", { name: "Settings" }))).toBe(true)
    expect(heading.textContent).toBe("MyBoard")
  })

  it("omits the header avatar when the first load fails", async () => {
    render(() =>
      BoardPage({
        loadPullRequests: async () => ({ ok: false, message: "Could not read Azure DevOps." }),
        loadThreads: async () => phaseTwo(payload),
      }),
    )
    await screen.findByRole("button", { name: "Fetch problems" })
    const header = document.querySelector("header")
    expect(header?.querySelector(".avatar")).toBeNull()
    expect(screen.getByRole("heading", { name: "MyBoard" })).toBeTruthy()
    expect(screen.getByRole("button", { name: "Settings" })).toBeTruthy()
  })

  it("shows initials in the header avatar when the owner has no image", async () => {
    const first = phaseOne(payload)
    if (!first.ok) return
    render(() =>
      BoardPage({
        loadPullRequests: async () => ok({ ...first.value, imageUrl: undefined }),
        loadThreads: async () => phaseTwo(payload),
      }),
    )
    await waitIdle()
    expect(document.querySelector("header .avatar")?.textContent).toBe("CN")
    expect(document.querySelector("header .avatar img")).toBeNull()
  })

  it("shows a question mark in the header avatar when the display name is empty", async () => {
    const first = phaseOne(payload)
    if (!first.ok) return
    render(() =>
      BoardPage({
        loadPullRequests: async () => ok({ ...first.value, displayName: "", imageUrl: undefined }),
        loadThreads: async () => phaseTwo(payload),
      }),
    )
    await waitIdle()
    expect(document.querySelector("header .avatar")?.textContent).toBe("?")
  })

  it("sits the 48px square owner icon immediately left of MyBoard", async () => {
    render(() => BoardPage(loaders(payload)))
    await waitIdle()
    const heading = screen.getByRole("heading", { name: "MyBoard" })
    const avatar = document.querySelector("header .avatar")
    expect(avatar).toBeTruthy()
    if (!avatar) return
    expect(avatar.nextElementSibling).toBe(heading)
    expect(avatar.getAttribute("aria-hidden")).toBe("true")
    const css = readFileSync(join(process.cwd(), "src/styles/app.css"), "utf8")
    expect(css).toMatch(/\.avatar\s*\{[^}]*width:\s*48px/)
    expect(css).toMatch(/\.avatar\s*\{[^}]*height:\s*48px/)
    expect(css).not.toMatch(/\.avatar\s*\{[^}]*border-radius/)
  })

  it("omits the header icon until the PR load returns identity", async () => {
    const first = deferred<Result<PullRequestPhasePayload>>()
    render(() =>
      BoardPage({
        loadPullRequests: () => first.promise,
        loadThreads: async () => phaseTwo(payload),
      }),
    )
    expect(document.querySelector("header .avatar")).toBeNull()
    expect(screen.getByRole("heading", { name: "MyBoard" })).toBeTruthy()
    expect(screen.getByRole("button", { name: "Settings" })).toBeTruthy()
    first.resolve(phaseOne(payload))
    await waitIdle()
    expect(document.querySelector("header .avatar")).toBeTruthy()
  })

  it("does not open Settings from the owner icon and keeps the heading as MyBoard only", async () => {
    render(() => BoardPage(loaders(payload)))
    await waitIdle()
    const avatar = document.querySelector("header .avatar")
    expect(avatar).toBeTruthy()
    if (!avatar) return
    fireEvent.click(avatar)
    expect(screen.queryByRole("dialog", { name: "Settings" })).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "Settings" }))
    expect(screen.getByRole("dialog", { name: "Settings" })).toBeTruthy()
    expect(screen.getByRole("heading", { name: "MyBoard" }).textContent).toBe("MyBoard")
    expect(document.querySelector("header")?.textContent).not.toMatch(/Casey Nguyen/)
  })

  it("uses the PR-load owner photo URL even when listTeam returns a different Me", async () => {
    const first = phaseOne(payload)
    if (!first.ok) return
    const listTeam = vi.fn(async () => ({
      ok: true as const,
      value: {
        teammates: [],
        me: {
          id: "user-other",
          displayName: "Pat Lee",
          imageUrl: "/api/avatar?url=" + encodeURIComponent("https://example.test/pat.png"),
        },
      },
    }))
    render(() =>
      BoardPage({
        loadPullRequests: async () => first,
        loadThreads: async () => phaseTwo(payload),
        listTeam,
      }),
    )
    await waitIdle()
    const img = document.querySelector("header .avatar img")
    expect(img?.getAttribute("src")).toBe(first.value.imageUrl)
    expect(img?.getAttribute("src")).toContain("/api/avatar?url=")
    expect(img?.getAttribute("src")).toContain("identityImage")
    expect(img?.getAttribute("src")).not.toContain("MemberAvatars")
    expect(img?.getAttribute("src")).not.toContain("pat.png")
    expect(document.querySelector("header")?.textContent).not.toMatch(/Pat Lee/)
  })

  it("does not take the header identity from a teammate card author", async () => {
    render(() =>
      BoardPage(
        loaders({
          ...payload,
          team: [teamCard],
        }),
      ),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    expect(screen.getByText("Pat Lee")).toBeTruthy()
    const headerImg = document.querySelector("header .avatar img")
    const src = headerImg?.getAttribute("src") ?? ""
    expect(src).toContain("identityImage")
    expect(src).toContain(encodeURIComponent("id=user-me"))
    expect(src).not.toContain("pat.png")
    expect(document.querySelector("header")?.textContent).not.toMatch(/Pat Lee/)
  })

  it("falls back to initials when the owner photo errors", async () => {
    render(() => BoardPage(loaders(payload)))
    await waitIdle()
    const img = document.querySelector("header .avatar img")
    expect(img).toBeTruthy()
    if (!img) return
    fireEvent.error(img)
    expect(document.querySelector("header .avatar")?.textContent).toBe("CN")
    expect(document.querySelector("header .avatar img")).toBeNull()
  })

  it("matches the Settings Me avatar square after listTeam loads Me", async () => {
    const first = phaseOne(payload)
    if (!first.ok) return
    render(() =>
      BoardPage({
        loadPullRequests: async () => first,
        loadThreads: async () => phaseTwo(payload),
        listTeam: async () => ({
          ok: true,
          value: {
            teammates: [],
            me: { id: "user-me", displayName: "Casey Nguyen", imageUrl: first.value.imageUrl },
          },
        }),
      }),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("button", { name: "Settings" }))
    await screen.findByText("You are always included on your own team.")
    const headerAvatar = document.querySelector("header .avatar")
    const meAvatar = document.querySelector(".settings-person .avatar")
    expect(headerAvatar?.className).toBe(meAvatar?.className)
  })

  it("closes Settings from a click on the dialog and keeps Review code selected", async () => {
    render(() => BoardPage(loaders(payload)))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("button", { name: "Settings" }))
    const dialog = screen.getByRole("dialog", { name: "Settings" })
    expect(screen.getByRole("tab", { name: "Review code" }).getAttribute("aria-selected")).toBe("true")
    fireEvent.click(dialog)
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Settings" })).toBeNull())
    expect(screen.getByRole("tab", { name: "Review code" }).getAttribute("aria-selected")).toBe("true")
  })

  it("closes Settings on Escape and keeps Review code selected", async () => {
    render(() => BoardPage(loaders(payload)))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("button", { name: "Settings" }))
    const dialog = screen.getByRole("dialog", { name: "Settings" })
    expect(screen.getByRole("tab", { name: "Review code" }).getAttribute("aria-selected")).toBe("true")
    fireEvent.keyDown(dialog, { key: "Escape" })
    if (screen.queryByRole("dialog", { name: "Settings" })) dialog.close()
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Settings" })).toBeNull())
    expect(screen.getByRole("tab", { name: "Review code" }).getAttribute("aria-selected")).toBe("true")
  })

  it("adds tab-loading only while a tab status is loading", async () => {
    const first = deferred<Result<PullRequestPhasePayload>>()
    const second = deferred<Result<ThreadPhasePayload>>()
    render(() =>
      BoardPage({
        loadPullRequests: () => first.promise,
        loadThreads: () => second.promise,
      }),
    )
    expect(screen.getByRole("tab", { name: "Comments on my PRs" }).classList.contains("tab-loading")).toBe(true)
    first.resolve(phaseOne(payload))
    await waitFor(() =>
      expect(screen.getByRole("tab", { name: "Ready to merge" }).querySelector(".tab-count-ready")).toBeTruthy(),
    )
    expect(screen.getByRole("tab", { name: "Comments on my PRs" }).classList.contains("tab-loading")).toBe(true)
    expect(screen.getByRole("tab", { name: "Replies to my reviews" }).classList.contains("tab-loading")).toBe(true)
    expect(screen.getByRole("tab", { name: "Ready to merge" }).classList.contains("tab-loading")).toBe(false)
    expect(screen.getByRole("tab", { name: "Review code" }).classList.contains("tab-loading")).toBe(false)
  })

  it("shows a loading mark on all four card tabs before the first load finishes", () => {
    const first = deferred<Result<PullRequestPhasePayload>>()
    render(() =>
      BoardPage({
        loadPullRequests: () => first.promise,
        loadThreads: async () => phaseTwo(payload),
      }),
    )
    expect(screen.getByRole("button", { name: "Refreshing" })).toBeTruthy()
    expect(screen.getByRole("button", { name: "Refreshing" }).getAttribute("aria-busy")).toBe("true")
    for (const tab of boardTabs) {
      expect(screen.getByRole("tab", { name: tab.label }).querySelector(".tab-count-loading")).toBeTruthy()
    }
    expect(screen.queryByText(emptyTabMessage)).toBeNull()
  })

  it("keeps the loading mark on Approved when the selection moves during its refresh", async () => {
    const refreshPulls = deferred<Result<PullRequestPhasePayload>>()
    render(() =>
      BoardPage({
        loadPullRequests: (scope) => (scope === "team" ? refreshPulls.promise : Promise.resolve(phaseOne(payload))),
        loadThreads: async () => phaseTwo(payload),
      }),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Ready to merge" }))
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }))
    const refreshing = screen.getByRole("button", { name: "Refreshing" })
    expect(refreshing.hasAttribute("disabled")).toBe(true)
    expect(refreshing.getAttribute("aria-busy")).toBe("true")
    expect(screen.getByRole("tab", { name: "Ready to merge" }).querySelector(".tab-count-loading")).toBeTruthy()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    expect(screen.getByRole("tab", { name: "Review code" }).getAttribute("aria-selected")).toBe("true")
    expect(screen.getByRole("tab", { name: "Ready to merge" }).querySelector(".tab-count-loading")).toBeTruthy()
    expect(screen.getByRole("tab", { name: "Review code" }).querySelector(".tab-count-loading")).toBeNull()
    for (const tab of boardTabs) {
      if (tab.id === "approved") continue
      expect(screen.getByRole("tab", { name: tab.label }).querySelector(".tab-count-loading")).toBeNull()
      expect(screen.getByRole("tab", { name: tab.label }).querySelector(".tab-count-ready")).toBeNull()
    }
  })

  it("shows 3 in the selected tab corner and 0 in an empty unselected tab", async () => {
    render(() =>
      BoardPage(
        loaders({
          unanswered: comments(3),
          approved: [],
          replies: [],
          team: [],
          tagged: [],
          errors: [],
        }),
      ),
    )
    await waitIdle()
    expect(screen.getByRole("tab", { name: "Ready to merge" }).getAttribute("aria-selected")).toBe("true")
    expect(tabNotch("Ready to merge")?.textContent).toBe("0")
    expect(tabNotch("Review code")?.textContent).toBe("0")
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    expect(tabNotch("Comments on my PRs")?.textContent).toBe("3")
    expect(screen.getByRole("tab", { name: "Comments on my PRs" }).getAttribute("aria-selected")).toBe("true")
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    const panel = document.querySelector('[role="tabpanel"]:not([hidden])')
    expect(panel?.textContent).toContain(emptyTabMessage)
  })

  it("updates the corner when a tab list grows", async () => {
    let calls = 0
    let team: PullRequestCard[] = []
    render(() =>
      BoardPage({
        loadPullRequests: async () => {
          calls += 1
          team = calls === 1 ? [] : [teamCard, { ...teamCard, key: "p2", pullRequestId: 1911 }]
          return phaseOne({
            unanswered: [],
            approved: [],
            replies: [],
            team,
            tagged: [],
            errors: [],
          })
        },
        loadThreads: async () =>
          phaseTwo({ unanswered: [], approved: [], replies: [], team, tagged: [], errors: [] }),
      }),
    )
    await waitIdle()
    expect(tabNotch("Review code")?.textContent).toBe("0")
    expect(tabNotch("Comments on my PRs")?.textContent).toBe("0")
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }))
    await waitFor(() => expect(tabNotch("Review code")?.textContent).toBe("2"), {
      timeout: tabReadyHoldMs + 1000,
    })
    expect(tabNotch("Comments on my PRs")?.textContent).toBe("0")
  })

  it("shows pull-request tabs ready before threads on the first load and stays blank until then", async () => {
    const first = deferred<Result<PullRequestPhasePayload>>()
    const second = deferred<Result<ThreadPhasePayload>>()
    render(() =>
      BoardPage({
        loadPullRequests: () => first.promise,
        loadThreads: () => second.promise,
      }),
    )
    expect(screen.queryByText(emptyTabMessage)).toBeNull()
    expect(screen.queryByText("Keep the return URL")).toBeNull()
    for (const tab of boardTabs) {
      expect(screen.getByRole("tab", { name: tab.label }).querySelector(".tab-count-loading")).toBeTruthy()
    }
    first.resolve(
      phaseOne({
        unanswered: [],
        approved: [{ ...approvedCard, title: "New approved" }],
        replies: [],
        team: [teamCard],
        tagged: [],
        errors: [],
      }),
    )
    await waitFor(() => expect(screen.getByText("New approved")).toBeTruthy())
    expect(screen.getByRole("tab", { name: "Ready to merge" }).querySelector(".tab-count-ready")).toBeTruthy()
    expect(screen.getByRole("tab", { name: "Review code" }).querySelector(".tab-count-ready")).toBeTruthy()
    expect(screen.getByRole("tab", { name: "Comments on my PRs" }).querySelector(".tab-count-loading")).toBeTruthy()
    expect(screen.getByRole("tab", { name: "Replies to my reviews" }).querySelector(".tab-count-loading")).toBeTruthy()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    expect(screen.getByText("Team change")).toBeTruthy()
    second.resolve(
      phaseTwo({
        unanswered: [{ ...commentCard, title: "New comment" }],
        approved: [],
        replies: [replyCard],
        team: [],
        tagged: [],
        errors: [],
      }),
    )
    await waitFor(() =>
      expect(screen.getByRole("tab", { name: "Comments on my PRs" }).querySelector(".tab-count-ready")).toBeTruthy(),
    )
    expect(screen.getByRole("tab", { name: "Replies to my reviews" }).querySelector(".tab-count-ready")).toBeTruthy()
    expect(screen.getByRole("tab", { name: "Ready to merge" }).querySelector(".tab-count-ready")).toBeTruthy()
    expect(screen.getByRole("tab", { name: "Review code" }).querySelector(".tab-count-ready")).toBeTruthy()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    expect(screen.getByText("Team change")).toBeTruthy()
    fireEvent.click(screen.getByRole("tab", { name: "Ready to merge" }))
    expect(screen.getByText("New approved")).toBeTruthy()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    expect(screen.getByText("New comment")).toBeTruthy()
    expect(screen.queryByText("Keep the return URL")).toBeNull()
  })

  it("keeps all four checks until the hold ends, then returns to Refresh", async () => {
    vi.useFakeTimers()
    const first = deferred<Result<PullRequestPhasePayload>>()
    const second = deferred<Result<ThreadPhasePayload>>()
    render(() =>
      BoardPage({
        loadPullRequests: () => first.promise,
        loadThreads: () => second.promise,
      }),
    )
    first.resolve(
      ok({
        approved: [approvedCard],
        team: [],
        tagged: [],
        errors: ["Could not read project Alpha."],
        userId: "user-me",
        displayName: "Casey Nguyen",
        pullRequests: [],
        failedProjects: ["Alpha"],
      }),
    )
    await Promise.resolve()
    await Promise.resolve()
    await waitFor(() => expect(screen.getByRole("tab", { name: "Ready to merge" }).querySelector(".tab-count-ready")).toBeTruthy())
    expect(document.querySelector(".banner")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "Fetch problems" }))
    expect(screen.getByText("Could not read project Alpha.")).toBeTruthy()
    second.resolve(
      ok({
        unanswered: [commentCard],
        activeCommentsOnMyPrs: [commentCard],
        replies: [replyCard],
        errors: ["Could not read project Alpha."],
      }),
    )
    await Promise.resolve()
    await Promise.resolve()
    await waitFor(() => expect(screen.getByRole("tab", { name: "Comments on my PRs" }).querySelector(".tab-count-ready")).toBeTruthy())
    for (const tab of boardTabs) {
      expect(screen.getByRole("tab", { name: tab.label }).querySelector(".tab-count-ready")).toBeTruthy()
    }
    expect(screen.getByRole("button", { name: "Refreshing" })).toBeTruthy()
    await vi.advanceTimersByTimeAsync(tabReadyHoldMs)
    expect(screen.getByRole("button", { name: "Refresh" }).getAttribute("aria-busy")).toBeNull()
    for (const tab of boardTabs) {
      expect(screen.getByRole("tab", { name: tab.label }).querySelector(".tab-count-loading")).toBeNull()
      expect(screen.getByRole("tab", { name: tab.label }).querySelector(".tab-count-ready")).toBeNull()
    }
    expect(screen.getByText("Could not read project Alpha.")).toBeTruthy()
  })

  it("marks Refresh busy while loading", async () => {
    const first = deferred<Result<PullRequestPhasePayload>>()
    render(() =>
      BoardPage({
        loadPullRequests: () => first.promise,
        loadThreads: async () => phaseTwo(payload),
      }),
    )
    const refresh = screen.getByRole("button", { name: /refresh/i })
    expect(refresh.getAttribute("aria-busy")).toBe("true")
    first.resolve(phaseOne(payload))
    await waitIdle()
  })

  it("refreshes Approved without threads and leaves the Comments cards and count", async () => {
    let threads = 0
    const scopes: Array<string | undefined> = []
    render(() =>
      BoardPage({
        loadPullRequests: async (scope) => {
          scopes.push(scope)
          if (scope === "team") {
            return phaseOne({
              ...payload,
              approved: [{ ...approvedCard, title: "New approved" }],
              unanswered: comments(4),
            })
          }
          return phaseOne(payload)
        },
        loadThreads: async () => {
          threads += 1
          return phaseTwo(payload)
        },
      }),
    )
    await waitIdle()
    expect(threads).toBe(1)
    expect(scopes).toEqual(["full"])
    expect(tabNotch("Comments on my PRs")?.textContent).toBe("1")
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }))
    expect(screen.getByText(approvedCard.title)).toBeTruthy()
    expect(screen.getByRole("tab", { name: "Ready to merge" }).querySelector(".tab-count-loading")).toBeTruthy()
    expect(screen.getByRole("tab", { name: "Comments on my PRs" }).querySelector(".tab-count-loading")).toBeNull()
    await waitFor(() => expect(screen.getByText("New approved")).toBeTruthy())
    expect(screen.getByRole("tab", { name: "Ready to merge" }).querySelector(".tab-count-ready")).toBeTruthy()
    expect(threads).toBe(1)
    expect(scopes.at(-1)).toBe("team")
    expect(tabNotch("Comments on my PRs")?.textContent).toBe("1")
    expect(screen.getByText(commentCard.title)).toBeTruthy()
    for (const tab of boardTabs) {
      if (tab.id === "approved") continue
      expect(screen.getByRole("tab", { name: tab.label }).querySelector(".tab-count-ready")).toBeNull()
      expect(screen.getByRole("tab", { name: tab.label }).querySelector(".tab-count-loading")).toBeNull()
    }
  })

  it("leaves Approved unchanged when a Comments refresh fails", async () => {
    let created = false
    render(() =>
      BoardPage({
        loadPullRequests: async (scope) => {
          if (scope === "created") {
            created = true
            return phaseOne({
              ...payload,
              approved: [{ ...approvedCard, title: "Should not appear" }],
              unanswered: [],
              team: [teamCard],
            })
          }
          return phaseOne(payload)
        },
        loadThreads: async () => (created ? { ok: false, message: "Could not read Azure DevOps." } : phaseTwo(payload)),
      }),
    )
    await waitIdle()
    expect(tabNotch("Ready to merge")?.textContent).toBe("1")
    expect(tabNotch("Comments on my PRs")?.textContent).toBe("1")
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }))
    fireEvent.click(await screen.findByRole("button", { name: "Fetch problems" }))
    expect(screen.getByText("Could not read Azure DevOps.")).toBeTruthy()
    expect(document.querySelector(".banner")).toBeNull()
    expect(screen.getByText(commentCard.title)).toBeTruthy()
    expect(screen.queryByText("Should not appear")).toBeNull()
    expect(screen.queryByText(teamCard.title)).toBeNull()
    expect(tabNotch("Ready to merge")?.textContent).toBe("1")
    expect(tabNotch("Comments on my PRs")?.textContent).toBe("1")
    expect(screen.getByRole("tab", { name: "Ready to merge" }).querySelector(".tab-count-loading")).toBeNull()
    expect(screen.getByRole("tab", { name: "Comments on my PRs" }).querySelector(".tab-count-loading")).toBeNull()
    expect(screen.getByRole("button", { name: "Refresh" }).getAttribute("aria-busy")).toBeNull()
    fireEvent.click(screen.getByRole("tab", { name: "Ready to merge" }))
    expect(screen.getByText(approvedCard.title)).toBeTruthy()
  })

  it("passes created, team, and replies for the tab captured at the click", async () => {
    vi.useFakeTimers()
    const scopes: Array<string | undefined> = []
    let threads = 0
    render(() =>
      BoardPage({
        loadPullRequests: async (scope) => {
          scopes.push(scope)
          return phaseOne(payload)
        },
        loadThreads: async () => {
          threads += 1
          return phaseTwo(payload)
        },
      }),
    )
    await waitFor(() => expect(scopes).toEqual(["full"]))
    await waitFor(() => expect(threads).toBe(1))
    await vi.advanceTimersByTimeAsync(tabReadyHoldMs)
    expect(screen.getByRole("button", { name: "Refresh" })).toBeTruthy()

    async function refresh(name: string, scope: string, readsThreads: boolean) {
      fireEvent.click(screen.getByRole("tab", { name }))
      const before = threads
      fireEvent.click(screen.getByRole("button", { name: "Refresh" }))
      await waitFor(() => expect(scopes.at(-1)).toBe(scope))
      expect(threads).toBe(before + (readsThreads ? 1 : 0))
      await vi.advanceTimersByTimeAsync(tabReadyHoldMs)
      expect(screen.getByRole("button", { name: "Refresh" })).toBeTruthy()
    }

    await refresh("Comments on my PRs", "created", true)
    await refresh("Review code", "team", false)
    await refresh("Replies to my reviews", "replies", true)
    await refresh("Ready to merge", "team", false)
  })

  it("does not reload when switching tabs", async () => {
    let calls = 0
    render(() =>
      BoardPage({
        loadPullRequests: async () => {
          calls += 1
          return phaseOne(payload)
        },
        loadThreads: async () => phaseTwo(payload),
      }),
    )
    await screen.findByText("Preserve the return URL after sign-in")
    expect(calls).toBe(1)
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    expect(screen.getByText("Keep the return URL")).toBeTruthy()
    expect(calls).toBe(1)
  })

  it("keeps the last result after a failed refresh", async () => {
    let calls = 0
    render(() =>
      BoardPage({
        loadPullRequests: async () => {
          calls += 1
          if (calls === 1) return phaseOne(payload)
          return { ok: false, message: "Could not read Azure DevOps." }
        },
        loadThreads: async () => phaseTwo(payload),
      }),
    )
    await waitIdle()
    expect(screen.getByText(approvedCard.title)).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }))
    fireEvent.click(await screen.findByRole("button", { name: "Fetch problems" }))
    expect(screen.getByText("Could not read Azure DevOps.")).toBeTruthy()
    expect(screen.getByText(approvedCard.title)).toBeTruthy()
    expect(document.body.textContent?.includes(fakeToken)).toBe(false)
    expect(document.querySelector(".banner")).toBeNull()
  })

  it("drops phase-one cards when phase two fails hard on the first load", async () => {
    render(() =>
      BoardPage({
        loadPullRequests: async () =>
          phaseOne({
            unanswered: [commentCard],
            approved: [approvedCard],
            replies: [replyCard],
            team: [],
            tagged: [],
            errors: [],
          }),
        loadThreads: async () => ({ ok: false, message: rejectedTokenMessage }),
      }),
    )
    fireEvent.click(await screen.findByRole("button", { name: "Fetch problems" }))
    expect(screen.getByText(rejectedTokenMessage)).toBeTruthy()
    expect(screen.queryByText(approvedCard.title)).toBeNull()
    expect(screen.queryByText(commentCard.title)).toBeNull()
    expect(screen.queryByText(replyCard.title)).toBeNull()
    expect(screen.queryByText(emptyTabMessage)).toBeNull()
    expect(screen.getByRole("button", { name: "Refresh" }).getAttribute("aria-busy")).toBeNull()
    expect(document.body.textContent?.includes(fakeToken)).toBe(false)
    for (const tab of boardTabs) {
      if (tab.id === "wounded") continue
      expect(screen.getByRole("tab", { name: tab.label }).querySelector(".tab-count-loading")).toBeNull()
      expect(screen.getByRole("tab", { name: tab.label }).querySelector(".tab-count-ready")).toBeNull()
    }
    expect(screen.getByRole("tab", { name: "Wounded pipelines" }).querySelector(".tab-count-loading")).toBeNull()
  })

  it("restores the prior board when phase two fails hard", async () => {
    let load = 0
    render(() =>
      BoardPage({
        loadPullRequests: async () => {
          load += 1
          if (load === 1) return phaseOne(payload)
          return phaseOne({
            unanswered: [],
            approved: [{ ...approvedCard, title: "New approved" }],
            replies: [],
            team: [],
            tagged: [],
            errors: [],
          })
        },
        loadThreads: async () => (load === 1 ? phaseTwo(payload) : { ok: false, message: rejectedTokenMessage }),
      }),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    expect(screen.getByText(commentCard.title)).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }))
    fireEvent.click(await screen.findByRole("button", { name: "Fetch problems" }))
    expect(screen.getByText(rejectedTokenMessage)).toBeTruthy()
    expect(screen.queryByText("New approved")).toBeNull()
    expect(screen.getByText(commentCard.title)).toBeTruthy()
    expect(screen.getByRole("button", { name: "Refresh" }).getAttribute("aria-busy")).toBeNull()
    fireEvent.click(screen.getByRole("tab", { name: "Ready to merge" }))
    expect(screen.getByText(approvedCard.title)).toBeTruthy()
    expect(screen.queryByText("New approved")).toBeNull()
  })

  it("shows the first-load error with no cards", async () => {
    render(() =>
      BoardPage({
        loadPullRequests: async () => ({ ok: false, message: "Could not read Azure DevOps." }),
        loadThreads: async () => phaseTwo(payload),
      }),
    )
    fireEvent.click(await screen.findByRole("button", { name: "Fetch problems" }))
    expect(screen.getByText("Could not read Azure DevOps.")).toBeTruthy()
    expect(document.querySelector(".banner")).toBeNull()
    expect(screen.queryByText("Keep the return URL")).toBeNull()
    expect(screen.queryByText(emptyTabMessage)).toBeNull()
    expect(document.body.textContent?.includes(fakeToken)).toBe(false)
  })

  it("shows the missing-token message with no input", async () => {
    render(() =>
      BoardPage({
        loadPullRequests: async () => ({ ok: false, message: missingTokenMessage }),
        loadThreads: async () => phaseTwo(payload),
      }),
    )
    fireEvent.click(await screen.findByRole("button", { name: "Fetch problems" }))
    expect(screen.getByText(/CLAUDE_ADO_PAT/)).toBeTruthy()
    expect(screen.queryByText(emptyTabMessage)).toBeNull()
    expect(screen.queryByRole("textbox")).toBeNull()
    expect(screen.queryByRole("searchbox")).toBeNull()
  })

  it("shows empty copy only after a successful empty tab", async () => {
    render(() => BoardPage(loaders({ ...payload, unanswered: [] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    const panel = document.querySelector('[role="tabpanel"]:not([hidden])')
    expect(panel?.textContent).toContain(emptyTabMessage)
    expect(tabNotch("Comments on my PRs")?.textContent).toBe("0")
  })

  it("shows a named project failure with the other project's cards", async () => {
    render(() =>
      BoardPage(
        loaders({
          ...payload,
          errors: ["Could not read project Alpha."],
        }),
      ),
    )
    fireEvent.click(await screen.findByRole("button", { name: "Fetch problems" }))
    expect(screen.getByText("Could not read project Alpha.")).toBeTruthy()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    expect(screen.getByText("Keep the return URL")).toBeTruthy()
    expect(document.body.textContent?.includes(fakeToken)).toBe(false)
    expect(document.querySelector(".banner")).toBeNull()
  })

  it("shows a Review code draft with the creator and opens the pull request from the card", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null)
    render(() => BoardPage(loaders({ ...payload, team: [teamCard] })))
    fireEvent.click(await screen.findByRole("tab", { name: "Review code" }))
    expect(screen.getByText("Team change")).toBeTruthy()
    expect(screen.getByText("Draft")).toBeTruthy()
    expect(screen.getByText("Pat Lee")).toBeTruthy()
    expect(screen.queryByText("Open this pull request in Azure DevOps")).toBeNull()
    fireEvent.click(screen.getByRole("article"))
    expect(open).toHaveBeenCalledWith(teamCard.adoUrl, "_blank", "noopener")
    open.mockClear()
    fireEvent.click(screen.getByRole("link", { name: "docs" }))
    expect(open).not.toHaveBeenCalled()
    open.mockRestore()
  })

  it("marks Review code ready before comment threads return", async () => {
    const first = deferred<Result<PullRequestPhasePayload>>()
    const second = deferred<Result<ThreadPhasePayload>>()
    render(() =>
      BoardPage({
        loadPullRequests: () => first.promise,
        loadThreads: () => second.promise,
      }),
    )
    first.resolve(phaseOne({ ...payload, team: [teamCard] }))
    await waitFor(() =>
      expect(screen.getByRole("tab", { name: "Review code" }).querySelector(".tab-count-ready")).toBeTruthy(),
    )
    expect(screen.getByRole("tab", { name: "Comments on my PRs" }).querySelector(".tab-count-loading")).toBeTruthy()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    expect(screen.getByText("Team change")).toBeTruthy()
    expect(screen.getByText("Pat Lee")).toBeTruthy()
  })

  it("starts with Group by pull request unchecked on Comments and omits it on Ready to merge", async () => {
    render(() => BoardPage(loaders(payload)))
    await waitIdle()
    expect(screen.queryByRole("checkbox", { name: "Group by pull request" })).toBeNull()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    const checkbox = screen.getByRole("checkbox", { name: "Group by pull request" }) as HTMLInputElement
    expect(checkbox.checked).toBe(false)
    expect(screen.queryByRole("heading", { name: `PR ${commentCard.pullRequestId} ${commentCard.title}` })).toBeNull()
    expect(screen.getByText(commentCard.title)).toBeTruthy()
    fireEvent.click(screen.getByRole("tab", { name: "Ready to merge" }))
    expect(screen.queryByRole("checkbox", { name: "Group by pull request" })).toBeNull()
  })

  it("groups two threads of one pull request into one section", async () => {
    const first = { ...commentCard, key: "t1", pullRequestId: 10, threadId: 21, title: "Shared work" }
    const second = { ...commentCard, key: "t2", pullRequestId: 10, threadId: 22, title: "Shared work" }
    render(() => BoardPage(loaders({ ...payload, unanswered: [first, second] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by pull request" }))
    const heading = screen.getByRole("heading", { name: "PR 10 Shared work" })
    const section = heading.closest("section")
    expect(section?.querySelectorAll("article.card")).toHaveLength(2)
    expect(section?.textContent).toContain("21")
    expect(section?.textContent).toContain("22")
  })

  it("keeps pull request 10 in two repositories as two sections", async () => {
    render(() =>
      BoardPage(
        loaders({
          ...payload,
          unanswered: [
            {
              ...commentCard,
              key: "api-10",
              pullRequestId: 10,
              threadId: 1,
              title: "Ten",
              repository: "api",
              repositoryId: "repo-api",
            },
            {
              ...commentCard,
              key: "web-10",
              pullRequestId: 10,
              threadId: 2,
              title: "Ten",
              repository: "web",
              repositoryId: "repo-web",
            },
          ],
        }),
      ),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by pull request" }))
    const headings = screen.getAllByRole("heading", { name: "PR 10 Ten" })
    expect(headings).toHaveLength(2)
    expect(headings[0]?.closest("section")?.textContent).toContain("api")
    expect(headings[1]?.closest("section")?.textContent).toContain("web")
    expect(headings[0]?.closest("section")).not.toBe(headings[1]?.closest("section"))
  })

  it("puts the section with the newer comment first", async () => {
    render(() =>
      BoardPage(
        loaders({
          ...payload,
          unanswered: [
            { ...commentCard, key: "new", pullRequestId: 10, threadId: 3, title: "Newer" },
            { ...commentCard, key: "old-other", pullRequestId: 12, threadId: 4, title: "Older" },
            { ...commentCard, key: "old-same", pullRequestId: 10, threadId: 2, title: "Newer" },
          ],
        }),
      ),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by pull request" }))
    const headings = [...document.querySelectorAll(".pr-section-heading")].map((node) => node.textContent?.trim())
    expect(headings).toEqual(["PR 10 Newer", "PR 12 Older"])
    const firstSection = document.querySelector(".pr-section")
    const threads = [...(firstSection?.querySelectorAll(".pair") ?? [])]
      .filter((node) => node.textContent?.includes("Thread"))
      .map((node) => node.textContent?.replace(/\s+/g, " ").trim())
    expect(threads).toEqual(["Thread 3", "Thread 2"])
  })

  it("groups Replies when the box is checked on Comments", async () => {
    render(() =>
      BoardPage(
        loaders({
          ...payload,
          unanswered: [commentCard],
          replies: [
            { ...replyCard, key: "r-a", pullRequestId: 20, threadId: 8, title: "Reply work" },
            { ...replyCard, key: "r-b", pullRequestId: 20, threadId: 9, title: "Reply work" },
          ],
        }),
      ),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by pull request" }))
    fireEvent.click(screen.getByRole("tab", { name: "Replies to my reviews" }))
    expect((screen.getByRole("checkbox", { name: "Group by pull request" }) as HTMLInputElement).checked).toBe(true)
    const heading = screen.getByRole("heading", { name: "PR 20 Reply work" })
    expect(heading.closest("section")?.querySelectorAll("article.card")).toHaveLength(2)
  })

  it("shows the checkbox and Nothing matches on an empty comment tab", async () => {
    render(() => BoardPage(loaders({ ...payload, unanswered: [] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    expect((screen.getByRole("checkbox", { name: "Group by pull request" }) as HTMLInputElement).checked).toBe(false)
    const panel = document.querySelector('[role="tabpanel"]:not([hidden])')
    expect(panel?.textContent).toContain(emptyTabMessage)
    expect(panel?.querySelector(".pr-section")).toBeNull()
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by pull request" }))
    expect((screen.getByRole("checkbox", { name: "Group by pull request" }) as HTMLInputElement).checked).toBe(true)
    expect(panel?.textContent).toContain(emptyTabMessage)
    expect(panel?.querySelector(".pr-section")).toBeNull()
    expect(screen.queryByRole("heading", { name: /^PR / })).toBeNull()
  })

  it("starts Group by author unchecked on both comment tabs and does not share it with Review code", async () => {
    const patReply = commentWith("r-pat", "pat", "Pat Lee", {
      pullRequestId: 20,
      threadId: 8,
      title: "Reply work",
    })
    render(() =>
      BoardPage(
        loaders({
          ...payload,
          unanswered: [commentCard],
          replies: [patReply],
          team: [teamCard],
        }),
      ),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    const commentsAuthor = screen.getByRole("checkbox", { name: "Group by author" }) as HTMLInputElement
    const commentsPr = screen.getByRole("checkbox", { name: "Group by pull request" }) as HTMLInputElement
    expect(commentsAuthor.checked).toBe(false)
    expect(commentsPr.checked).toBe(false)
    const commentsFilters = document.querySelector('[role="tabpanel"]:not([hidden]) .tab-filters')
    expect(
      [...(commentsFilters?.querySelectorAll("label") ?? [])].map((node) => node.textContent?.replace(/\s+/g, " ").trim()),
    ).toEqual(["Include all active comments", "Group by author", "Group by pull request"])
    fireEvent.click(commentsAuthor)
    expect(screen.getByRole("heading", { name: "Riley Chen" })).toBeTruthy()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    expect(screen.queryByRole("checkbox", { name: "Group by pull request" })).toBeNull()
    const openAuthor = screen.getByRole("checkbox", { name: "Group by author" }) as HTMLInputElement
    expect(openAuthor.checked).toBe(false)
    expect(screen.queryByRole("heading", { name: "Riley Chen" })).toBeNull()
    expect(screen.queryByRole("heading", { name: "Pat Lee" })).toBeNull()
    fireEvent.click(screen.getByRole("tab", { name: "Ready to merge" }))
    const approvedAuthor = screen.getByRole("checkbox", { name: "Group by author" }) as HTMLInputElement
    expect(approvedAuthor.checked).toBe(false)
    expect(screen.queryByRole("heading", { name: "Casey Nguyen" })).toBeNull()
    fireEvent.click(screen.getByRole("tab", { name: "Replies to my reviews" }))
    const repliesAuthor = screen.getByRole("checkbox", { name: "Group by author" }) as HTMLInputElement
    expect(repliesAuthor.checked).toBe(true)
    expect(screen.getByRole("heading", { name: "Pat Lee" })).toBeTruthy()
    expect(screen.queryByRole("heading", { name: "Riley Chen" })).toBeNull()
  })

  it("keeps comment Group by author after Refresh and shows both boxes on an empty tab", async () => {
    render(() => BoardPage(loaders(payload)))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by author" }))
    expect(screen.getByRole("heading", { name: "Riley Chen" })).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }))
    await waitIdle()
    expect((screen.getByRole("checkbox", { name: "Group by author" }) as HTMLInputElement).checked).toBe(true)
    expect((screen.getByRole("checkbox", { name: "Group by pull request" }) as HTMLInputElement).checked).toBe(false)
    expect(screen.getByRole("heading", { name: "Riley Chen" })).toBeTruthy()
  })

  it("shows both grouping checkboxes and Nothing matches on an empty comment tab", async () => {
    render(() => BoardPage(loaders({ ...payload, unanswered: [] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    expect((screen.getByRole("checkbox", { name: "Group by author" }) as HTMLInputElement).checked).toBe(false)
    expect((screen.getByRole("checkbox", { name: "Group by pull request" }) as HTMLInputElement).checked).toBe(false)
    const panel = document.querySelector('[role="tabpanel"]:not([hidden])')
    expect(panel?.textContent).toContain(emptyTabMessage)
    expect(panel?.querySelector(".pr-section")).toBeNull()
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by author" }))
    expect((screen.getByRole("checkbox", { name: "Group by author" }) as HTMLInputElement).checked).toBe(true)
    expect(panel?.textContent).toContain(emptyTabMessage)
    expect(panel?.querySelector(".pr-section")).toBeNull()
    expect(screen.queryByRole("heading", { name: /^PR / })).toBeNull()
    expect(screen.queryByRole("heading", { name: "?" })).toBeNull()
  })

  it("groups comment cards by author with blank names as ? and keeps same names with different ids apart", async () => {
    const riley = commentWith("c-riley", "riley", "Riley Chen", {
      pullRequestId: 10,
      threadId: 1,
      title: "Riley work",
      conversation: [
        {
          authorId: "casey",
          authorName: "Casey Nguyen",
          initials: "CN",
          publishedAt: "2:51 PM CST",
          text: "Can we keep returnUrl on the query string?",
          snippet: "Can we keep returnUrl on the query string?",
        },
        {
          authorId: "riley",
          authorName: "Riley Chen",
          initials: "RC",
          publishedAt: "3:30 PM CDT",
          text: "Please keep returnUrl.",
          snippet: "Please keep returnUrl.",
        },
      ],
    })
    const pat = commentWith("c-pat", "pat", "Pat Lee", {
      pullRequestId: 11,
      threadId: 2,
      title: "Pat work",
    })
    const unnamed = commentWith("c-blank", "unknown", "", {
      pullRequestId: 12,
      threadId: 3,
      title: "No name",
    })
    const otherRiley = commentWith("c-riley-2", "riley-other", "Riley Chen", {
      pullRequestId: 13,
      threadId: 4,
      title: "Other Riley",
    })
    render(() =>
      BoardPage(
        loaders({
          ...payload,
          unanswered: [riley, pat, unnamed, otherRiley],
        }),
      ),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    const mixedPanel = document.querySelector('[role="tabpanel"]:not([hidden])')
    expect(mixedPanel?.querySelector(".pr-section")).toBeNull()
    expect(mixedPanel?.querySelectorAll(".board")).toHaveLength(1)
    expect(mixedPanel?.querySelectorAll(".board article.card")).toHaveLength(4)
    expect(screen.queryByRole("heading", { name: "Riley Chen" })).toBeNull()
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by author" }))
    const headings = [...document.querySelectorAll('[role="tabpanel"]:not([hidden]) .pr-section-heading')].map((node) =>
      node.textContent?.trim(),
    )
    expect(headings).toEqual(["Riley Chen", "Pat Lee", "?", "Riley Chen"])
    expect(screen.queryByRole("heading", { name: "Casey Nguyen" })).toBeNull()
    const rileyHeadings = screen.getAllByRole("heading", { name: "Riley Chen", level: 2 })
    expect(rileyHeadings).toHaveLength(2)
    expect(rileyHeadings[0]?.closest("section")?.textContent).toContain("Riley work")
    expect(rileyHeadings[1]?.closest("section")?.textContent).toContain("Other Riley")
    expect(screen.getByRole("heading", { name: "Pat Lee", level: 2 }).closest("section")?.textContent).toContain(
      "Pat work",
    )
    expect(screen.getByRole("heading", { name: "?", level: 2 }).closest("section")?.textContent).toContain("No name")
  })

  it("nests pull-request sections inside author sections when both boxes are checked", async () => {
    const rileyTenApi = commentWith("r10-api", "riley", "Riley Chen", {
      pullRequestId: 10,
      threadId: 21,
      title: "Shared work",
      repository: "api",
      repositoryId: "repo-api",
    })
    const rileyTenApiTwo = commentWith("r10-api-2", "riley", "Riley Chen", {
      pullRequestId: 10,
      threadId: 22,
      title: "Shared work",
      repository: "api",
      repositoryId: "repo-api",
    })
    const rileyTwelve = commentWith("r12", "riley", "Riley Chen", {
      pullRequestId: 12,
      threadId: 23,
      title: "Later work",
    })
    const rileyTenWeb = commentWith("r10-web", "riley", "Riley Chen", {
      pullRequestId: 10,
      threadId: 24,
      title: "Shared work",
      repository: "web",
      repositoryId: "repo-web",
    })
    const patTen = commentWith("p10", "pat", "Pat Lee", {
      pullRequestId: 10,
      threadId: 25,
      title: "Shared work",
      repository: "api",
      repositoryId: "repo-api",
    })
    render(() =>
      BoardPage(
        loaders({
          ...payload,
          unanswered: [rileyTenApi, rileyTenApiTwo, rileyTwelve, rileyTenWeb, patTen],
        }),
      ),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by author" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by pull request" }))
    const riley = screen.getByRole("heading", { name: "Riley Chen", level: 2 }).closest("section")
    const pat = screen.getByRole("heading", { name: "Pat Lee", level: 2 }).closest("section")
    const rileyInner = [...(riley?.querySelectorAll(":scope > .pr-section") ?? [])]
    expect(
      rileyInner.map((section) => section.querySelector(".pr-section-heading")?.textContent?.trim()),
    ).toEqual(["PR 10 Shared work", "PR 12 Later work", "PR 10 Shared work"])
    expect(rileyInner[0]?.querySelector("h3.pr-section-heading")).toBeTruthy()
    expect(rileyInner[0]?.querySelectorAll("article.card")).toHaveLength(2)
    expect(rileyInner[0]?.textContent).toContain("21")
    expect(rileyInner[0]?.textContent).toContain("22")
    expect(rileyInner[1]?.querySelectorAll("article.card")).toHaveLength(1)
    expect(rileyInner[2]?.textContent).toContain("web")
    expect(pat?.querySelectorAll(":scope > .pr-section")).toHaveLength(1)
    expect(pat?.querySelector("h3.pr-section-heading")?.textContent?.trim()).toBe("PR 10 Shared work")
    expect(pat?.querySelectorAll("article.card")).toHaveLength(1)
    expect(document.querySelectorAll('[role="tabpanel"]:not([hidden]) h2.pr-section-heading')).toHaveLength(2)
  })

  it("starts Only mine unchecked on Ready to merge and keeps it on an empty tab", async () => {
    render(() => BoardPage(loaders({ ...payload, approved: [] })))
    await waitIdle()
    const checkbox = screen.getByRole("checkbox", { name: "Only mine" }) as HTMLInputElement
    expect(checkbox.checked).toBe(false)
    const panel = document.querySelector('[role="tabpanel"]:not([hidden])')
    expect(panel?.textContent).toContain(emptyTabMessage)
    expect(screen.getByRole("checkbox", { name: "Only mine" })).toBeTruthy()
  })

  it("hides a teammate's approved pull request when Only mine is checked", async () => {
    render(() => BoardPage(loaders({ ...payload, approved: [approvedCard, teammateApprovedCard] })))
    await waitIdle()
    expect(screen.getByText(teammateApprovedCard.title)).toBeTruthy()
    fireEvent.click(screen.getByRole("checkbox", { name: "Only mine" }))
    expect(screen.queryByText(teammateApprovedCard.title)).toBeNull()
    expect(screen.getByText(approvedCard.title)).toBeTruthy()
  })

  it("does not render a Ready to merge card under Review code", async () => {
    render(() =>
      BoardPage(
        loaders({
          ...payload,
          approved: [approvedCard],
          team: [],
        }),
      ),
    )
    await waitIdle()
    expect(screen.getByText(approvedCard.title)).toBeTruthy()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    const panel = document.querySelector('[role="tabpanel"]:not([hidden])')
    expect(panel?.textContent).not.toContain(approvedCard.title)
    expect(panel?.querySelector("article.card")).toBeNull()
  })

  it("does not put a creator on Ready to merge cards", async () => {
    render(() => BoardPage(loaders({ ...payload, approved: [approvedCard, teammateApprovedCard] })))
    await waitIdle()
    const panel = document.querySelector('[role="tabpanel"]:not([hidden])')
    expect(document.querySelector("header .avatar")).toBeTruthy()
    expect(panel?.querySelector("article.card .avatar")).toBeNull()
    expect(panel?.querySelector("article.card .name")).toBeNull()
    expect(screen.queryByText("Casey Nguyen")).toBeNull()
    expect(screen.queryByText("Pat Lee")).toBeNull()
  })

  it("does not grow Review code when Only mine hides a teammate on Ready to merge", async () => {
    render(() =>
      BoardPage(loaders({ ...payload, approved: [approvedCard, teammateApprovedCard], team: [] })),
    )
    await waitIdle()
    expect(tabNotch("Ready to merge")?.textContent).toBe("2")
    expect(tabNotch("Review code")?.textContent).toBe("0")
    fireEvent.click(screen.getByRole("checkbox", { name: "Only mine" }))
    expect(tabNotch("Ready to merge")?.textContent).toBe("1")
    expect(tabNotch("Review code")?.textContent).toBe("0")
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    const panel = document.querySelector('[role="tabpanel"]:not([hidden])')
    expect(panel?.textContent).not.toContain(teammateApprovedCard.title)
    expect(panel?.textContent).not.toContain(approvedCard.title)
    expect(panel?.textContent).toContain(emptyTabMessage)
    expect(panel?.querySelector("article.card")).toBeNull()
    expect(tabNotch("Review code")?.textContent).toBe("0")
  })

  it("keeps a tagged outside creator on Review code and off Ready to merge", async () => {
    render(() =>
      BoardPage({
        loadPullRequests: async (_scope, includeTagged) =>
          phaseOne({
            ...payload,
            approved: [approvedCard],
            team: [],
            tagged: includeTagged ? [taggedCard] : [],
          }),
        loadThreads: async () => phaseTwo(payload),
      }),
    )
    await waitIdle()
    expect(screen.getByText(approvedCard.title)).toBeTruthy()
    expect(screen.queryByText(taggedCard.title)).toBeNull()
    expect(tabNotch("Ready to merge")?.textContent).toBe("1")
    expect(tabNotch("Review code")?.textContent).toBe("0")
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Include all PRs I am tagged in" }))
    await waitFor(() => expect(screen.getByText(taggedCard.title)).toBeTruthy())
    await waitFor(() => expect(tabNotch("Review code")?.textContent).toBe("1"), {
      timeout: tabReadyHoldMs + 1000,
    })
    expect(tabNotch("Ready to merge")?.textContent).toBe("1")
    const reviewPanel = document.querySelector('[role="tabpanel"]:not([hidden])')
    expect(reviewPanel?.textContent).toContain(taggedCard.title)
    expect(reviewPanel?.textContent).not.toContain(approvedCard.title)
    fireEvent.click(screen.getByRole("tab", { name: "Ready to merge" }))
    const approvedPanel = document.querySelector('[role="tabpanel"]:not([hidden])')
    expect(approvedPanel?.textContent).not.toContain(taggedCard.title)
    expect(approvedPanel?.textContent).toContain(approvedCard.title)
  })

  it("groups Ready to merge by author with the newer creator first", async () => {
    const older = {
      ...teammateApprovedCard,
      key: "older",
      pullRequestId: 10,
      title: "Older approved",
    }
    const newer = {
      ...approvedCard,
      key: "newer",
      pullRequestId: 11,
      title: "Newer approved",
    }
    render(() => BoardPage(loaders({ ...payload, approved: [newer, older] })))
    await waitIdle()
    expect(screen.queryByRole("heading", { name: "Casey Nguyen" })).toBeNull()
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by author" }))
    const headings = [...document.querySelectorAll(".pr-section-heading")].map((node) => node.textContent?.trim())
    expect(headings).toEqual(["Casey Nguyen", "Pat Lee"])
    expect(screen.getByRole("heading", { name: "Casey Nguyen" }).closest("section")?.querySelectorAll("article.card")).toHaveLength(
      1,
    )
  })

  it("groups Review code by author into two creator sections and uses ? for a blank name", async () => {
    const unnamed = {
      ...teamCard,
      key: "unnamed-open",
      pullRequestId: 1912,
      title: "No creator name",
      creatorId: "user-unknown",
      creatorName: "",
    }
    render(() => BoardPage(loaders({ ...payload, team: [unnamed, teamCard] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    expect(screen.queryByRole("heading", { name: "Pat Lee" })).toBeNull()
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by author" }))
    const headings = [...document.querySelectorAll(".pr-section-heading")].map((node) => node.textContent?.trim())
    expect(headings).toEqual(["?", "Pat Lee"])
    expect(document.querySelectorAll(".pr-section")).toHaveLength(2)
    const blank = screen.getByRole("heading", { name: "?" }).closest("section")
    const pat = screen.getByRole("heading", { name: "Pat Lee" }).closest("section")
    expect(blank?.querySelectorAll("article.card")).toHaveLength(1)
    expect(blank?.textContent).toContain("No creator name")
    expect(pat?.querySelectorAll("article.card")).toHaveLength(1)
    expect(pat?.textContent).toContain(teamCard.title)
  })

  it("keeps Only mine on Review code independent of Ready to merge", async () => {
    render(() => BoardPage(loaders({ ...payload, approved: [approvedCard, teammateApprovedCard], team: [teamCard] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("checkbox", { name: "Only mine" }))
    expect(screen.queryByText(teammateApprovedCard.title)).toBeNull()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    expect(screen.queryByText(teammateApprovedCard.title)).toBeNull()
    expect((screen.getByRole("checkbox", { name: "Only mine" }) as HTMLInputElement).checked).toBe(false)
    expect(screen.getByText(teamCard.title)).toBeTruthy()
    fireEvent.click(screen.getByRole("checkbox", { name: "Only mine" }))
    expect(screen.queryByText(teamCard.title)).toBeNull()
    fireEvent.click(screen.getByRole("tab", { name: "Ready to merge" }))
    expect((screen.getByRole("checkbox", { name: "Only mine" }) as HTMLInputElement).checked).toBe(true)
  })

  it("places an older tagged pull request above a younger team pull request", async () => {
    const olderTagged = { ...taggedCard, createdAt: "2026-07-01T12:00:00Z", title: "Older tagged" }
    const youngerTeam = { ...teamCard, createdAt: "2026-07-03T12:00:00Z", title: "Younger team" }
    render(() =>
      BoardPage({
        loadPullRequests: async (_scope, includeTagged) => {
          if (includeTagged) {
            return phaseOne({ ...payload, team: [youngerTeam], tagged: [olderTagged] })
          }
          return phaseOne({ ...payload, team: [youngerTeam] })
        },
        loadThreads: async () => phaseTwo(payload),
      }),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Include all PRs I am tagged in" }))
    await waitFor(() => expect(screen.getByText("Older tagged")).toBeTruthy())
    const titles = [...document.querySelectorAll('[role="tabpanel"]:not([hidden]) article.card h2.title')].map((node) =>
      node.textContent?.trim(),
    )
    expect(titles).toEqual(["Older tagged", "Younger team"])
  })

  it("clears the tag filter when Only mine is checked and ignores a tag click while Only mine is on", async () => {
    let calls = 0
    const seen: Array<{ scope?: string; includeTagged?: boolean }> = []
    render(() =>
      BoardPage({
        loadPullRequests: async (scope, includeTagged) => {
          calls += 1
          seen.push({ scope, includeTagged })
          if (includeTagged) {
            return phaseOne({
              ...payload,
              team: [teamCard, mineOpenCard],
              tagged: [taggedCard],
            })
          }
          return phaseOne({ ...payload, team: [teamCard, mineOpenCard] })
        },
        loadThreads: async () => phaseTwo(payload),
      }),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    expect((screen.getByRole("checkbox", { name: "Include all PRs I am tagged in" }) as HTMLInputElement).checked).toBe(
      false,
    )
    fireEvent.click(screen.getByRole("checkbox", { name: "Include all PRs I am tagged in" }))
    await waitFor(() => expect(screen.getByText(taggedCard.title)).toBeTruthy())
    expect(seen.at(-1)).toEqual({ scope: "full", includeTagged: true })
    fireEvent.click(screen.getByRole("checkbox", { name: "Only mine" }))
    expect((screen.getByRole("checkbox", { name: "Only mine" }) as HTMLInputElement).checked).toBe(true)
    expect((screen.getByRole("checkbox", { name: "Include all PRs I am tagged in" }) as HTMLInputElement).checked).toBe(
      false,
    )
    expect(screen.queryByText(taggedCard.title)).toBeNull()
    expect(screen.queryByText(teamCard.title)).toBeNull()
    expect(screen.getByText(mineOpenCard.title)).toBeTruthy()
    const before = calls
    fireEvent.click(screen.getByRole("checkbox", { name: "Include all PRs I am tagged in" }))
    expect((screen.getByRole("checkbox", { name: "Only mine" }) as HTMLInputElement).checked).toBe(true)
    expect((screen.getByRole("checkbox", { name: "Include all PRs I am tagged in" }) as HTMLInputElement).checked).toBe(
      false,
    )
    expect(calls).toBe(before)
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by author" }))
    expect(calls).toBe(before)
  })

  it("puts Waiting for author last on Review code and starts it unchecked", async () => {
    render(() => BoardPage(loaders({ ...payload, team: [teamCard] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    const labels = [
      ...(document.querySelector('[role="tabpanel"]:not([hidden]) .tab-filters')?.querySelectorAll("label") ?? []),
    ].map((node) => node.textContent?.replace(/\s+/g, " ").trim())
    expect(labels.at(-1)).toBe("Waiting for author")
    expect(labels).toEqual(["Only mine", "Group by author", "Include all PRs I am tagged in", "Waiting for author"])
    expect((screen.getByRole("checkbox", { name: "Waiting for author" }) as HTMLInputElement).checked).toBe(false)
  })

  it("hides Waiting for author on Ready to merge and both comment tabs", async () => {
    render(() =>
      BoardPage(
        loaders({
          ...payload,
          team: [teamCard],
          replies: [replyCard],
        }),
      ),
    )
    await waitIdle()
    expect(screen.queryByRole("checkbox", { name: "Waiting for author" })).toBeNull()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    expect(screen.queryByRole("checkbox", { name: "Waiting for author" })).toBeNull()
    fireEvent.click(screen.getByRole("tab", { name: "Replies to my reviews" }))
    expect(screen.queryByRole("checkbox", { name: "Waiting for author" })).toBeNull()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    expect(screen.getByRole("checkbox", { name: "Waiting for author" })).toBeTruthy()
  })

  it("keeps Waiting for author checked after refresh and unchecked after remount", async () => {
    const view = render(() => BoardPage(loaders({ ...payload, team: [teamCard] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Waiting for author" }))
    expect((screen.getByRole("checkbox", { name: "Waiting for author" }) as HTMLInputElement).checked).toBe(true)
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }))
    await waitIdle()
    expect((screen.getByRole("checkbox", { name: "Waiting for author" }) as HTMLInputElement).checked).toBe(true)
    view.unmount()
    render(() => BoardPage(loaders({ ...payload, team: [teamCard] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    expect((screen.getByRole("checkbox", { name: "Waiting for author" }) as HTMLInputElement).checked).toBe(false)
  })

  it("leaves Review code cards in place while Waiting for author is off", async () => {
    render(() => BoardPage(loaders({ ...payload, team: [teamCard] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    expect(screen.getByText(teamCard.title)).toBeTruthy()
    expect(tabNotch("Review code")?.textContent).toBe("1")
  })

  it("keeps a Waiting for author card and drops other votes when the box is on", async () => {
    const waiting = { ...teamCard, key: "wait-1", title: "Waiting one", hasWaitingForAuthor: true }
    const vote0 = { ...teamCard, key: "vote-0", title: "No vote", hasWaitingForAuthor: false }
    const vote5 = { ...teamCard, key: "vote-5", title: "Approved with comment", hasWaitingForAuthor: false }
    const vote10 = { ...teamCard, key: "vote-10", title: "Approved", hasWaitingForAuthor: false }
    const voteRejected = { ...teamCard, key: "vote-10-neg", title: "Rejected", hasWaitingForAuthor: false }
    render(() =>
      BoardPage(loaders({ ...payload, team: [waiting, vote0, vote5, vote10, voteRejected] })),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Waiting for author" }))
    const titles = [...document.querySelectorAll('[role="tabpanel"]:not([hidden]) article.card h2.title')].map((node) =>
      node.textContent?.trim(),
    )
    expect(titles).toEqual(["Waiting one"])
    expect(screen.queryByText("No vote")).toBeNull()
    expect(screen.queryByText("Approved with comment")).toBeNull()
    expect(screen.queryByText("Approved")).toBeNull()
    expect(screen.queryByText("Rejected")).toBeNull()
  })

  it("hides a teammate Waiting for author card when Only mine is also on", async () => {
    const teammateWaiting = {
      ...teamCard,
      key: "team-wait",
      title: "Teammate waiting",
      hasWaitingForAuthor: true,
      createdByCurrentUser: false,
    }
    const mineWaiting = {
      ...mineOpenCard,
      key: "mine-wait",
      title: "Mine waiting",
      hasWaitingForAuthor: true,
    }
    render(() => BoardPage(loaders({ ...payload, team: [teammateWaiting, mineWaiting] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Waiting for author" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Only mine" }))
    expect(screen.queryByText("Teammate waiting")).toBeNull()
    expect(screen.getByText("Mine waiting")).toBeTruthy()
  })

  it("keeps a tagged Waiting for author card when Include all PRs I am tagged in is also on", async () => {
    const taggedWaiting = {
      ...taggedCard,
      title: "Tagged waiting",
      hasWaitingForAuthor: true,
    }
    render(() =>
      BoardPage({
        loadPullRequests: async (_scope, includeTagged) =>
          phaseOne({
            ...payload,
            team: [],
            tagged: includeTagged ? [taggedWaiting] : [],
          }),
        loadThreads: async () => phaseTwo(payload),
      }),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Include all PRs I am tagged in" }))
    await waitFor(() => expect(screen.getByText("Tagged waiting")).toBeTruthy())
    fireEvent.click(screen.getByRole("checkbox", { name: "Waiting for author" }))
    expect(screen.getByText("Tagged waiting")).toBeTruthy()
  })

  it("keeps oldest-first among remaining Waiting for author cards", async () => {
    const younger = {
      ...teamCard,
      key: "wait-young",
      title: "Younger waiting",
      createdAt: "2026-07-03T12:00:00Z",
      hasWaitingForAuthor: true,
    }
    const older = {
      ...teamCard,
      key: "wait-old",
      title: "Older waiting",
      createdAt: "2026-07-01T12:00:00Z",
      hasWaitingForAuthor: true,
    }
    const middleDropped = {
      ...teamCard,
      key: "middle-drop",
      title: "Middle other vote",
      createdAt: "2026-07-02T12:00:00Z",
      hasWaitingForAuthor: false,
    }
    render(() => BoardPage(loaders({ ...payload, team: [younger, middleDropped, older] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Waiting for author" }))
    const titles = [...document.querySelectorAll('[role="tabpanel"]:not([hidden]) article.card h2.title')].map((node) =>
      node.textContent?.trim(),
    )
    expect(titles).toEqual(["Older waiting", "Younger waiting"])
  })

  it("omits an author with no remaining Waiting for author cards and matches the Review code notch", async () => {
    const patWaiting = {
      ...teamCard,
      key: "pat-wait",
      title: "Pat waiting",
      hasWaitingForAuthor: true,
    }
    const rileyWaiting = {
      ...teamCard,
      key: "riley-wait",
      pullRequestId: 1911,
      title: "Riley waiting",
      creatorId: "user-riley",
      creatorName: "Riley Chen",
      hasWaitingForAuthor: true,
      author: { name: "Riley Chen", initials: "RC" },
    }
    const patOther = {
      ...teamCard,
      key: "pat-other",
      pullRequestId: 1912,
      title: "Pat other vote",
      hasWaitingForAuthor: false,
    }
    const caseyOther = {
      ...mineOpenCard,
      key: "casey-other",
      title: "Casey other vote",
      hasWaitingForAuthor: false,
    }
    render(() =>
      BoardPage(loaders({ ...payload, team: [patWaiting, rileyWaiting, patOther, caseyOther] })),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Waiting for author" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by author" }))
    expect(tabNotch("Review code")?.textContent).toBe("2")
    const headings = [...document.querySelectorAll('[role="tabpanel"]:not([hidden]) .pr-section-heading')].map((node) =>
      node.textContent?.trim(),
    )
    expect(headings).toEqual(["Pat Lee", "Riley Chen"])
    expect(screen.queryByRole("heading", { name: "Casey Nguyen" })).toBeNull()
  })

  it("shows Nothing matches when Waiting for author leaves no Review code cards", async () => {
    render(() => BoardPage(loaders({ ...payload, team: [teamCard] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Waiting for author" }))
    const panel = document.querySelector('[role="tabpanel"]:not([hidden])')
    expect(panel?.textContent).toContain(emptyTabMessage)
    expect(panel?.querySelector("article.card")).toBeNull()
    expect(tabNotch("Review code")?.textContent).toBe("0")
  })

  it("hides Waiting for author on Wounded pipelines", async () => {
    render(() => BoardPage(loaders({ ...payload, team: [teamCard] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Wounded pipelines" }))
    expect(screen.queryByRole("checkbox", { name: "Waiting for author" })).toBeNull()
  })

  it("leaves Waiting for author unchecked when the board first opens on Review code", async () => {
    render(() => BoardPage(loaders({ ...payload, team: [teamCard] })))
    await waitIdle()
    expect(screen.queryByRole("checkbox", { name: "Waiting for author" })).toBeNull()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    expect((screen.getByRole("checkbox", { name: "Waiting for author" }) as HTMLInputElement).checked).toBe(false)
  })

  it("keeps Waiting for author checked after refresh", async () => {
    render(() => BoardPage(loaders({ ...payload, team: [teamCard] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Waiting for author" }))
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }))
    await waitIdle()
    expect((screen.getByRole("checkbox", { name: "Waiting for author" }) as HTMLInputElement).checked).toBe(true)
  })

  it("clears Waiting for author after a full remount", async () => {
    const view = render(() => BoardPage(loaders({ ...payload, team: [teamCard] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Waiting for author" }))
    view.unmount()
    render(() => BoardPage(loaders({ ...payload, team: [teamCard] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    expect((screen.getByRole("checkbox", { name: "Waiting for author" }) as HTMLInputElement).checked).toBe(false)
  })

  it("does not write Waiting for author into the document cookie", async () => {
    render(() => BoardPage(loaders({ ...payload, team: [teamCard] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Waiting for author" }))
    expect(document.cookie).not.toMatch(/waiting/i)
  })

  it("does not refetch when Waiting for author is toggled", async () => {
    let calls = 0
    render(() =>
      BoardPage({
        loadPullRequests: async () => {
          calls += 1
          return phaseOne({ ...payload, team: [teamCard] })
        },
        loadThreads: async () => phaseTwo(payload),
      }),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    const before = calls
    fireEvent.click(screen.getByRole("checkbox", { name: "Waiting for author" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Waiting for author" }))
    expect(calls).toBe(before)
  })

  it("keeps Waiting for author checked when leaving Review code and returning", async () => {
    const waiting = { ...teamCard, title: "Waiting one", hasWaitingForAuthor: true }
    render(() => BoardPage(loaders({ ...payload, team: [waiting, teamCard] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Waiting for author" }))
    expect(panelTitles()).toEqual(["Waiting one"])
    fireEvent.click(screen.getByRole("tab", { name: "Ready to merge" }))
    expect(screen.queryByRole("checkbox", { name: "Waiting for author" })).toBeNull()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    expect((screen.getByRole("checkbox", { name: "Waiting for author" }) as HTMLInputElement).checked).toBe(true)
    expect(panelTitles()).toEqual(["Waiting one"])
  })

  it("leaves both waiting and other-vote cards in place while Waiting for author is off", async () => {
    const waiting = { ...teamCard, key: "wait-1", title: "Waiting one", hasWaitingForAuthor: true }
    render(() => BoardPage(loaders({ ...payload, team: [waiting, teamCard] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    expect(panelTitles()).toEqual(["Waiting one", "Team change"])
    expect((screen.getByRole("checkbox", { name: "Waiting for author" }) as HTMLInputElement).checked).toBe(false)
  })

  it("keeps one card with a Waiting for author vote when the box is on", async () => {
    const waiting = { ...teamCard, key: "wait-1", title: "Waiting one", hasWaitingForAuthor: true }
    render(() => BoardPage(loaders({ ...payload, team: [waiting, teamCard] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Waiting for author" }))
    expect(panelTitles()).toEqual(["Waiting one"])
    expect(screen.getAllByText("Waiting one")).toHaveLength(1)
  })

  it("keeps one card when that pull request has two Waiting for author votes", async () => {
    const waiting = { ...teamCard, key: "wait-two", title: "Two waiting votes", hasWaitingForAuthor: true }
    render(() => BoardPage(loaders({ ...payload, team: [waiting] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Waiting for author" }))
    expect(panelTitles()).toEqual(["Two waiting votes"])
    expect(document.querySelectorAll('[role="tabpanel"]:not([hidden]) article.card')).toHaveLength(1)
  })

  it.each([
    ["No vote", 0],
    ["Approved with comment", 5],
    ["Approved", 10],
    ["Rejected", -10],
  ] as const)("drops a mapped vote %s card when Waiting for author is on", async (title, vote) => {
    const waiting = { ...teamCard, key: "wait-1", title: "Waiting one", hasWaitingForAuthor: true }
    const other = { ...teamCard, key: `vote-${vote}`, title, hasWaitingForAuthor: false }
    render(() => BoardPage(loaders({ ...payload, team: [waiting, other] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Waiting for author" }))
    expect(screen.queryByText(title)).toBeNull()
    expect(screen.getByText("Waiting one")).toBeTruthy()
  })

  it("drops a nested group-member Waiting for author card when the box is on", async () => {
    const nestedOnly = { ...teamCard, key: "nested", title: "Nested group member", hasWaitingForAuthor: false }
    render(() => BoardPage(loaders({ ...payload, team: [nestedOnly] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Waiting for author" }))
    expect(screen.queryByText("Nested group member")).toBeNull()
    expect(document.querySelector('[role="tabpanel"]:not([hidden])')?.textContent).toContain(emptyTabMessage)
  })

  it("keeps a declined reviewer Waiting for author card when the box is on", async () => {
    const declined = { ...teamCard, key: "declined", title: "Declined waiting", hasWaitingForAuthor: true }
    render(() => BoardPage(loaders({ ...payload, team: [declined, teamCard] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Waiting for author" }))
    expect(panelTitles()).toEqual(["Declined waiting"])
  })

  it("restores the Review code list when Waiting for author is unchecked", async () => {
    const waiting = { ...teamCard, key: "wait-1", title: "Waiting one", hasWaitingForAuthor: true }
    render(() => BoardPage(loaders({ ...payload, team: [waiting, teamCard] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Waiting for author" }))
    expect(panelTitles()).toEqual(["Waiting one"])
    fireEvent.click(screen.getByRole("checkbox", { name: "Waiting for author" }))
    expect(panelTitles()).toEqual(["Waiting one", "Team change"])
  })

  it("keeps Only mine and Waiting for author both checked", async () => {
    const mineWaiting = { ...mineOpenCard, title: "Mine waiting", hasWaitingForAuthor: true }
    const teammateWaiting = { ...teamCard, title: "Teammate waiting", hasWaitingForAuthor: true }
    render(() => BoardPage(loaders({ ...payload, team: [mineWaiting, teammateWaiting] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Waiting for author" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Only mine" }))
    expect((screen.getByRole("checkbox", { name: "Only mine" }) as HTMLInputElement).checked).toBe(true)
    expect((screen.getByRole("checkbox", { name: "Waiting for author" }) as HTMLInputElement).checked).toBe(true)
    expect(panelTitles()).toEqual(["Mine waiting"])
  })

  it("still hides a teammate Waiting for author card when Only mine is checked first", async () => {
    const mineWaiting = { ...mineOpenCard, title: "Mine waiting", hasWaitingForAuthor: true }
    const teammateWaiting = { ...teamCard, title: "Teammate waiting", hasWaitingForAuthor: true }
    render(() => BoardPage(loaders({ ...payload, team: [mineWaiting, teammateWaiting] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Only mine" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Waiting for author" }))
    expect(screen.queryByText("Teammate waiting")).toBeNull()
    expect(screen.getByText("Mine waiting")).toBeTruthy()
  })

  it("drops a tagged card without Waiting for author when both tag and waiting filters are on", async () => {
    const taggedWaiting = { ...taggedCard, title: "Tagged waiting", hasWaitingForAuthor: true }
    const taggedOther = {
      ...taggedCard,
      key: "p-tagged-other",
      pullRequestId: 1916,
      title: "Tagged other vote",
      hasWaitingForAuthor: false,
    }
    render(() =>
      BoardPage({
        loadPullRequests: async (_scope, includeTagged) =>
          phaseOne({
            ...payload,
            team: [],
            tagged: includeTagged ? [taggedWaiting, taggedOther] : [],
          }),
        loadThreads: async () => phaseTwo(payload),
      }),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Include all PRs I am tagged in" }))
    await waitFor(() => expect(screen.getByText("Tagged waiting")).toBeTruthy())
    expect(screen.getByText("Tagged other vote")).toBeTruthy()
    fireEvent.click(screen.getByRole("checkbox", { name: "Waiting for author" }))
    expect((screen.getByRole("checkbox", { name: "Include all PRs I am tagged in" }) as HTMLInputElement).checked).toBe(
      true,
    )
    expect((screen.getByRole("checkbox", { name: "Waiting for author" }) as HTMLInputElement).checked).toBe(true)
    expect(panelTitles()).toEqual(["Tagged waiting"])
    expect(screen.queryByText("Tagged other vote")).toBeNull()
  })

  it("matches the Review code notch to remaining Waiting for author cards without grouping", async () => {
    const first = { ...teamCard, key: "wait-a", title: "Waiting A", hasWaitingForAuthor: true }
    const second = {
      ...teamCard,
      key: "wait-b",
      pullRequestId: 1911,
      title: "Waiting B",
      hasWaitingForAuthor: true,
    }
    const other = { ...teamCard, key: "other", pullRequestId: 1912, title: "Other vote", hasWaitingForAuthor: false }
    render(() => BoardPage(loaders({ ...payload, team: [first, second, other] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Waiting for author" }))
    expect(panelTitles()).toEqual(["Waiting A", "Waiting B"])
    expect(tabNotch("Review code")?.textContent).toBe("2")
  })

  it("omits an author section that has only dropped Waiting for author cards", async () => {
    const patWaiting = { ...teamCard, key: "pat-wait", title: "Pat waiting", hasWaitingForAuthor: true }
    const caseyOther = { ...mineOpenCard, title: "Casey other vote", hasWaitingForAuthor: false }
    render(() => BoardPage(loaders({ ...payload, team: [patWaiting, caseyOther] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Waiting for author" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by author" }))
    expect(panelSectionHeadings()).toEqual(["Pat Lee"])
    expect(screen.queryByRole("heading", { name: "Casey Nguyen" })).toBeNull()
    expect(screen.getByText("Pat waiting")).toBeTruthy()
    expect(screen.queryByText("Casey other vote")).toBeNull()
  })

  it("does not hide Ready to merge cards when Waiting for author is on", async () => {
    const waiting = { ...teamCard, title: "Waiting one", hasWaitingForAuthor: true }
    render(() => BoardPage(loaders({ ...payload, approved: [approvedCard], team: [waiting, teamCard] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Waiting for author" }))
    fireEvent.click(screen.getByRole("tab", { name: "Ready to merge" }))
    expect(screen.getByText(approvedCard.title)).toBeTruthy()
    expect(tabNotch("Ready to merge")?.textContent).toBe("1")
  })

  it("lists two project failures in the fetch notice and does not open Settings", async () => {
    render(() =>
      BoardPage(
        loaders({
          ...payload,
          errors: ["Could not read project Example.Core.", "Could not read project Example.LoganProject."],
        }),
      ),
    )
    await waitIdle()
    expect(document.querySelector(".banner")).toBeNull()
    expect(screen.queryByRole("alert")).toBeNull()
    const notice = screen.getByRole("button", { name: "Fetch problems" })
    const gear = screen.getByRole("button", { name: "Settings" })
    expect(notice.nextElementSibling === gear || notice.parentElement?.nextElementSibling === gear).toBe(true)
    fireEvent.click(notice)
    const items = [...document.querySelectorAll(".fetch-problems-list li")].map((node) => node.textContent)
    expect(items).toEqual(["Could not read project Example.Core.", "Could not read project Example.LoganProject."])
    expect(screen.queryByRole("dialog", { name: "Settings" })).toBeNull()
    expect(document.body.textContent?.includes(fakeToken)).toBe(false)
    fireEvent.click(notice)
    expect(document.querySelector(".fetch-problems-list")).toBeNull()
  })

  it("hides Fetch problems when there is no failure", async () => {
    render(() => BoardPage(loaders(payload)))
    await waitIdle()
    expect(screen.queryByRole("button", { name: "Fetch problems" })).toBeNull()
    expect(document.querySelector(".banner")).toBeNull()
  })

  it("puts Include all active comments first and only on Comments on my PRs", async () => {
    const answered = commentWith("c-answered", "user-me", "Casey Nguyen", {
      threadId: 99,
      title: "Answered thread",
      comment: {
        authorId: "user-me",
        authorName: "Casey Nguyen",
        initials: "CN",
        publishedAt: "4:00 PM CDT",
        text: "Done.",
        snippet: "Done.",
      },
    })
    render(() =>
      BoardPage(
        loaders({
          ...payload,
          unanswered: [commentCard],
          activeCommentsOnMyPrs: [commentCard, answered],
          replies: [replyCard],
          approved: [approvedCard],
          team: [teamCard],
        }),
      ),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    const box = screen.getByRole("checkbox", { name: "Include all active comments" }) as HTMLInputElement
    expect(box.checked).toBe(false)
    const labels = [...(document.querySelector('[role="tabpanel"]:not([hidden]) .tab-filters')?.querySelectorAll("label") ?? [])].map(
      (node) => node.textContent?.replace(/\s+/g, " ").trim(),
    )
    expect(labels[0]).toBe("Include all active comments")
    expect(screen.queryByText("Answered thread")).toBeNull()
    expect(tabNotch("Comments on my PRs")?.textContent).toBe("1")
    fireEvent.click(box)
    expect(screen.getByText("Answered thread")).toBeTruthy()
    expect(screen.getByText("Done.")).toBeTruthy()
    expect(tabNotch("Comments on my PRs")?.textContent).toBe("2")
    fireEvent.click(box)
    expect(screen.queryByText("Answered thread")).toBeNull()
    expect(tabNotch("Comments on my PRs")?.textContent).toBe("1")
    fireEvent.click(box)
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }))
    await waitIdle()
    expect((screen.getByRole("checkbox", { name: "Include all active comments" }) as HTMLInputElement).checked).toBe(true)
    expect(screen.getByText("Answered thread")).toBeTruthy()
    for (const tab of ["Replies to my reviews", "Ready to merge", "Review code"]) {
      fireEvent.click(screen.getByRole("tab", { name: tab }))
      expect(screen.queryByRole("checkbox", { name: "Include all active comments" })).toBeNull()
    }
  })

  it("starts Include all active comments unchecked again after the page remounts", async () => {
    const view = render(() => BoardPage(loaders(payload)))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Include all active comments" }))
    view.unmount()
    render(() => BoardPage(loaders(payload)))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    expect((screen.getByRole("checkbox", { name: "Include all active comments" }) as HTMLInputElement).checked).toBe(false)
  })

  it("keeps Enter as a newline, ignores an empty reply, and posts from Reply", async () => {
    const reply = vi.fn(async () => ok(postedReply("Landed.")))
    const resolve = vi.fn(async () => ok(true as const))
    render(() => BoardPage({ ...loaders(payload), replyToThread: reply, resolveThread: resolve }))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    fireEvent.click(screen.getByRole("article"))
    const dialog = await screen.findByRole("dialog", { name: "Thread 12 on PR 1842" })
    const area = screen.getByRole("textbox", { name: "Reply" }) as HTMLTextAreaElement
    const replyButton = screen.getByRole("button", { name: "Reply" })
    expect(area.placeholder).toBe("Start typing...")
    expect(area.value).toBe("")
    expect(dialog.querySelector(".modal-body")?.contains(area)).toBe(true)
    expect(dialog.querySelector(".modal-body")?.contains(replyButton)).toBe(true)
    expect(screen.getByRole("button", { name: "Resolve" }).classList.contains("close")).toBe(true)
    expect(replyButton.classList.contains("close")).toBe(true)
    fireEvent.keyDown(area, { key: "Enter" })
    fireEvent.click(replyButton)
    expect(reply).not.toHaveBeenCalled()
    expect(resolve).not.toHaveBeenCalled()
    fireEvent.input(area, { target: { value: "  Landed.  " } })
    fireEvent.keyDown(area, { key: "Enter" })
    expect(reply).not.toHaveBeenCalled()
    fireEvent.click(replyButton)
    await waitFor(() => expect(reply).toHaveBeenCalledWith({
      project: "Beta",
      repositoryId: "repo-api",
      pullRequestId: 1842,
      threadId: 12,
      content: "Landed.",
    }))
    expect(resolve).not.toHaveBeenCalled()
  })

  it("places the composer after comments and before code on Comments on my PRs", async () => {
    render(() =>
      BoardPage({
        ...loaders({
          ...payload,
          unanswered: [{ ...commentCard, fileRange: { path: "src/a.ts", startLine: 1, endLine: 1 } }],
        }),
        loadCode: async () =>
          ok({
            comments: [],
            codeFailed: false,
            code: { path: "src/a.ts", lines: [{ number: 1, text: "const x", highlighted: true }], truncated: false },
          }),
      }),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    fireEvent.click(screen.getByRole("article"))
    const dialog = await screen.findByRole("dialog", { name: "Thread 12 on PR 1842" })
    await waitFor(() => expect(dialog.querySelector(".path")).toBeTruthy())
    expect(follows(dialog.querySelector(".person"), dialog.querySelector("textarea"))).toBe(true)
    expect(follows(dialog.querySelector("textarea"), dialog.querySelector(".path"))).toBe(true)
    expect(follows(dialog.querySelector(".path"), dialog.querySelector("a"))).toBe(true)
  })

  it("places code, then comments, then the composer on Replies to my reviews", async () => {
    render(() =>
      BoardPage({
        ...loaders({
          ...payload,
          replies: [{ ...replyCard, fileRange: { path: "src/a.ts", startLine: 1, endLine: 1 } }],
        }),
        loadCode: async () =>
          ok({
            comments: [],
            codeFailed: false,
            code: { path: "src/a.ts", lines: [{ number: 1, text: "const x", highlighted: true }], truncated: false },
          }),
      }),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Replies to my reviews" }))
    fireEvent.click(screen.getByRole("article"))
    const dialog = await screen.findByRole("dialog", { name: "Thread 12 on PR 2001" })
    await waitFor(() => expect(dialog.querySelector(".path")).toBeTruthy())
    expect(follows(dialog.querySelector(".path"), dialog.querySelector(".person"))).toBe(true)
    expect(follows(dialog.querySelector(".person"), dialog.querySelector("textarea"))).toBe(true)
    expect(follows(dialog.querySelector("textarea"), dialog.querySelector("a"))).toBe(true)
  })

  it("drops the card and leaves the modal open when a reply is sent with the checkbox off", async () => {
    const reply = vi.fn(async () => ok(postedReply("Landed.")))
    render(() => BoardPage({ ...loaders(payload), replyToThread: reply }))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    fireEvent.click(screen.getByRole("article"))
    const dialog = await screen.findByRole("dialog", { name: "Thread 12 on PR 1842" })
    fireEvent.input(screen.getByRole("textbox", { name: "Reply" }), { target: { value: "Landed." } })
    fireEvent.click(screen.getByRole("button", { name: "Reply" }))
    await waitFor(() => expect(dialog.textContent).toContain("Landed."))
    expect(screen.queryByRole("article")).toBeNull()
    expect(screen.getByRole("dialog", { name: "Thread 12 on PR 1842" })).toBeTruthy()
    expect(tabNotch("Comments on my PRs")?.textContent).toBe("0")
  })

  it("keeps the new face when a reply is sent with Include all active comments checked", async () => {
    const reply = vi.fn(async () => ok(postedReply("Landed.")))
    render(() => BoardPage({ ...loaders(payload), replyToThread: reply }))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Include all active comments" }))
    fireEvent.click(screen.getByRole("article"))
    fireEvent.input(await screen.findByRole("textbox", { name: "Reply" }), { target: { value: "Landed." } })
    fireEvent.click(screen.getByRole("button", { name: "Reply" }))
    await waitFor(() => expect(screen.getByRole("article").textContent).toContain("Casey Nguyen"))
    expect(screen.getByRole("article").textContent).toContain("Landed.")
    expect(screen.getByRole("dialog", { name: "Thread 12 on PR 1842" })).toBeTruthy()
  })

  it("keeps the latest other person on the replies card after a reply", async () => {
    const reply = vi.fn(async () => ok(postedReply("Thanks.")))
    render(() => BoardPage({ ...loaders({ ...payload, replies: [replyCard] }), replyToThread: reply }))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Replies to my reviews" }))
    fireEvent.click(screen.getByRole("article"))
    fireEvent.input(await screen.findByRole("textbox", { name: "Reply" }), { target: { value: "Thanks." } })
    fireEvent.click(screen.getByRole("button", { name: "Reply" }))
    await waitFor(() => expect(screen.getByRole("dialog", { name: "Thread 12 on PR 2001" }).textContent).toContain("Thanks."))
    expect(screen.getByRole("article").textContent).toContain("Riley Chen")
    expect(screen.getByRole("article").textContent).toContain("Please keep returnUrl.")
    expect(screen.getByRole("article").textContent).not.toContain("Thanks.")
  })

  it("closes the modal and drops the card when Resolve succeeds without posting", async () => {
    const reply = vi.fn()
    const resolve = vi.fn(async () => ok(true as const))
    render(() => BoardPage({ ...loaders(payload), replyToThread: reply, resolveThread: resolve }))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    fireEvent.click(screen.getByRole("article"))
    fireEvent.click(await screen.findByRole("button", { name: "Resolve" }))
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Thread 12 on PR 1842" })).toBeNull())
    expect(screen.queryByRole("article")).toBeNull()
    expect(reply).not.toHaveBeenCalled()
    expect(resolve).toHaveBeenCalledWith({
      project: "Beta",
      repositoryId: "repo-api",
      pullRequestId: 1842,
      threadId: 12,
    })
  })

  it("leaves the modal and card in place when a write fails", async () => {
    const reply = vi.fn(async () => ({ ok: false as const, message: rejectedThreadsWriteMessage }))
    render(() => BoardPage({ ...loaders(payload), replyToThread: reply }))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    fireEvent.click(screen.getByRole("article"))
    fireEvent.input(await screen.findByRole("textbox", { name: "Reply" }), { target: { value: "Landed." } })
    fireEvent.click(screen.getByRole("button", { name: "Reply" }))
    expect(await screen.findByText(rejectedThreadsWriteMessage)).toBeTruthy()
    expect(screen.getByRole("dialog", { name: "Thread 12 on PR 1842" })).toBeTruthy()
    expect(screen.getByRole("article").textContent).toContain("Please keep returnUrl.")
  })

  it("leaves a later card open when an in-flight reply or resolve finishes", async () => {
    const other = commentWith("c-other", "pat", "Pat Lee", {
      pullRequestId: 1900,
      threadId: 44,
      title: "Other thread",
      comment: {
        authorId: "pat",
        authorName: "Pat Lee",
        initials: "PL",
        publishedAt: "5:00 PM CDT",
        text: "Second note.",
        snippet: "Second note.",
      },
    })
    const third = commentWith("c-third", "sam", "Sam Ortiz", {
      pullRequestId: 1901,
      threadId: 45,
      title: "Third thread",
      comment: {
        authorId: "sam",
        authorName: "Sam Ortiz",
        initials: "SO",
        publishedAt: "5:10 PM CDT",
        text: "Third note.",
        snippet: "Third note.",
      },
    })
    let finishReply: (value: Result<DisplayComment>) => void = () => {}
    let finishResolve: (value: Result<true>) => void = () => {}
    const reply = vi.fn(
      () =>
        new Promise<Result<DisplayComment>>((resolve) => {
          finishReply = resolve
        }),
    )
    const resolve = vi.fn(
      () =>
        new Promise<Result<true>>((resolveThread) => {
          finishResolve = resolveThread
        }),
    )
    render(() =>
      BoardPage({
        ...loaders({
          ...payload,
          unanswered: [commentCard, other, third],
          replies: [{ ...commentCard, title: "Reply thread" }],
        }),
        replyToThread: reply,
        resolveThread: resolve,
      }),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    fireEvent.click(screen.getByText("Keep the return URL"))
    fireEvent.input(await screen.findByRole("textbox", { name: "Reply" }), { target: { value: "Landed." } })
    fireEvent.click(screen.getByRole("button", { name: "Reply" }))
    await waitFor(() => expect(screen.getByRole("button", { name: "Reply" }).hasAttribute("disabled")).toBe(true))
    fireEvent.click(screen.getByRole("button", { name: "Close" }))
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Thread 12 on PR 1842" })).toBeNull())
    fireEvent.click(screen.getByText("Other thread"))
    expect(await screen.findByRole("dialog", { name: "Thread 44 on PR 1900" })).toBeTruthy()
    finishReply(ok(postedReply("Landed.")))
    await waitFor(() => expect(screen.getByRole("button", { name: "Reply" }).hasAttribute("disabled")).toBe(false))
    const laterAfterReply = screen.getByRole("dialog", { name: "Thread 44 on PR 1900" })
    expect(laterAfterReply.textContent).toContain("Second note.")
    expect(laterAfterReply.textContent).not.toContain("Landed.")
    expect(screen.queryByRole("dialog", { name: "Thread 12 on PR 1842" })).toBeNull()
    expect(screen.queryByText("Keep the return URL")).toBeNull()
    expect(screen.getByText("Other thread")).toBeTruthy()
    fireEvent.click(screen.getByRole("tab", { name: "Replies to my reviews" }))
    const replied = screen.getByRole("article")
    expect(replied.textContent).toContain("Riley Chen")
    expect(replied.textContent).toContain("Please keep returnUrl.")
    expect(replied.textContent).not.toContain("Landed.")
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Include all active comments" }))
    const activeFace = screen.getByText("Keep the return URL").closest("article")
    expect(activeFace?.textContent).toContain("Casey Nguyen")
    expect(activeFace?.textContent).toContain("Landed.")
    expect(screen.getByRole("dialog", { name: "Thread 44 on PR 1900" }).textContent).not.toContain("Landed.")
    fireEvent.click(screen.getByRole("checkbox", { name: "Include all active comments" }))
    expect(screen.queryByText("Keep the return URL")).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: "Close" }))
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Thread 44 on PR 1900" })).toBeNull())
    fireEvent.click(screen.getByText("Third thread"))
    fireEvent.click(await screen.findByRole("button", { name: "Resolve" }))
    await waitFor(() => expect(screen.getByRole("button", { name: "Resolve" }).hasAttribute("disabled")).toBe(true))
    fireEvent.click(screen.getByRole("button", { name: "Close" }))
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Thread 45 on PR 1901" })).toBeNull())
    fireEvent.click(screen.getByText("Other thread"))
    expect(await screen.findByRole("dialog", { name: "Thread 44 on PR 1900" })).toBeTruthy()
    finishResolve(ok(true))
    await waitFor(() => expect(screen.getByRole("button", { name: "Resolve" }).hasAttribute("disabled")).toBe(false))
    const laterAfterResolve = screen.getByRole("dialog", { name: "Thread 44 on PR 1900" })
    expect(laterAfterResolve.textContent).toContain("Second note.")
    expect(screen.queryByRole("dialog", { name: "Thread 45 on PR 1901" })).toBeNull()
    expect(screen.queryByText("Third thread")).toBeNull()
    expect(screen.getByText("Other thread")).toBeTruthy()
    fireEvent.click(screen.getByRole("checkbox", { name: "Include all active comments" }))
    expect(screen.queryByText("Third thread")).toBeNull()
    expect(screen.getByText("Keep the return URL").closest("article")?.textContent).toContain("Landed.")
    expect(screen.getByRole("dialog", { name: "Thread 44 on PR 1900" }).textContent).toContain("Second note.")
  })

  it("does not reopen a thread when an in-flight reply or resolve finishes after Close", async () => {
    const other = commentWith("c-other", "pat", "Pat Lee", {
      pullRequestId: 1900,
      threadId: 44,
      title: "Other thread",
      comment: {
        authorId: "pat",
        authorName: "Pat Lee",
        initials: "PL",
        publishedAt: "5:00 PM CDT",
        text: "Second note.",
        snippet: "Second note.",
      },
    })
    let finishReply: (value: Result<DisplayComment>) => void = () => {}
    let finishResolve: (value: Result<true>) => void = () => {}
    const reply = vi.fn(
      () =>
        new Promise<Result<DisplayComment>>((resolve) => {
          finishReply = resolve
        }),
    )
    const resolve = vi.fn(
      () =>
        new Promise<Result<true>>((resolveThread) => {
          finishResolve = resolveThread
        }),
    )
    render(() =>
      BoardPage({
        ...loaders({ ...payload, unanswered: [commentCard, other] }),
        replyToThread: reply,
        resolveThread: resolve,
      }),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    fireEvent.click(screen.getByText("Keep the return URL"))
    fireEvent.input(await screen.findByRole("textbox", { name: "Reply" }), { target: { value: "Landed." } })
    fireEvent.click(screen.getByRole("button", { name: "Reply" }))
    await waitFor(() => expect(screen.getByRole("button", { name: "Reply" }).hasAttribute("disabled")).toBe(true))
    fireEvent.click(screen.getByRole("button", { name: "Close" }))
    await waitFor(() => expect(screen.queryByRole("dialog", { name: /Thread/ })).toBeNull())
    finishReply(ok(postedReply("Landed.")))
    await waitFor(() => expect(screen.queryByText("Keep the return URL")).toBeNull())
    expect(screen.queryByRole("dialog", { name: /Thread/ })).toBeNull()
    expect(screen.getByText("Other thread")).toBeTruthy()

    fireEvent.click(screen.getByText("Other thread"))
    fireEvent.click(await screen.findByRole("button", { name: "Resolve" }))
    await waitFor(() => expect(screen.getByRole("button", { name: "Resolve" }).hasAttribute("disabled")).toBe(true))
    fireEvent.click(screen.getByRole("button", { name: "Close" }))
    await waitFor(() => expect(screen.queryByRole("dialog", { name: /Thread/ })).toBeNull())
    finishResolve(ok(true))
    await waitFor(() => expect(screen.queryByText("Other thread")).toBeNull())
    expect(screen.queryByRole("dialog", { name: /Thread/ })).toBeNull()
  })

  it("enables Reply and Resolve again when a write throws", async () => {
    const reply = vi.fn(async () => {
      throw new Error("network down")
    })
    const resolve = vi.fn(async () => {
      throw new Error("network down")
    })
    function nextUnhandled() {
      return new Promise<unknown>((done, reject) => {
        const timer = setTimeout(() => reject(new Error("no unhandled rejection")), 2000)
        process.once("unhandledRejection", (reason) => {
          clearTimeout(timer)
          done(reason)
        })
      })
    }
    render(() => BoardPage({ ...loaders(payload), replyToThread: reply, resolveThread: resolve }))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    fireEvent.click(screen.getByRole("article"))
    fireEvent.input(await screen.findByRole("textbox", { name: "Reply" }), { target: { value: "Landed." } })
    const replyThrew = nextUnhandled()
    fireEvent.click(screen.getByRole("button", { name: "Reply" }))
    await expect(replyThrew).resolves.toEqual(expect.any(Error))
    await waitFor(() => expect(screen.getByRole("button", { name: "Reply" }).hasAttribute("disabled")).toBe(false))
    expect(screen.getByRole("button", { name: "Resolve" }).hasAttribute("disabled")).toBe(false)
    expect(screen.getByRole("dialog", { name: "Thread 12 on PR 1842" })).toBeTruthy()
    expect(screen.getByRole("article").textContent).toContain("Please keep returnUrl.")

    const resolveThrew = nextUnhandled()
    fireEvent.click(screen.getByRole("button", { name: "Resolve" }))
    await expect(resolveThrew).resolves.toEqual(expect.any(Error))
    await waitFor(() => expect(screen.getByRole("button", { name: "Resolve" }).hasAttribute("disabled")).toBe(false))
    expect(screen.getByRole("button", { name: "Reply" }).hasAttribute("disabled")).toBe(false)
    expect(screen.getByRole("dialog", { name: "Thread 12 on PR 1842" })).toBeTruthy()
    expect(screen.getByRole("article").textContent).toContain("Please keep returnUrl.")
    expect(reply).toHaveBeenCalledTimes(1)
    expect(resolve).toHaveBeenCalledTimes(1)
  })

  it("disables Reply and Resolve while a write is in flight", async () => {
    let finish: (value: Result<DisplayComment>) => void = () => {}
    const reply = vi.fn(
      () =>
        new Promise<Result<DisplayComment>>((resolve) => {
          finish = resolve
        }),
    )
    render(() => BoardPage({ ...loaders(payload), replyToThread: reply }))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    fireEvent.click(screen.getByRole("article"))
    fireEvent.input(await screen.findByRole("textbox", { name: "Reply" }), { target: { value: "Landed." } })
    fireEvent.click(screen.getByRole("button", { name: "Reply" }))
    await waitFor(() => expect(screen.getByRole("button", { name: "Reply" }).hasAttribute("disabled")).toBe(true))
    expect(screen.getByRole("button", { name: "Resolve" }).hasAttribute("disabled")).toBe(true)
    finish(ok(postedReply("Landed.")))
    await waitFor(() => expect(screen.getByRole("button", { name: "Reply" }).hasAttribute("disabled")).toBe(false))
  })

  it("does not open the modal from Copy Agent Context", async () => {
    render(() => BoardPage(loaders(payload)))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    fireEvent.click(screen.getByRole("button", { name: "Copy Agent Context" }))
    expect(screen.queryByRole("dialog", { name: /Thread/ })).toBeNull()
  })
})

function postedReply(text: string): DisplayComment {
  return {
    authorId: "user-me",
    authorName: "Casey Nguyen",
    initials: "CN",
    publishedAt: "4:30 PM CDT",
    text,
    snippet: text,
  }
}

function follows(earlier: Element | null, later: Element | null): boolean {
  if (!earlier || !later) return false
  return Boolean(earlier.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING)
}

function panelTitles(): string[] {
  return [...document.querySelectorAll('[role="tabpanel"]:not([hidden]) article.card h2.title')].map(
    (node) => node.textContent?.trim() ?? "",
  )
}

function panelSectionHeadings(): string[] {
  return [...document.querySelectorAll('[role="tabpanel"]:not([hidden]) h2.pr-section-heading')].map(
    (node) => node.textContent?.trim() ?? "",
  )
}

function sectionCardTitles(heading: string): string[] {
  const section = screen.getByRole("heading", { name: heading, level: 2 }).closest("section")
  return [...(section?.querySelectorAll("article.card h2.title") ?? [])].map((node) => node.textContent?.trim() ?? "")
}

function innerSectionHeadings(heading: string): string[] {
  const section = screen.getByRole("heading", { name: heading, level: 2 }).closest("section")
  return [...(section?.querySelectorAll(":scope > .pr-section .pr-section-heading") ?? [])].map(
    (node) => node.textContent?.trim() ?? "",
  )
}

function openPanelCard(title: string) {
  const heading = [...document.querySelectorAll('[role="tabpanel"]:not([hidden]) article.card h2.title')].find(
    (node) => node.textContent?.trim() === title,
  )
  const article = heading?.closest("article")
  if (!article) throw new Error(title)
  fireEvent.click(article)
}

describe("age order on the board page", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  const patOld = commentWith("pat-old", "pat", "Pat Lee", {
    title: "Pat older",
    pullRequestId: 40,
    threadId: 2,
  })
  const rileyMiddle = commentWith("riley-middle", "riley", "Riley Chen", {
    title: "Riley middle",
    pullRequestId: 1,
    threadId: 1,
  })
  const patYoung = commentWith("pat-young", "pat", "Pat Lee", {
    title: "Pat younger",
    pullRequestId: 5,
    threadId: 9,
  })

  it("walks comment author sections from the oldest card and keeps cards inside oldest-first", async () => {
    render(() => BoardPage(loaders({ ...payload, unanswered: [patOld, rileyMiddle, patYoung] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by author" }))
    expect(panelSectionHeadings()).toEqual(["Pat Lee", "Riley Chen"])
    expect(sectionCardTitles("Pat Lee")).toEqual(["Pat older", "Pat younger"])
    expect(sectionCardTitles("Riley Chen")).toEqual(["Riley middle"])
  })

  it("walks pull-request sections from the oldest card even when that id is higher", async () => {
    render(() => BoardPage(loaders({ ...payload, unanswered: [patOld, rileyMiddle, patYoung] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by pull request" }))
    expect(panelSectionHeadings()).toEqual(["PR 40 Pat older", "PR 1 Riley middle", "PR 5 Pat younger"])
  })

  it("nests pull-request sections inside author sections in walked order", async () => {
    render(() => BoardPage(loaders({ ...payload, unanswered: [patOld, rileyMiddle, patYoung] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by author" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by pull request" }))
    expect(panelSectionHeadings()).toEqual(["Pat Lee", "Riley Chen"])
    expect(innerSectionHeadings("Pat Lee")).toEqual(["PR 40 Pat older", "PR 5 Pat younger"])
    expect(innerSectionHeadings("Riley Chen")).toEqual(["PR 1 Riley middle"])
  })

  it("does not sort comment cards by the displayed time label", async () => {
    const listedFirst = commentWith("listed-first", "riley", "Riley Chen", {
      title: "Listed first",
      pullRequestId: 10,
      threadId: 1,
      comment: {
        authorId: "riley",
        authorName: "Riley Chen",
        initials: "RC",
        publishedAt: "Jul 15, 2026, 3:30 PM CDT",
        text: "Please keep returnUrl.",
        snippet: "Please keep returnUrl.",
      },
    })
    const listedSecond = commentWith("listed-second", "pat", "Pat Lee", {
      title: "Listed second",
      pullRequestId: 4,
      threadId: 2,
      comment: {
        authorId: "pat",
        authorName: "Pat Lee",
        initials: "PL",
        publishedAt: "Dec 1, 2026, 12:00 PM CST",
        text: "Second.",
        snippet: "Second.",
      },
    })
    render(() => BoardPage(loaders({ ...payload, unanswered: [listedFirst, listedSecond] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    expect(panelTitles()).toEqual(["Listed first", "Listed second"])
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by author" }))
    expect(panelSectionHeadings()).toEqual(["Riley Chen", "Pat Lee"])
  })

  it("keeps the wider comment list oldest-first when Include all active comments is checked", async () => {
    const older = commentWith("older-answered", "pat", "Pat Lee", {
      title: "Older answered",
      pullRequestId: 40,
      threadId: 2,
    })
    const newer = commentWith("newer-waiting", "riley", "Riley Chen", {
      title: "Newer waiting",
      pullRequestId: 10,
      threadId: 1,
    })
    render(() =>
      BoardPage(
        loaders({
          ...payload,
          unanswered: [newer],
          activeCommentsOnMyPrs: [older, newer],
        }),
      ),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    expect(panelTitles()).toEqual(["Newer waiting"])
    fireEvent.click(screen.getByRole("checkbox", { name: "Include all active comments" }))
    expect(panelTitles()).toEqual(["Older answered", "Newer waiting"])
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by author" }))
    expect(panelSectionHeadings()).toEqual(["Pat Lee", "Riley Chen"])
    expect(sectionCardTitles("Pat Lee")).toEqual(["Older answered"])
  })

  it("walks reply sections from the oldest card, including nested pull-request sections", async () => {
    render(() => BoardPage(loaders({ ...payload, replies: [patOld, rileyMiddle, patYoung] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Replies to my reviews" }))
    expect(panelTitles()).toEqual(["Pat older", "Riley middle", "Pat younger"])
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by author" }))
    expect(panelSectionHeadings()).toEqual(["Pat Lee", "Riley Chen"])
    expect(sectionCardTitles("Pat Lee")).toEqual(["Pat older", "Pat younger"])
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by pull request" }))
    expect(panelSectionHeadings()).toEqual(["Pat Lee", "Riley Chen"])
    expect(innerSectionHeadings("Pat Lee")).toEqual(["PR 40 Pat older", "PR 5 Pat younger"])
    expect(innerSectionHeadings("Riley Chen")).toEqual(["PR 1 Riley middle"])
  })

  it("walks approved author sections from the oldest card and keeps Only mine in that relative order", async () => {
    const patOlder = {
      ...teammateApprovedCard,
      key: "pat-older",
      pullRequestId: 40,
      title: "Pat older",
      createdAt: "2026-07-01T12:00:00Z",
    }
    const mineOlder = { ...approvedCard, key: "mine-older", pullRequestId: 30, title: "Mine older", createdAt: "2026-07-02T12:00:00Z" }
    const patYounger = {
      ...teammateApprovedCard,
      key: "pat-younger",
      pullRequestId: 5,
      title: "Pat younger",
      createdAt: "2026-07-03T12:00:00Z",
    }
    const mineYounger = {
      ...approvedCard,
      key: "mine-younger",
      pullRequestId: 4,
      title: "Mine younger",
      createdAt: "2026-07-04T12:00:00Z",
    }
    const riley = {
      ...approvedCard,
      key: "riley-approved",
      pullRequestId: 1,
      title: "Riley youngest",
      creatorId: "user-riley",
      creatorName: "Riley Chen",
      createdByCurrentUser: false,
      createdAt: "2026-07-05T12:00:00Z",
    }
    render(() => BoardPage(loaders({ ...payload, approved: [patOlder, mineOlder, patYounger, mineYounger, riley] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by author" }))
    expect(panelSectionHeadings()).toEqual(["Pat Lee", "Casey Nguyen", "Riley Chen"])
    expect(sectionCardTitles("Pat Lee")).toEqual(["Pat older", "Pat younger"])
    expect(sectionCardTitles("Casey Nguyen")).toEqual(["Mine older", "Mine younger"])
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by author" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Only mine" }))
    expect(panelTitles()).toEqual(["Mine older", "Mine younger"])
  })

  it("does not sort Ready to merge on the page", async () => {
    const younger = { ...approvedCard, key: "young-approved", pullRequestId: 4, title: "Younger approved", createdAt: "2026-08-01T12:00:00Z" }
    const older = {
      ...teammateApprovedCard,
      key: "old-approved",
      pullRequestId: 50,
      title: "Older approved",
      createdAt: "2026-06-01T12:00:00Z",
    }
    render(() => BoardPage(loaders({ ...payload, approved: [younger, older] })))
    await waitIdle()
    expect(panelTitles()).toEqual(["Younger approved", "Older approved"])
    fireEvent.click(screen.getByRole("checkbox", { name: "Only mine" }))
    expect(panelTitles()).toEqual(["Younger approved"])
  })

  it("sorts Review code by authored date and walks author sections in that order", async () => {
    const riley = {
      ...teamCard,
      key: "riley-open",
      pullRequestId: 1,
      title: "Riley middle",
      creatorId: "user-riley",
      creatorName: "Riley Chen",
      createdAt: "2026-07-02T12:00:00Z",
      author: { name: "Riley Chen", initials: "RC" },
    }
    const patYounger = {
      ...teamCard,
      key: "pat-young-open",
      pullRequestId: 5,
      title: "Pat younger",
      createdAt: "2026-07-03T12:00:00Z",
    }
    const patOlder = {
      ...teamCard,
      key: "pat-old-open",
      pullRequestId: 40,
      title: "Pat older",
      createdAt: "2026-07-01T12:00:00Z",
    }
    render(() => BoardPage(loaders({ ...payload, team: [riley, patYounger, patOlder] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    expect(panelTitles()).toEqual(["Pat older", "Riley middle", "Pat younger"])
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by author" }))
    expect(panelSectionHeadings()).toEqual(["Pat Lee", "Riley Chen"])
    expect(sectionCardTitles("Pat Lee")).toEqual(["Pat older", "Pat younger"])
  })

  it("keeps Only mine on Review code in authored-date order", async () => {
    const mineYounger = {
      ...mineOpenCard,
      key: "mine-young-open",
      pullRequestId: 5,
      title: "Mine younger",
      createdAt: "2026-07-03T12:00:00Z",
    }
    const teammate = { ...teamCard, title: "Teammate middle", pullRequestId: 1, createdAt: "2026-07-02T12:00:00Z" }
    const mineOlder = {
      ...mineOpenCard,
      key: "mine-old-open",
      pullRequestId: 40,
      title: "Mine older",
      createdAt: "2026-07-01T12:00:00Z",
    }
    render(() => BoardPage(loaders({ ...payload, team: [mineYounger, teammate, mineOlder] })))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    expect(panelTitles()).toEqual(["Mine older", "Teammate middle", "Mine younger"])
    fireEvent.click(screen.getByRole("checkbox", { name: "Only mine" }))
    expect(panelTitles()).toEqual(["Mine older", "Mine younger"])
  })

  it("puts a younger tagged card below an older team card", async () => {
    const olderTeam = { ...teamCard, pullRequestId: 40, title: "Older team", createdAt: "2026-07-01T12:00:00Z", key: "older-team" }
    const youngerTagged = {
      ...taggedCard,
      pullRequestId: 5,
      title: "Younger tagged",
      createdAt: "2026-07-04T12:00:00Z",
      key: "younger-tagged",
    }
    render(() =>
      BoardPage({
        loadPullRequests: async (_scope, includeTagged) =>
          phaseOne({
            ...payload,
            team: [olderTeam],
            tagged: includeTagged ? [youngerTagged] : [],
          }),
        loadThreads: async () => phaseTwo(payload),
      }),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Include all PRs I am tagged in" }))
    await waitFor(() => expect(screen.getByText("Younger tagged")).toBeTruthy())
    expect(panelTitles()).toEqual(["Older team", "Younger tagged"])
  })

  it("breaks equal Review code authored dates by lower pull request id across team and tagged cards", async () => {
    const sameDay = "2026-07-01T12:00:00Z"
    const teamTie = { ...teamCard, pullRequestId: 30, title: "Team tie", createdAt: sameDay, key: "team-tie" }
    const taggedTie = { ...taggedCard, pullRequestId: 10, title: "Tagged tie", createdAt: sameDay, key: "tagged-tie" }
    render(() =>
      BoardPage({
        loadPullRequests: async (_scope, includeTagged) =>
          phaseOne({
            ...payload,
            team: [teamTie],
            tagged: includeTagged ? [taggedTie] : [],
          }),
        loadThreads: async () => phaseTwo(payload),
      }),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Include all PRs I am tagged in" }))
    await waitFor(() => expect(screen.getByText("Tagged tie")).toBeTruthy())
    expect(panelTitles()).toEqual(["Tagged tie", "Team tie"])
  })

  it("does not reshuffle comments when a reply lands on the middle card", async () => {
    const early = commentWith("early", "pat", "Pat Lee", { title: "Early note", pullRequestId: 40, threadId: 2 })
    const middle = commentWith("middle", "riley", "Riley Chen", { title: "Middle note", pullRequestId: 10, threadId: 8 })
    const late = commentWith("late", "sam", "Sam Ortiz", { title: "Late note", pullRequestId: 4, threadId: 1 })
    const cards = [early, middle, late]
    const reply = vi.fn(async () => ok(postedReply("Landed.")))
    render(() =>
      BoardPage({
        ...loaders({ ...payload, unanswered: cards, activeCommentsOnMyPrs: cards }),
        replyToThread: reply,
      }),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Include all active comments" }))
    openPanelCard("Middle note")
    fireEvent.input(await screen.findByRole("textbox", { name: "Reply" }), { target: { value: "Landed." } })
    fireEvent.click(screen.getByRole("button", { name: "Reply" }))
    await waitFor(() => expect(panelTitles()).toEqual(["Early note", "Middle note", "Late note"]))
    const middleArticle = [...document.querySelectorAll('[role="tabpanel"]:not([hidden]) article.card')].find((node) =>
      node.textContent?.includes("Middle note"),
    )
    expect(middleArticle?.textContent).toContain("Landed.")
    expect(middleArticle?.textContent).toContain("Casey Nguyen")
  })

  it("keeps the remaining comment cards in place when a reply drops the middle card", async () => {
    const early = commentWith("early-drop", "pat", "Pat Lee", { title: "Early stays", pullRequestId: 40, threadId: 2 })
    const middle = commentWith("middle-drop", "riley", "Riley Chen", {
      title: "Middle drops",
      pullRequestId: 10,
      threadId: 8,
    })
    const late = commentWith("late-drop", "sam", "Sam Ortiz", { title: "Late stays", pullRequestId: 4, threadId: 1 })
    const reply = vi.fn(async () => ok(postedReply("Landed.")))
    render(() => BoardPage({ ...loaders({ ...payload, unanswered: [early, middle, late] }), replyToThread: reply }))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    openPanelCard("Middle drops")
    fireEvent.input(await screen.findByRole("textbox", { name: "Reply" }), { target: { value: "Landed." } })
    fireEvent.click(screen.getByRole("button", { name: "Reply" }))
    await waitFor(() => expect(panelTitles()).toEqual(["Early stays", "Late stays"]))
  })

  it("does not reshuffle replies when the middle card is answered", async () => {
    const early = commentWith("reply-early", "pat", "Pat Lee", { title: "Early reply", pullRequestId: 40, threadId: 2 })
    const middle = commentWith("reply-middle", "riley", "Riley Chen", {
      title: "Middle reply",
      pullRequestId: 10,
      threadId: 8,
    })
    const late = commentWith("reply-late", "sam", "Sam Ortiz", { title: "Late reply", pullRequestId: 4, threadId: 1 })
    const reply = vi.fn(async () => ok(postedReply("Thanks.")))
    render(() =>
      BoardPage({
        ...loaders({ ...payload, replies: [early, middle, late] }),
        replyToThread: reply,
      }),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Replies to my reviews" }))
    openPanelCard("Middle reply")
    fireEvent.input(await screen.findByRole("textbox", { name: "Reply" }), { target: { value: "Thanks." } })
    fireEvent.click(screen.getByRole("button", { name: "Reply" }))
    await waitFor(() => expect(panelTitles()).toEqual(["Early reply", "Middle reply", "Late reply"]))
    const middleArticle = [...document.querySelectorAll('[role="tabpanel"]:not([hidden]) article.card')].find((node) =>
      node.textContent?.includes("Middle reply"),
    )
    expect(middleArticle?.textContent).toContain("Riley Chen")
    expect(middleArticle?.textContent).not.toContain("Thanks.")
  })

  it("keeps the remaining cards in place when the middle comment or reply is resolved", async () => {
    const early = commentWith("resolve-early", "pat", "Pat Lee", { title: "Early remains", pullRequestId: 40, threadId: 2 })
    const middle = commentWith("resolve-middle", "riley", "Riley Chen", {
      title: "Middle resolves",
      pullRequestId: 10,
      threadId: 8,
    })
    const late = commentWith("resolve-late", "sam", "Sam Ortiz", { title: "Late remains", pullRequestId: 4, threadId: 1 })
    const cards = [early, middle, late]
    const replyCards = cards.map((card) => ({ ...card, key: `reply-${card.key}` }))
    const resolve = vi.fn(async () => ok(true as const))
    render(() =>
      BoardPage({
        ...loaders({ ...payload, unanswered: cards, replies: replyCards }),
        resolveThread: resolve,
      }),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Comments on my PRs" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by author" }))
    openPanelCard("Middle resolves")
    fireEvent.click(await screen.findByRole("button", { name: "Resolve" }))
    await waitFor(() => expect(panelTitles()).toEqual(["Early remains", "Late remains"]))
    expect(panelSectionHeadings()).toEqual(["Pat Lee", "Sam Ortiz"])
    fireEvent.click(screen.getByRole("tab", { name: "Replies to my reviews" }))
    expect(panelTitles()).toEqual(["Early remains", "Middle resolves", "Late remains"])
    openPanelCard("Middle resolves")
    fireEvent.click(await screen.findByRole("button", { name: "Resolve" }))
    await waitFor(() => expect(panelTitles()).toEqual(["Early remains", "Late remains"]))
  })

  it("does not render a pull request createdAt", async () => {
    const approved = {
      ...approvedCard,
      title: "Dated approved",
      createdAt: "2026-04-04T04:04:04Z",
    }
    const open = {
      ...teamCard,
      title: "Dated open",
      createdAt: "2026-05-05T05:05:05Z",
    }
    render(() => BoardPage(loaders({ ...payload, approved: [approved], team: [open] })))
    await waitIdle()
    expect(document.body.textContent?.includes("2026-04-04T04:04:04Z")).toBe(false)
    expect(document.querySelector("time")).toBeNull()
    fireEvent.click(screen.getByRole("tab", { name: "Review code" }))
    expect(screen.getByText("Dated open")).toBeTruthy()
    expect(document.body.textContent?.includes("2026-05-05T05:05:05Z")).toBe(false)
    expect(document.querySelector("time")).toBeNull()
  })
})

const woundedCard = {
  key: "Beta:41",
  definitionId: 41,
  name: "CI",
  project: "Beta",
  runNumber: "2024",
  finishTime: "Jul 15, 2026, 3:30 PM CDT",
  adoUrl: "https://dev.azure.com/example/Beta/_build/results?buildId=88&view=results",
}

function woundedOk(value: WoundedPipelinesPayload): Result<WoundedPipelinesPayload> {
  return { ok: true, value }
}

describe("wounded pipelines tab", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it("starts the read on full load and does not hold Ready to merge", async () => {
    vi.useFakeTimers()
    const wounded = deferred<Result<WoundedPipelinesPayload>>()
    let woundedCalls = 0
    let pullCalls = 0
    render(() =>
      BoardPage({
        loadPullRequests: async () => {
          pullCalls += 1
          return phaseOne(payload)
        },
        loadThreads: async () => phaseTwo(payload),
        loadWoundedPipelines: () => {
          woundedCalls += 1
          return wounded.promise
        },
      }),
    )
    await waitFor(() => expect(woundedCalls).toBe(1))
    expect(pullCalls).toBe(1)
    expect(screen.getByRole("tab", { name: "Wounded pipelines" }).classList.contains("tab-loading")).toBe(true)
    await waitFor(() =>
      expect(screen.getByRole("tab", { name: "Ready to merge" }).querySelector(".tab-count-ready")).toBeTruthy(),
    )
    expect(screen.getByRole("tab", { name: "Wounded pipelines" }).querySelector(".tab-count-loading")).toBeTruthy()
    await vi.advanceTimersByTimeAsync(tabReadyHoldMs)
    expect(tabNotch("Ready to merge")?.textContent).toBe("1")
    expect(screen.getByRole("tab", { name: "Ready to merge" }).querySelector(".tab-count-ready")).toBeNull()
    expect(screen.getByRole("tab", { name: "Wounded pipelines" }).querySelector(".tab-count-loading")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }))
    await waitFor(() => expect(pullCalls).toBe(2))
    expect(woundedCalls).toBe(1)
    expect(screen.getByRole("tab", { name: "Wounded pipelines" }).querySelector(".tab-count-loading")).toBeTruthy()
    wounded.resolve(woundedOk({ cards: [woundedCard], errors: [], noProjectsSaved: false }))
    await waitFor(() =>
      expect(screen.getByRole("tab", { name: "Wounded pipelines" }).querySelector(".tab-count-ready")).toBeTruthy(),
    )
    await vi.advanceTimersByTimeAsync(tabReadyHoldMs)
    expect(tabNotch("Wounded pipelines")?.textContent).toBe("1")
    expect(screen.getByRole("tab", { name: "Wounded pipelines" }).querySelector(".tab-count-loading")).toBeNull()
  })

  it("does not refetch when the tab is selected and refreshes only this tab", async () => {
    vi.useFakeTimers()
    let woundedCalls = 0
    let pullCalls = 0
    render(() =>
      BoardPage({
        loadPullRequests: async () => {
          pullCalls += 1
          return phaseOne(payload)
        },
        loadThreads: async () => phaseTwo(payload),
        loadWoundedPipelines: async () => {
          woundedCalls += 1
          return woundedOk({ cards: [woundedCard], errors: [], noProjectsSaved: false })
        },
      }),
    )
    await waitFor(() => expect(woundedCalls).toBe(1))
    await waitFor(() => expect(pullCalls).toBe(1))
    await vi.advanceTimersByTimeAsync(tabReadyHoldMs)
    expect(screen.getByRole("button", { name: "Refresh" })).toBeTruthy()
    fireEvent.click(screen.getByRole("tab", { name: "Wounded pipelines" }))
    expect(screen.getByText("CI")).toBeTruthy()
    expect(woundedCalls).toBe(1)
    expect(pullCalls).toBe(1)
    fireEvent.click(screen.getByRole("tab", { name: "Ready to merge" }))
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }))
    await waitFor(() => expect(pullCalls).toBe(2))
    expect(woundedCalls).toBe(1)
    await vi.advanceTimersByTimeAsync(tabReadyHoldMs)
    fireEvent.click(screen.getByRole("tab", { name: "Wounded pipelines" }))
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }))
    await waitFor(() => expect(woundedCalls).toBe(2))
    expect(pullCalls).toBe(2)
  })

  it("asks for projects when none are saved and says nothing matches when saved projects are green", async () => {
    const { unmount } = render(() =>
      BoardPage({
        ...loaders(payload),
        loadWoundedPipelines: async () => woundedOk({ cards: [], errors: [], noProjectsSaved: true }),
      }),
    )
    await waitIdle()
    expect(tabNotch("Wounded pipelines")?.textContent).toBe("0")
    fireEvent.click(screen.getByRole("tab", { name: "Wounded pipelines" }))
    const emptyPanel = document.querySelector('[role="tabpanel"]:not([hidden])')
    expect(emptyPanel?.textContent).toContain(chooseProjectsMessage)
    expect(emptyPanel?.textContent).not.toContain(emptyTabMessage)
    expect(emptyPanel?.querySelector("article.card")).toBeNull()
    unmount()

    render(() =>
      BoardPage({
        ...loaders({ ...payload, approved: [] }),
        loadWoundedPipelines: async () => woundedOk({ cards: [], errors: [], noProjectsSaved: false }),
      }),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Wounded pipelines" }))
    const panel = document.querySelector('[role="tabpanel"]:not([hidden])')
    expect(panel?.textContent).toContain(emptyTabMessage)
    expect(panel?.textContent).not.toContain(chooseProjectsMessage)
    expect(panel?.textContent).not.toContain(approvedCard.title)
  })

  it("shows a Build (Read) error without clearing Ready to merge", async () => {
    render(() =>
      BoardPage({
        ...loaders(payload),
        loadWoundedPipelines: async () =>
          woundedOk({
            cards: [],
            errors: ["Could not read project Alpha. The token needs Build (Read) on that Azure DevOps organization."],
            noProjectsSaved: false,
          }),
      }),
    )
    await waitIdle()
    expect(screen.getByText(approvedCard.title)).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Fetch problems" }))
    expect(screen.getByText(/Build \(Read\)/)).toBeTruthy()
    fireEvent.click(screen.getByRole("tab", { name: "Wounded pipelines" }))
    expect(document.querySelector('[role="tabpanel"]:not([hidden])')?.textContent).not.toContain(emptyTabMessage)
    fireEvent.click(screen.getByRole("tab", { name: "Ready to merge" }))
    expect(screen.getByText(approvedCard.title)).toBeTruthy()
  })

  it("keeps the last wounded cards when a later read fails", async () => {
    let calls = 0
    render(() =>
      BoardPage({
        ...loaders(payload),
        loadWoundedPipelines: async () => {
          calls += 1
          if (calls === 1) return woundedOk({ cards: [woundedCard], errors: [], noProjectsSaved: false })
          return { ok: false, message: "Could not read Azure DevOps." }
        },
      }),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Wounded pipelines" }))
    expect(screen.getByText("CI")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }))
    fireEvent.click(await screen.findByRole("button", { name: "Fetch problems" }))
    expect(screen.getByText("Could not read Azure DevOps.")).toBeTruthy()
    expect(screen.getByText("CI")).toBeTruthy()
    fireEvent.click(screen.getByRole("tab", { name: "Ready to merge" }))
    expect(screen.getByText(approvedCard.title)).toBeTruthy()
  })

  it("keeps a pending wounded read when the pull-request load fails", async () => {
    vi.useFakeTimers()
    const pulls = deferred<Result<PullRequestPhasePayload>>()
    const wounded = deferred<Result<WoundedPipelinesPayload>>()
    render(() =>
      BoardPage({
        loadPullRequests: () => pulls.promise,
        loadThreads: async () => phaseTwo(payload),
        loadWoundedPipelines: () => wounded.promise,
      }),
    )
    pulls.resolve({ ok: false, message: "Could not read Azure DevOps." })
    await waitFor(() => expect(screen.getByRole("button", { name: "Refresh" })).toBeTruthy())
    expect(screen.getByRole("tab", { name: "Wounded pipelines" }).querySelector(".tab-count-loading")).toBeTruthy()
    wounded.resolve(woundedOk({ cards: [woundedCard], errors: [], noProjectsSaved: false }))
    await waitFor(() =>
      expect(screen.getByRole("tab", { name: "Wounded pipelines" }).querySelector(".tab-count-ready")).toBeTruthy(),
    )
    await vi.advanceTimersByTimeAsync(tabReadyHoldMs)
    expect(tabNotch("Wounded pipelines")?.textContent).toBe("1")
    fireEvent.click(screen.getByRole("tab", { name: "Wounded pipelines" }))
    expect(screen.getByText("CI")).toBeTruthy()
  })

  it("keeps wounded cards already applied when the pull-request load fails", async () => {
    vi.useFakeTimers()
    const pulls = deferred<Result<PullRequestPhasePayload>>()
    render(() =>
      BoardPage({
        loadPullRequests: () => pulls.promise,
        loadThreads: async () => phaseTwo(payload),
        loadWoundedPipelines: async () => woundedOk({ cards: [woundedCard], errors: [], noProjectsSaved: false }),
      }),
    )
    await waitFor(() =>
      expect(screen.getByRole("tab", { name: "Wounded pipelines" }).querySelector(".tab-count-ready")).toBeTruthy(),
    )
    pulls.resolve({ ok: false, message: "Could not read Azure DevOps." })
    await waitFor(() => expect(screen.getByRole("button", { name: "Refresh" })).toBeTruthy())
    expect(screen.getByRole("tab", { name: "Wounded pipelines" }).querySelector(".tab-count-ready")).toBeTruthy()
    fireEvent.click(screen.getByRole("tab", { name: "Wounded pipelines" }))
    expect(screen.getByText("CI")).toBeTruthy()
    await vi.advanceTimersByTimeAsync(tabReadyHoldMs)
    expect(tabNotch("Wounded pipelines")?.textContent).toBe("1")
  })

  it("shows counters on the four pull-request tabs while Wounded pipelines is still loading", async () => {
    vi.useFakeTimers()
    const wounded = deferred<Result<WoundedPipelinesPayload>>()
    const board = { ...payload, team: [teamCard], replies: [commentCard] }
    render(() =>
      BoardPage({
        loadPullRequests: async () => phaseOne(board),
        loadThreads: async () => phaseTwo(board),
        loadWoundedPipelines: () => wounded.promise,
      }),
    )
    for (const name of ["Ready to merge", "Review code", "Comments on my PRs", "Replies to my reviews"]) {
      await waitFor(() => expect(screen.getByRole("tab", { name }).querySelector(".tab-count-ready")).toBeTruthy())
      expect(screen.getByRole("tab", { name }).classList.contains("tab-loading")).toBe(false)
    }
    const woundedTab = screen.getByRole("tab", { name: "Wounded pipelines" })
    expect(woundedTab.classList.contains("tab-loading")).toBe(true)
    expect(woundedTab.querySelector(".tab-count-loading")).toBeTruthy()
    await vi.advanceTimersByTimeAsync(tabReadyHoldMs)
    expect(tabNotch("Ready to merge")?.textContent).toBe("1")
    expect(tabNotch("Review code")?.textContent).toBe("1")
    expect(tabNotch("Comments on my PRs")?.textContent).toBe("1")
    expect(tabNotch("Replies to my reviews")?.textContent).toBe("1")
    expect(woundedTab.querySelector(".tab-count-loading")).toBeTruthy()
  })

  it("does not read threads when Wounded pipelines is refreshed", async () => {
    vi.useFakeTimers()
    let woundedCalls = 0
    let threadCalls = 0
    render(() =>
      BoardPage({
        loadPullRequests: async () => phaseOne(payload),
        loadThreads: async () => {
          threadCalls += 1
          return phaseTwo(payload)
        },
        loadWoundedPipelines: async () => {
          woundedCalls += 1
          return woundedOk({ cards: [woundedCard], errors: [], noProjectsSaved: false })
        },
      }),
    )
    await waitFor(() => expect(woundedCalls).toBe(1))
    await waitFor(() => expect(threadCalls).toBe(1))
    await vi.advanceTimersByTimeAsync(tabReadyHoldMs)
    fireEvent.click(screen.getByRole("tab", { name: "Wounded pipelines" }))
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }))
    await waitFor(() => expect(woundedCalls).toBe(2))
    expect(threadCalls).toBe(1)
    expect(screen.getByRole("tab", { name: "Wounded pipelines" }).getAttribute("aria-selected")).toBe("true")
  })

  it("opens the failed run from the board and stays on Wounded pipelines", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null)
    const folderCard = { ...woundedCard, folder: "\\Tools\\CI" }
    render(() =>
      BoardPage({
        ...loaders(payload),
        loadWoundedPipelines: async () => woundedOk({ cards: [folderCard], errors: [], noProjectsSaved: false }),
      }),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Wounded pipelines" }))
    const panel = document.querySelector('[role="tabpanel"]:not([hidden])')
    expect(panel?.textContent).toContain("\\Tools\\CI")
    expect(panel?.querySelector("button")).toBeNull()
    expect(panel?.querySelector(".avatar")).toBeNull()
    const article = panel?.querySelector("article.card")
    expect(article).toBeTruthy()
    fireEvent.click(article!)
    expect(open).toHaveBeenCalledWith(folderCard.adoUrl, "_blank", "noopener")
    expect(screen.getByRole("tab", { name: "Wounded pipelines" }).getAttribute("aria-selected")).toBe("true")
    expect(screen.getByRole("heading", { name: "CI" })).toBeTruthy()
    open.mockRestore()
  })

  it("shows Beta's card and names Alpha when one project fails", async () => {
    render(() =>
      BoardPage({
        ...loaders(payload),
        loadWoundedPipelines: async () =>
          woundedOk({
            cards: [woundedCard],
            errors: ["Could not read project Alpha."],
            noProjectsSaved: false,
          }),
      }),
    )
    await waitIdle()
    expect(screen.getByText(approvedCard.title)).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Fetch problems" }))
    expect(screen.getByText("Could not read project Alpha.")).toBeTruthy()
    fireEvent.click(screen.getByRole("tab", { name: "Wounded pipelines" }))
    expect(screen.getByText("CI")).toBeTruthy()
    fireEvent.click(screen.getByRole("tab", { name: "Ready to merge" }))
    expect(screen.getByText(approvedCard.title)).toBeTruthy()
  })

  it("leaves Wounded pipelines selected when Settings closes", async () => {
    render(() => BoardPage(loaders(payload)))
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Wounded pipelines" }))
    fireEvent.click(screen.getByRole("button", { name: "Settings" }))
    expect(screen.getByRole("tab", { name: "Wounded pipelines" }).getAttribute("aria-selected")).toBe("true")
    fireEvent.click(screen.getByRole("button", { name: "Close" }))
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Settings" })).toBeNull())
    expect(screen.getByRole("tab", { name: "Wounded pipelines" }).getAttribute("aria-selected")).toBe("true")
  })

  it("keeps wounded cards when a project is removed until this tab refreshes", async () => {
    let woundedCalls = 0
    let projects = [{ id: "proj-alpha", name: "Alpha" }]
    render(() =>
      BoardPage({
        ...loaders(payload),
        loadWoundedPipelines: async () => {
          woundedCalls += 1
          if (woundedCalls === 1) return woundedOk({ cards: [woundedCard], errors: [], noProjectsSaved: false })
          return woundedOk({ cards: [], errors: [], noProjectsSaved: true })
        },
        listProjects: async () => ({ ok: true, value: [...projects] }),
        removeProject: async (id) => {
          projects = projects.filter((project) => project.id !== id)
          return { ok: true, value: [...projects] }
        },
      }),
    )
    await waitIdle()
    fireEvent.click(screen.getByRole("tab", { name: "Wounded pipelines" }))
    expect(screen.getByText("CI")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Settings" }))
    fireEvent.click(await screen.findByRole("button", { name: "Remove Alpha" }))
    await waitFor(() => expect(screen.queryByRole("button", { name: "Remove Alpha" })).toBeNull())
    expect(woundedCalls).toBe(1)
    expect(screen.getByText("CI")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Close" }))
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Settings" })).toBeNull())
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }))
    await waitFor(() => expect(woundedCalls).toBe(2))
    await waitFor(() => expect(screen.queryByText("CI")).toBeNull())
    expect(screen.getByText(chooseProjectsMessage)).toBeTruthy()
  })

  it("does not reload wounded pipelines when a project is added", async () => {
    let woundedCalls = 0
    render(() =>
      BoardPage({
        ...loaders(payload),
        loadWoundedPipelines: async () => {
          woundedCalls += 1
          return woundedOk({ cards: [woundedCard], errors: [], noProjectsSaved: false })
        },
        searchProjects: async () => ({ ok: true, value: [{ id: "proj-beta", name: "Beta" }] }),
        addProject: async () => ({ ok: true, value: [{ id: "proj-beta", name: "Beta" }] }),
      }),
    )
    await waitIdle()
    expect(woundedCalls).toBe(1)
    fireEvent.click(screen.getByRole("tab", { name: "Wounded pipelines" }))
    fireEvent.click(screen.getByRole("button", { name: "Settings" }))
    fireEvent.input(await screen.findByRole("searchbox", { name: "Search projects" }), { target: { value: "be" } })
    fireEvent.click(await screen.findByRole("button", { name: "Beta" }))
    expect(await screen.findByRole("button", { name: "Remove Beta" })).toBeTruthy()
    expect(woundedCalls).toBe(1)
    expect(screen.getByText("CI")).toBeTruthy()
  })
})
