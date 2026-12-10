import { describe, expect, it } from "vitest"
import {
  missingTokenMessage,
  rosterReadFailureMessage,
  type PullRequest,
  type Reviewer,
} from "~/modules/board-policy/board-policy"
import type { AdoReader, BoardRead, PullRequestScope } from "~/server/ado/client"
import { loadBoard, loadPullRequests, loadThreads, loadWoundedPipelines } from "./load-board"

const fakeToken = "fake-ado-token-DO-NOT-LEAK"
const me = "user-me"
const teammate = "user-teammate"
const requiredApproved = [{ id: "rev-1", vote: 10, isRequired: true, hasDeclined: false }]

function pullRequest(partial: Partial<PullRequest> = {}): PullRequest {
  return {
    id: 1842,
    title: "Keep the return URL",
    description: "",
    status: "active",
    isDraft: false,
    creatorId: me,
    creatorName: "Casey Nguyen",
    creatorImageUrl: "https://example.test/casey.png",
    project: "Beta",
    organization: "example",
    repository: "api",
    repositoryId: "repo-api",
    createdAt: "2026-07-01T12:00:00Z",
    hasMergeConflicts: false,
    reviewers: requiredApproved,
    threads: [
      {
        id: 12,
        status: "active",
        comments: [
          {
            id: 1,
            authorId: "user-other",
            authorName: "Riley Chen",
            publishedAt: "2026-07-15T20:30:00Z",
            text: "Please keep returnUrl.",
          },
        ],
      },
    ],
    workItems: [],
    ...partial,
  }
}

function boardValue(): BoardRead {
  return {
    userId: me,
    displayName: "Casey Nguyen",
    imageUrl: "/api/avatar?url=" + encodeURIComponent("https://dev.azure.com/example/_api/_common/identityImage?id=user-me"),
    pullRequests: [
      pullRequest({ threads: [] }),
      pullRequest({
        id: 1910,
        creatorId: teammate,
        creatorName: "Pat Lee",
        creatorImageUrl: "https://example.test/pat.png",
        title: "Team change",
        reviewers: [],
        threads: [],
      }),
      pullRequest({
        id: 1915,
        creatorId: "someone",
        creatorName: "Riley Chen",
        creatorImageUrl: "https://example.test/riley.png",
        title: "Needs review",
        reviewers: [{ id: me, vote: 0, isRequired: false, hasDeclined: false }],
        threads: [],
      }),
      pullRequest({
        id: 2001,
        creatorId: "someone",
        title: "Replied",
        reviewers: [],
        threads: [],
      }),
    ],
    failedProjects: [],
    teammateIds: [teammate],
  }
}

function adoReader(read: BoardRead): AdoReader {
  return {
    async readPullRequests() {
      return { ok: true, value: read }
    },
    async readThreads() {
      return { ok: true, value: read }
    },
    async readBoard() {
      return this.readPullRequests()
    },
    async loadCode() {
      return { ok: true, value: { comments: [], codeFailed: false } }
    },
    async replyToThread() {
      return { ok: false, message: "unused" }
    },
    async resolveThread() {
      return { ok: false, message: "unused" }
    },
    async readWoundedPipelines() {
      return { ok: true, value: { cards: [], errors: [], noProjectsSaved: true } }
    },
  }
}

function withThreads(read: BoardRead): BoardRead {
  return {
    ...read,
    pullRequests: read.pullRequests.map((item) => {
      if (item.id === 1842) return pullRequest()
      if (item.id === 2001) {
        return pullRequest({
          id: 2001,
          creatorId: "someone",
          title: "Replied",
          reviewers: [],
          threads: [
            {
              id: 4,
              status: "active",
              comments: [
                {
                  id: 1,
                  authorId: me,
                  authorName: "Casey Nguyen",
                  publishedAt: "2026-07-15T19:00:00Z",
                  text: "Please look.",
                },
                {
                  id: 2,
                  authorId: "user-other",
                  authorName: "Riley Chen",
                  publishedAt: "2026-07-15T20:00:00Z",
                  text: "Will do.",
                },
              ],
            },
          ],
        })
      }
      return item
    }),
  }
}

describe("loadBoard", () => {
  it("returns pull-request tabs before threads and comment tabs after", async () => {
    let threadsSupplied = false
    const reader: AdoReader = {
      async readPullRequests() {
        return { ok: true, value: boardValue() }
      },
      async readThreads(input) {
        threadsSupplied = true
        return { ok: true, value: withThreads(input) }
      },
      async readBoard() {
        const first = await this.readPullRequests()
        if (!first.ok) return first
        return this.readThreads(first.value)
      },
      async loadCode() {
        return { ok: true, value: { comments: [], codeFailed: false } }
      },
      async replyToThread() {
        return { ok: false, message: "unused" }
      },
      async resolveThread() {
        return { ok: false, message: "unused" }
      },
      async readWoundedPipelines() {
        return { ok: true, value: { cards: [], errors: [], noProjectsSaved: true } }
      },
    }
    const first = await loadPullRequests(reader)
    expect(threadsSupplied).toBe(false)
    expect(first.ok).toBe(true)
    if (!first.ok) return
    expect(first.value.approved).toHaveLength(1)
    expect(first.value.team).toHaveLength(1)
    expect(first.value.displayName).toBe("Casey Nguyen")
    expect(first.value.imageUrl).toBe(
      "/api/avatar?url=" + encodeURIComponent("https://dev.azure.com/example/_api/_common/identityImage?id=user-me"),
    )
    expect(first.value.imageUrl).toContain("identityImage")
    expect(first.value.imageUrl).not.toContain("MemberAvatars")
    expect("pending" in first.value).toBe(false)
    expect("unanswered" in first.value).toBe(false)
    expect("replies" in first.value).toBe(false)
    const second = await loadThreads(reader, {
      userId: first.value.userId,
      displayName: first.value.displayName,
      imageUrl: first.value.imageUrl,
      pullRequests: first.value.pullRequests,
      failedProjects: first.value.failedProjects,
    })
    expect(threadsSupplied).toBe(true)
    expect(second.ok).toBe(true)
    if (!second.ok) return
    expect(second.value.unanswered).toHaveLength(1)
    expect(second.value.activeCommentsOnMyPrs).toHaveLength(1)
    expect(second.value.replies).toHaveLength(1)
    expect("pending" in second.value).toBe(false)
    const result = await loadBoard(reader)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.unanswered).toHaveLength(1)
    expect(result.value.approved).toHaveLength(1)
    expect(result.value.replies).toHaveLength(1)
    expect(result.value.team).toHaveLength(1)
    expect("pending" in result.value).toBe(false)
    expect(JSON.stringify(result).includes(fakeToken)).toBe(false)
  })

  it("proxies a team author image and leaves approved cards without an author", async () => {
    const reader: AdoReader = {
      async readPullRequests() {
        return { ok: true, value: boardValue() }
      },
      async readThreads() {
        return { ok: true, value: boardValue() }
      },
      async readBoard() {
        const first = await this.readPullRequests()
        if (!first.ok) return first
        return this.readThreads(first.value)
      },
      async loadCode() {
        return { ok: true, value: { comments: [], codeFailed: false } }
      },
      async replyToThread() {
        return { ok: false, message: "unused" }
      },
      async resolveThread() {
        return { ok: false, message: "unused" }
      },
      async readWoundedPipelines() {
        return { ok: true, value: { cards: [], errors: [], noProjectsSaved: true } }
      },
    }
    const first = await loadPullRequests(reader)
    expect(first.ok).toBe(true)
    if (!first.ok) return
    expect(first.value.team[0]?.author?.imageUrl?.startsWith("/api/avatar?url=")).toBe(true)
    expect(first.value.team[0]?.hasWaitingForAuthor).toBe(false)
    expect(first.value.approved[0]?.author).toBeUndefined()
    expect(first.value.approved[0]?.hasWaitingForAuthor).toBe(false)
    expect(first.value.displayName).toBe("Casey Nguyen")
    const result = await loadBoard(reader)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.team[0]?.author?.imageUrl?.startsWith("/api/avatar?url=")).toBe(true)
    expect(result.value.team[0]?.hasWaitingForAuthor).toBe(false)
    expect(result.value.approved[0]?.author).toBeUndefined()
  })

  it("keeps hasWaitingForAuthor through the team card proxy", async () => {
    const read: BoardRead = {
      ...boardValue(),
      pullRequests: [
        pullRequest({
          id: 1910,
          creatorId: teammate,
          creatorName: "Pat Lee",
          creatorImageUrl: "https://example.test/pat.png",
          title: "Team change",
          reviewers: [{ id: "rev-wait", vote: -5, isRequired: false, hasDeclined: false }],
          threads: [],
        }),
      ],
    }
    const reader: AdoReader = {
      async readPullRequests() {
        return { ok: true, value: read }
      },
      async readThreads() {
        return { ok: true, value: read }
      },
      async readBoard() {
        return this.readPullRequests()
      },
      async loadCode() {
        return { ok: true, value: { comments: [], codeFailed: false } }
      },
      async replyToThread() {
        return { ok: false, message: "unused" }
      },
      async resolveThread() {
        return { ok: false, message: "unused" }
      },
      async readWoundedPipelines() {
        return { ok: true, value: { cards: [], errors: [], noProjectsSaved: true } }
      },
    }
    const first = await loadPullRequests(reader)
    expect(first.ok).toBe(true)
    if (!first.ok) return
    expect(first.value.team[0]?.hasWaitingForAuthor).toBe(true)
    expect(first.value.team[0]).not.toHaveProperty("reviewers")
  })

  it("keeps one team card when two mapped reviewers voted -5", async () => {
    const first = await loadPullRequests(
      adoReader({
        ...boardValue(),
        pullRequests: [
          pullRequest({
            id: 1910,
            creatorId: teammate,
            creatorName: "Pat Lee",
            title: "Team change",
            reviewers: [
              { id: "rev-a", vote: -5, isRequired: false, hasDeclined: false },
              { id: "rev-b", vote: -5, isRequired: false, hasDeclined: false },
            ],
            threads: [],
          }),
        ],
      }),
    )
    expect(first.ok).toBe(true)
    if (!first.ok) return
    expect(first.value.team).toHaveLength(1)
    expect(first.value.team[0]?.hasWaitingForAuthor).toBe(true)
  })

  it("does not set hasWaitingForAuthor from nested votedFor -5 through the loader", async () => {
    const first = await loadPullRequests(
      adoReader({
        ...boardValue(),
        pullRequests: [
          pullRequest({
            id: 1910,
            creatorId: teammate,
            creatorName: "Pat Lee",
            title: "Team change",
            reviewers: [
              {
                ...({ id: "group-1", vote: 0, isRequired: false, hasDeclined: false } satisfies Reviewer),
                votedFor: [{ id: "nested", vote: -5 }],
              } as Reviewer,
            ],
            threads: [],
          }),
        ],
      }),
    )
    expect(first.ok).toBe(true)
    if (!first.ok) return
    expect(first.value.team[0]?.hasWaitingForAuthor).toBe(false)
  })

  it("sets hasWaitingForAuthor when a declined reviewer still voted -5 through the loader", async () => {
    const first = await loadPullRequests(
      adoReader({
        ...boardValue(),
        pullRequests: [
          pullRequest({
            id: 1910,
            creatorId: teammate,
            creatorName: "Pat Lee",
            title: "Team change",
            reviewers: [{ id: "rev-wait", vote: -5, isRequired: false, hasDeclined: true }],
            threads: [],
          }),
        ],
      }),
    )
    expect(first.ok).toBe(true)
    if (!first.ok) return
    expect(first.value.team[0]?.hasWaitingForAuthor).toBe(true)
  })

  it("threads empty owner displayName from BoardRead and does not invent a teammate name", async () => {
    const reader: AdoReader = {
      async readPullRequests() {
        return {
          ok: true,
          value: { ...boardValue(), displayName: undefined, imageUrl: undefined },
        }
      },
      async readThreads() {
        return { ok: true, value: boardValue() }
      },
      async readBoard() {
        return this.readPullRequests()
      },
      async loadCode() {
        return { ok: true, value: { comments: [], codeFailed: false } }
      },
      async replyToThread() {
        return { ok: false, message: "unused" }
      },
      async resolveThread() {
        return { ok: false, message: "unused" }
      },
      async readWoundedPipelines() {
        return { ok: true, value: { cards: [], errors: [], noProjectsSaved: true } }
      },
    }
    const first = await loadPullRequests(reader)
    expect(first.ok).toBe(true)
    if (!first.ok) return
    expect(first.value.displayName).toBe("")
    expect(first.value.imageUrl).toBeUndefined()
    expect(first.value.userId).toBe(me)
  })

  it("names a roster error, keeps the other tabs, and leaves Review code empty", async () => {
    const reader: AdoReader = {
      async readPullRequests() {
        return {
          ok: true,
          value: { ...boardValue(), rosterError: rosterReadFailureMessage },
        }
      },
      async readThreads(input) {
        return { ok: true, value: withThreads(input) }
      },
      async readBoard() {
        const first = await this.readPullRequests()
        if (!first.ok) return first
        return this.readThreads(first.value)
      },
      async loadCode() {
        return { ok: true, value: { comments: [], codeFailed: false } }
      },
      async replyToThread() {
        return { ok: false, message: "unused" }
      },
      async resolveThread() {
        return { ok: false, message: "unused" }
      },
      async readWoundedPipelines() {
        return { ok: true, value: { cards: [], errors: [], noProjectsSaved: true } }
      },
    }
    const first = await loadPullRequests(reader)
    expect(first.ok).toBe(true)
    if (!first.ok) return
    expect(first.value.team).toEqual([])
    expect(first.value.approved).toHaveLength(1)
    expect(first.value.errors).toEqual([rosterReadFailureMessage])
    const result = await loadBoard(reader)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.team).toEqual([])
    expect(result.value.approved).toHaveLength(1)
    expect(result.value.errors).toEqual([rosterReadFailureMessage])
  })

  it("refreshes Ready to merge from the current user and teammates without threads", async () => {
    let threads = 0
    const teammatePr = pullRequest({
      id: 1911,
      creatorId: teammate,
      creatorName: "Pat Lee",
      threads: [],
      reviewers: requiredApproved,
    })
    const reader: AdoReader = {
      async readPullRequests(scope) {
        expect(scope).toBe("team")
        return {
          ok: true,
          value: {
            userId: me,
            displayName: "Casey Nguyen",
            pullRequests: [pullRequest({ threads: [] }), teammatePr],
            failedProjects: [],
            teammateIds: [teammate],
          },
        }
      },
      async readThreads() {
        threads += 1
        return { ok: false, message: "threads should not run" }
      },
      async readBoard() {
        return { ok: false, message: "unused" }
      },
      async loadCode() {
        return { ok: true, value: { comments: [], codeFailed: false } }
      },
      async replyToThread() {
        return { ok: false, message: "unused" }
      },
      async resolveThread() {
        return { ok: false, message: "unused" }
      },
      async readWoundedPipelines() {
        return { ok: true, value: { cards: [], errors: [], noProjectsSaved: true } }
      },
    }
    const first = await loadPullRequests(reader, "team")
    expect(threads).toBe(0)
    expect(first.ok).toBe(true)
    if (!first.ok) return
    expect(first.value.approved.map((card) => card.pullRequestId).sort()).toEqual([1842, 1911])
    expect("unanswered" in first.value).toBe(false)
    expect("replies" in first.value).toBe(false)
  })

  it("keeps Ready to merge membership off Review code and a vote-passing outsider on tagged", async () => {
    const approvedTeammate = pullRequest({
      id: 1911,
      creatorId: teammate,
      creatorName: "Pat Lee",
      threads: [],
      reviewers: requiredApproved,
    })
    const outsiderApprovedVotes = pullRequest({
      id: 3002,
      creatorId: "user-outside",
      creatorName: "Riley Chen",
      threads: [],
      reviewers: [{ id: me, vote: 10, isRequired: true, hasDeclined: false }],
    })
    const unapprovedMine = pullRequest({
      id: 12,
      threads: [],
      reviewers: [{ id: "rev-1", vote: 0, isRequired: false, hasDeclined: false }],
    })
    const reader: AdoReader = {
      async readPullRequests() {
        return {
          ok: true,
          value: {
            userId: me,
            displayName: "Casey Nguyen",
            pullRequests: [pullRequest({ threads: [] }), approvedTeammate, outsiderApprovedVotes, unapprovedMine],
            failedProjects: [],
            teammateIds: [teammate],
          },
        }
      },
      async readThreads() {
        return { ok: false, message: "threads should not run" }
      },
      async readBoard() {
        return { ok: false, message: "unused" }
      },
      async loadCode() {
        return { ok: true, value: { comments: [], codeFailed: false } }
      },
      async replyToThread() {
        return { ok: false, message: "unused" }
      },
      async resolveThread() {
        return { ok: false, message: "unused" }
      },
      async readWoundedPipelines() {
        return { ok: true, value: { cards: [], errors: [], noProjectsSaved: true } }
      },
    }
    const without = await loadPullRequests(reader, "team", false)
    expect(without.ok).toBe(true)
    if (!without.ok) return
    expect(without.value.approved.map((card) => card.pullRequestId).sort()).toEqual([1842, 1911])
    expect(without.value.team.map((card) => card.pullRequestId)).toEqual([12])
    expect(without.value.tagged).toEqual([])
    const withTags = await loadPullRequests(reader, "full", true)
    expect(withTags.ok).toBe(true)
    if (!withTags.ok) return
    expect(withTags.value.approved.map((card) => card.pullRequestId).sort()).toEqual([1842, 1911])
    expect(withTags.value.team.map((card) => card.pullRequestId)).toEqual([12])
    expect(withTags.value.tagged.map((card) => card.pullRequestId)).toEqual([3002])
    expect(withTags.value.approved.some((card) => card.pullRequestId === 3002)).toBe(false)
    expect(withTags.value.team.some((card) => card.pullRequestId === 1911)).toBe(false)
  })

  it("refreshes Review code from the creator set and adds tagged reviewers only when asked", async () => {
    const outsider = pullRequest({
      id: 3001,
      creatorId: "user-outside",
      creatorName: "Riley Chen",
      threads: [],
      reviewers: [{ id: me, vote: 5, isRequired: false, hasDeclined: false }],
    })
    const teamPr = pullRequest({
      id: 1910,
      creatorId: teammate,
      creatorName: "Pat Lee",
      threads: [],
      reviewers: [],
    })
    const scopes: Array<PullRequestScope | undefined> = []
    const reader: AdoReader = {
      async readPullRequests(scope) {
        scopes.push(scope)
        return {
          ok: true,
          value: {
            userId: me,
            displayName: "Casey Nguyen",
            pullRequests: [pullRequest({ threads: [] }), teamPr, outsider],
            failedProjects: [],
            teammateIds: [teammate],
          },
        }
      },
      async readThreads() {
        return { ok: false, message: "threads should not run" }
      },
      async readBoard() {
        return { ok: false, message: "unused" }
      },
      async loadCode() {
        return { ok: true, value: { comments: [], codeFailed: false } }
      },
      async replyToThread() {
        return { ok: false, message: "unused" }
      },
      async resolveThread() {
        return { ok: false, message: "unused" }
      },
      async readWoundedPipelines() {
        return { ok: true, value: { cards: [], errors: [], noProjectsSaved: true } }
      },
    }
    const without = await loadPullRequests(reader, "team", false)
    expect(without.ok).toBe(true)
    if (!without.ok) return
    expect(without.value.team.map((card) => card.pullRequestId).sort()).toEqual([1910])
    expect(without.value.tagged).toEqual([])
    const withTags = await loadPullRequests(reader, "full", true)
    expect(withTags.ok).toBe(true)
    if (!withTags.ok) return
    expect(withTags.value.team.map((card) => card.pullRequestId).sort()).toEqual([1910])
    expect(withTags.value.tagged.map((card) => card.pullRequestId)).toEqual([3001])
    expect(scopes).toEqual(["team", "full"])
  })

  it("passes a pull-request scope through and leaves an omitted scope undefined", async () => {
    const seen: Array<PullRequestScope | undefined> = []
    const reader: AdoReader = {
      async readPullRequests(scope) {
        seen.push(scope)
        return { ok: true, value: { userId: "user-me", displayName: "Casey Nguyen", pullRequests: [], failedProjects: [], teammateIds: [] } }
      },
      async readThreads(input) {
        return { ok: true, value: input }
      },
      async readBoard() {
        return { ok: false, message: "unused" }
      },
      async loadCode() {
        return { ok: true, value: { comments: [], codeFailed: false } }
      },
      async replyToThread() {
        return { ok: false, message: "unused" }
      },
      async resolveThread() {
        return { ok: false, message: "unused" }
      },
      async readWoundedPipelines() {
        return { ok: true, value: { cards: [], errors: [], noProjectsSaved: true } }
      },
    }
    await loadPullRequests(reader, "replies")
    await loadPullRequests(reader)
    expect(seen).toEqual(["replies", undefined])
  })

  it("passes through the missing-token message", async () => {
    const reader: AdoReader = {
      async readPullRequests() {
        return { ok: false, message: missingTokenMessage }
      },
      async readThreads() {
        return { ok: false, message: missingTokenMessage }
      },
      async readBoard() {
        return { ok: false, message: missingTokenMessage }
      },
      async loadCode() {
        return { ok: false, message: missingTokenMessage }
      },
      async replyToThread() {
        return { ok: false, message: "unused" }
      },
      async resolveThread() {
        return { ok: false, message: "unused" }
      },
      async readWoundedPipelines() {
        return { ok: true, value: { cards: [], errors: [], noProjectsSaved: true } }
      },
    }
    expect(await loadBoard(reader)).toEqual({ ok: false, message: missingTokenMessage })
  })

  it("returns both Comments lists from the same in-memory pull requests", async () => {
    const reader: AdoReader = {
      async readPullRequests() {
        return { ok: false, message: "unused" }
      },
      async readThreads() {
        return {
          ok: true,
          value: {
            userId: me,
            displayName: "Casey Nguyen",
            failedProjects: [],
            pullRequests: [
              pullRequest({
                threads: [
                  {
                    id: 12,
                    status: "active",
                    comments: [
                      {
                        id: 1,
                        authorId: "user-other",
                        authorName: "Riley Chen",
                        publishedAt: "2026-07-15T20:30:00Z",
                        text: "Please keep returnUrl.",
                      },
                    ],
                  },
                  {
                    id: 13,
                    status: "active",
                    comments: [
                      {
                        id: 1,
                        authorId: "user-other",
                        authorName: "Riley Chen",
                        publishedAt: "2026-07-15T18:00:00Z",
                        text: "Please fix this.",
                      },
                      {
                        id: 2,
                        authorId: me,
                        authorName: "Casey Nguyen",
                        publishedAt: "2026-07-15T21:00:00Z",
                        text: "Done.",
                      },
                    ],
                  },
                ],
              }),
            ],
          },
        }
      },
      async readBoard() {
        return { ok: false, message: "unused" }
      },
      async loadCode() {
        return { ok: true, value: { comments: [], codeFailed: false } }
      },
      async replyToThread() {
        return { ok: false, message: "unused" }
      },
      async resolveThread() {
        return { ok: false, message: "unused" }
      },
      async readWoundedPipelines() {
        return { ok: true, value: { cards: [], errors: [], noProjectsSaved: true } }
      },
    }
    const result = await loadThreads(reader, {
      userId: me,
      displayName: "Casey Nguyen",
      pullRequests: [],
      failedProjects: [],
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.unanswered.map((card) => card.threadId)).toEqual([12])
    expect(result.value.activeCommentsOnMyPrs.map((card) => card.threadId)).toEqual([12, 13])
    expect(result.value.activeCommentsOnMyPrs[1]?.comment.text).toBe("Done.")
    expect(result.value.unanswered[0]?.conversation).toHaveLength(1)
    expect(result.value.activeCommentsOnMyPrs[1]?.conversation.map((entry) => entry.text)).toEqual([
      "Please fix this.",
      "Done.",
    ])
  })

  it("keeps authored dates through the card proxy and returns oldest-first lists", async () => {
    const older = pullRequest({
      id: 50,
      createdAt: "2026-06-01T12:00:00Z",
      threads: [],
      reviewers: requiredApproved,
    })
    const younger = pullRequest({
      id: 10,
      createdAt: "2026-08-01T12:00:00Z",
      creatorId: teammate,
      creatorName: "Pat Lee",
      creatorImageUrl: "https://example.test/pat.png",
      threads: [],
      reviewers: requiredApproved,
    })
    const tagged = pullRequest({
      id: 40,
      createdAt: "2026-07-01T12:00:00Z",
      creatorId: "user-outside",
      creatorName: "Riley Chen",
      creatorImageUrl: "https://example.test/riley.png",
      threads: [],
      reviewers: [{ id: me, vote: 0, isRequired: false, hasDeclined: false }],
    })
    const olderOpen = pullRequest({
      id: 51,
      createdAt: "2026-06-01T12:00:00Z",
      creatorId: teammate,
      creatorName: "Pat Lee",
      creatorImageUrl: "https://example.test/pat.png",
      threads: [],
      reviewers: [],
    })
    const youngerOpen = pullRequest({
      id: 11,
      createdAt: "2026-08-01T12:00:00Z",
      threads: [],
      reviewers: [],
    })
    const reader: AdoReader = {
      async readPullRequests() {
        return {
          ok: true,
          value: {
            userId: me,
            displayName: "Casey Nguyen",
            pullRequests: [younger, tagged, older, olderOpen, youngerOpen],
            failedProjects: [],
            teammateIds: [teammate],
          },
        }
      },
      async readThreads() {
        return {
          ok: true,
          value: {
            userId: me,
            displayName: "Casey Nguyen",
            failedProjects: [],
            teammateIds: [teammate],
            pullRequests: [
              {
                ...older,
                threads: [
                  {
                    id: 8,
                    status: "active",
                    comments: [
                      {
                        id: 1,
                        authorId: "user-other",
                        authorName: "Riley Chen",
                        publishedAt: "2026-07-20T12:00:00Z",
                        text: "later note",
                      },
                    ],
                  },
                  {
                    id: 3,
                    status: "active",
                    comments: [
                      {
                        id: 1,
                        authorId: "user-other",
                        authorName: "Riley Chen",
                        publishedAt: "2026-07-02T12:00:00Z",
                        text: "earlier note",
                      },
                    ],
                  },
                ],
              },
            ],
          },
        }
      },
      async readBoard() {
        return { ok: false, message: "unused" }
      },
      async loadCode() {
        return { ok: true, value: { comments: [], codeFailed: false } }
      },
      async replyToThread() {
        return { ok: false, message: "unused" }
      },
      async resolveThread() {
        return { ok: false, message: "unused" }
      },
      async readWoundedPipelines() {
        return { ok: true, value: { cards: [], errors: [], noProjectsSaved: true } }
      },
    }
    const first = await loadPullRequests(reader, "full", true)
    expect(first.ok).toBe(true)
    if (!first.ok) return
    expect(first.value.team.map((card) => card.pullRequestId)).toEqual([51, 11])
    expect(first.value.team.map((card) => card.createdAt)).toEqual(["2026-06-01T12:00:00Z", "2026-08-01T12:00:00Z"])
    expect(first.value.team[0]?.author?.imageUrl?.startsWith("/api/avatar?url=")).toBe(true)
    expect(first.value.tagged.map((card) => card.pullRequestId)).toEqual([40])
    expect(first.value.tagged[0]?.createdAt).toBe("2026-07-01T12:00:00Z")
    expect(first.value.approved.map((card) => card.pullRequestId)).toEqual([50, 10])
    expect(first.value.approved.map((card) => card.createdAt)).toEqual([
      "2026-06-01T12:00:00Z",
      "2026-08-01T12:00:00Z",
    ])
    const second = await loadThreads(reader, {
      userId: first.value.userId,
      displayName: first.value.displayName,
      imageUrl: first.value.imageUrl,
      pullRequests: first.value.pullRequests,
      failedProjects: first.value.failedProjects,
    })
    expect(second.ok).toBe(true)
    if (!second.ok) return
    expect(second.value.unanswered.map((card) => card.threadId)).toEqual([3, 8])
    expect(second.value.unanswered.map((card) => card.comment.text)).toEqual(["earlier note", "later note"])
  })

  it("loads wounded pipelines without reading pull requests or threads", async () => {
    let pulls = 0
    let threads = 0
    const reader: AdoReader = {
      async readPullRequests() {
        pulls += 1
        return { ok: false, message: "unused" }
      },
      async readThreads() {
        threads += 1
        return { ok: false, message: "unused" }
      },
      async readBoard() {
        return { ok: false, message: "unused" }
      },
      async loadCode() {
        return { ok: false, message: "unused" }
      },
      async replyToThread() {
        return { ok: false, message: "unused" }
      },
      async resolveThread() {
        return { ok: false, message: "unused" }
      },
      async readWoundedPipelines() {
        return { ok: true, value: { cards: [], errors: ["Could not read project Alpha."], noProjectsSaved: false } }
      },
    }
    expect(await loadWoundedPipelines(reader)).toEqual({
      ok: true,
      value: { cards: [], errors: ["Could not read project Alpha."], noProjectsSaved: false },
    })
    expect(pulls).toBe(0)
    expect(threads).toBe(0)
  })

  it("does not read wounded pipelines while loading pull requests", async () => {
    let wounded = 0
    const reader: AdoReader = {
      async readPullRequests() {
        return { ok: false, message: missingTokenMessage }
      },
      async readThreads() {
        return { ok: false, message: missingTokenMessage }
      },
      async readBoard() {
        return { ok: false, message: missingTokenMessage }
      },
      async loadCode() {
        return { ok: false, message: missingTokenMessage }
      },
      async replyToThread() {
        return { ok: false, message: "unused" }
      },
      async resolveThread() {
        return { ok: false, message: "unused" }
      },
      async readWoundedPipelines() {
        wounded += 1
        return { ok: true, value: { cards: [], errors: [], noProjectsSaved: true } }
      },
    }
    expect(await loadPullRequests(reader, "full")).toEqual({ ok: false, message: missingTokenMessage })
    expect(wounded).toBe(0)
  })
})
