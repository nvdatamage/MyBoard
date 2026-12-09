import { describe, expect, it } from "vitest"
import { mapHumanComments, mapPullRequest, mapReviewers, mapThread, mapThreadStatus, workItemProjectFromUrl } from "./mapper"
import { threadSchema, type AdoPullRequest, type AdoThread } from "./schemas"

describe("mapper", () => {
  it("accepts null thread context from Azure DevOps", () => {
    const parsed = threadSchema.parse({
      id: 4,
      status: "active",
      threadContext: null,
      pullRequestThreadContext: null,
      comments: [{ id: 1, content: null, commentType: "text", author: { id: "a", displayName: "A" } }],
    })
    expect(mapThread(parsed).fileRange).toBeUndefined()
    expect(mapThread(parsed).comments[0]?.text).toBe("")
  })

  it("keeps non-deleted text comments in time order", () => {
    const thread: AdoThread = {
      id: 12,
      comments: [
        {
          id: 2,
          content: "later",
          publishedDate: "2026-07-15T21:00:00Z",
          commentType: "text",
          author: { id: "b", displayName: "B" },
        },
        {
          id: 1,
          content: "earlier",
          publishedDate: "2026-07-15T20:00:00Z",
          commentType: "text",
          author: { id: "a", displayName: "A" },
        },
        {
          id: 3,
          content: "gone",
          publishedDate: "2026-07-15T20:30:00Z",
          commentType: "text",
          isDeleted: true,
          author: { id: "c", displayName: "C" },
        },
      ],
    }
    expect(mapHumanComments(thread).map((comment) => comment.text)).toEqual(["earlier", "later"])
  })

  it("drops system and code-change comments", () => {
    const thread: AdoThread = {
      id: 1,
      comments: [
        { id: 1, content: "voted", commentType: "system", author: { id: "a" } },
        { id: 2, content: "diff", commentType: "codeChange", author: { id: "a" } },
        { id: 3, content: "hello", commentType: "text", publishedDate: "2026-07-15T20:00:00Z", author: { id: "a" } },
      ],
    }
    expect(mapHumanComments(thread).map((comment) => comment.text)).toEqual(["hello"])
  })

  it("maps fixed as resolved", () => {
    expect(mapThreadStatus("fixed")).toBe("fixed")
    expect(mapThreadStatus(2)).toBe("fixed")
  })

  it("does not turn votedFor into reviewers", () => {
    const reviewers = mapReviewers([
      { id: "group-1", vote: 10, isRequired: true, votedFor: [{ id: "nested-user", vote: -10 }] },
    ])
    expect(reviewers).toEqual([{ id: "group-1", vote: 10, isRequired: true, hasDeclined: false }])
  })

  it("takes a work item's project from its URL", () => {
    expect(workItemProjectFromUrl("https://dev.azure.com/example/OtherProject/_apis/wit/workItems/12")).toBe(
      "OtherProject",
    )
    expect(workItemProjectFromUrl("https://dev.azure.com/example/_apis/wit/workItems/12")).toBeUndefined()
  })

  it("maps a pull request without flattening nested votes", () => {
    const pullRequest: AdoPullRequest = {
      pullRequestId: 9,
      title: "Title",
      status: "active",
      createdBy: { id: "me" },
      repository: { id: "repo", name: "api", project: { name: "Platform" } },
      reviewers: [{ id: "group-1", vote: 10, votedFor: [{ id: "other" }] }],
    }
    const mapped = mapPullRequest({ pullRequest, project: "Platform", organization: "example", threads: [], workItems: [] })
    expect(mapped.reviewers).toHaveLength(1)
    expect(mapped.reviewers[0]?.id).toBe("group-1")
  })

  it("maps a present pull request description", () => {
    const pullRequest: AdoPullRequest = {
      pullRequestId: 9,
      title: "Title",
      description: "## Summary\n\nShips the fix",
      createdBy: { id: "me" },
      repository: { id: "repo", name: "api", project: { name: "Platform" } },
    }
    const mapped = mapPullRequest({ pullRequest, project: "Platform", organization: "example", threads: [], workItems: [] })
    expect(mapped.description).toBe("## Summary\n\nShips the fix")
  })

  it("maps numeric pull request statuses the same way as the named strings", () => {
    const base: AdoPullRequest = {
      pullRequestId: 9,
      title: "Title",
      createdBy: { id: "me" },
      repository: { id: "repo", name: "api", project: { name: "Platform" } },
    }
    const statusOf = (status: AdoPullRequest["status"]) =>
      mapPullRequest({ pullRequest: { ...base, status }, project: "Platform", organization: "example", threads: [], workItems: [] }).status

    expect(statusOf(2)).toBe("abandoned")
    expect(statusOf("2")).toBe("abandoned")
    expect(statusOf(3)).toBe("completed")
    expect(statusOf("3")).toBe("completed")
    expect(statusOf("abandoned")).toBe("abandoned")
    expect(statusOf("completed")).toBe("completed")
    expect(statusOf(1)).toBe("active")
    expect(statusOf("1")).toBe("active")
    expect(statusOf(0)).toBe("active")
    expect(statusOf(4)).toBe("active")
  })

  it("maps the creator display name and image onto the pull request", () => {
    const pullRequest: AdoPullRequest = {
      pullRequestId: 9,
      title: "Title",
      createdBy: { id: "me", displayName: "Riley Chen", imageUrl: "https://example.test/riley.png" },
      repository: { id: "repo", name: "api", project: { name: "Platform" } },
    }
    const mapped = mapPullRequest({ pullRequest, project: "Platform", organization: "example", threads: [], workItems: [] })
    expect(mapped.creatorName).toBe("Riley Chen")
    expect(mapped.creatorImageUrl).toBe("https://example.test/riley.png")
  })

  it("falls back to the avatar href when imageUrl is missing", () => {
    const pullRequest: AdoPullRequest = {
      pullRequestId: 9,
      title: "Title",
      createdBy: {
        id: "me",
        displayName: "Riley Chen",
        _links: { avatar: { href: "https://example.test/avatar.png" } },
      },
      repository: { id: "repo", name: "api", project: { name: "Platform" } },
    }
    const mapped = mapPullRequest({ pullRequest, project: "Platform", organization: "example", threads: [], workItems: [] })
    expect(mapped.creatorImageUrl).toBe("https://example.test/avatar.png")
  })

  it("uses an empty creator name when displayName is missing", () => {
    const pullRequest: AdoPullRequest = {
      pullRequestId: 9,
      title: "Title",
      createdBy: { id: "me" },
      repository: { id: "repo", name: "api", project: { name: "Platform" } },
    }
    const mapped = mapPullRequest({ pullRequest, project: "Platform", organization: "example", threads: [], workItems: [] })
    expect(mapped.creatorName).toBe("")
  })
})
