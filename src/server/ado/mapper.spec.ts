import { describe, expect, it } from "vitest"
import { mapBuildDefinition, mapHumanComments, mapPullRequest, mapReviewers, mapThread, mapThreadStatus, workItemProjectFromUrl } from "./mapper"
import { buildDefinitionSchema, pullRequestSchema, threadSchema, type AdoPullRequest, type AdoThread } from "./schemas"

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

  it("does not flatten a nested Waiting for author vote into mapped reviewers", () => {
    const reviewers = mapReviewers([
      { id: "group-1", vote: 0, votedFor: [{ id: "nested-user", vote: -5 }] },
    ])
    expect(reviewers).toEqual([{ id: "group-1", vote: 0, isRequired: false, hasDeclined: false }])
    expect(reviewers.some((reviewer) => reviewer.vote === -5)).toBe(false)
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

  it("keeps Azure DevOps creationDate as the pull request authored date", () => {
    const dated: AdoPullRequest = {
      pullRequestId: 9,
      title: "Title",
      creationDate: "2026-03-04T05:06:07Z",
      createdBy: { id: "me" },
      repository: { id: "repo", name: "api", project: { name: "Platform" } },
    }
    const mapped = mapPullRequest({
      pullRequest: dated,
      project: "Platform",
      organization: "example",
      threads: [],
      workItems: [],
    })
    expect(mapped.createdAt).toBe("2026-03-04T05:06:07Z")
    const omitted: AdoPullRequest = {
      pullRequestId: 9,
      title: "Title",
      createdBy: { id: "me" },
      repository: { id: "repo", name: "api", project: { name: "Platform" } },
    }
    expect(
      mapPullRequest({
        pullRequest: omitted,
        project: "Platform",
        organization: "example",
        threads: [],
        workItems: [],
      }).createdAt,
    ).toBe("")
  })

  it("sets hasMergeConflicts only for mergeStatus conflicts or 2", () => {
    const base: AdoPullRequest = {
      pullRequestId: 9,
      title: "Title",
      createdBy: { id: "me" },
      repository: { id: "repo", name: "api", project: { name: "Platform" } },
    }
    const conflictsOf = (mergeStatus: AdoPullRequest["mergeStatus"]) =>
      mapPullRequest({
        pullRequest: { ...base, mergeStatus },
        project: "Platform",
        organization: "example",
        threads: [],
        workItems: [],
      }).hasMergeConflicts

    expect(conflictsOf(2)).toBe(true)
    expect(conflictsOf("conflicts")).toBe(true)
    expect(conflictsOf(undefined)).toBe(false)
    expect(conflictsOf(null)).toBe(false)
    expect(conflictsOf(0)).toBe(false)
    expect(conflictsOf(1)).toBe(false)
    expect(conflictsOf(3)).toBe(false)
    expect(conflictsOf(4)).toBe(false)
    expect(conflictsOf(5)).toBe(false)
    expect(conflictsOf("notSet")).toBe(false)
    expect(conflictsOf("succeeded")).toBe(false)
    expect(conflictsOf("queued")).toBe(false)
    expect(conflictsOf("failure")).toBe(false)
    expect(conflictsOf("rejectedByPolicy")).toBe(false)
    expect(
      mapPullRequest({ pullRequest: base, project: "Platform", organization: "example", threads: [], workItems: [] })
        .hasMergeConflicts,
    ).toBe(false)
  })

  it("parses omitted and null mergeStatus on the pull request schema", () => {
    const base = { pullRequestId: 9, title: "Title" }
    expect(pullRequestSchema.parse(base).mergeStatus).toBeUndefined()
    expect(pullRequestSchema.parse({ ...base, mergeStatus: null }).mergeStatus).toBeNull()
    expect(pullRequestSchema.parse({ ...base, mergeStatus: "conflicts" }).mergeStatus).toBe("conflicts")
    expect(pullRequestSchema.parse({ ...base, mergeStatus: 2 }).mergeStatus).toBe(2)
  })

  it("does not put hasMergeConflicts on mapped thread comments", () => {
    const pullRequest: AdoPullRequest = {
      pullRequestId: 9,
      title: "Title",
      mergeStatus: "conflicts",
      createdBy: { id: "me" },
      repository: { id: "repo", name: "api", project: { name: "Platform" } },
    }
    const thread: AdoThread = {
      id: 12,
      status: "active",
      comments: [
        {
          id: 1,
          content: "hello",
          publishedDate: "2026-07-15T20:00:00Z",
          commentType: "text",
          author: { id: "a", displayName: "A" },
        },
      ],
    }
    const mapped = mapPullRequest({
      pullRequest,
      project: "Platform",
      organization: "example",
      threads: [thread],
      workItems: [],
    })
    expect(mapped.hasMergeConflicts).toBe(true)
    expect(mapped.threads[0]?.comments[0]).toEqual({
      id: 1,
      authorId: "a",
      authorName: "A",
      imageUrl: undefined,
      publishedAt: "2026-07-15T20:00:00Z",
      text: "hello",
    })
    expect(mapped.threads[0]?.comments[0]).not.toHaveProperty("hasMergeConflicts")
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

describe("build definition mapper", () => {
  function parsed(latest: Record<string, unknown> | null) {
    return buildDefinitionSchema.parse({
      id: 41,
      name: "CI",
      path: "\\Tools\\CI",
      queueStatus: "enabled",
      project: { name: "Beta" },
      ...(latest === null ? {} : { latestBuild: latest }),
    })
  }

  it("maps a failed latest run", () => {
    const mapped = mapBuildDefinition(
      parsed({
        id: 88,
        buildNumber: "2024",
        result: "failed",
        finishTime: "2026-07-15T20:30:00Z",
        _links: { web: { href: "https://dev.azure.com/example/Beta/_build/results?buildId=88" } },
      }),
      "Beta",
    )
    expect(mapped).toMatchObject({
      id: 41,
      name: "CI",
      path: "\\Tools\\CI",
      project: "Beta",
      latestBuild: {
        id: 88,
        buildNumber: "2024",
        result: "failed",
        finishTime: "2026-07-15T20:30:00Z",
        webUrl: "https://dev.azure.com/example/Beta/_build/results?buildId=88",
      },
    })
  })

  it("maps a succeeded latest run", () => {
    expect(mapBuildDefinition(parsed({ id: 1, buildNumber: "1", result: "succeeded" }), "Beta").latestBuild?.result).toBe(
      "succeeded",
    )
  })

  it("maps a canceled latest run", () => {
    expect(mapBuildDefinition(parsed({ id: 2, result: "canceled" }), "Beta").latestBuild?.result).toBe("canceled")
  })

  it("maps an in-progress latest run without a failed result", () => {
    const mapped = mapBuildDefinition(parsed({ id: 3, status: "inProgress", result: null }), "Beta")
    expect(mapped.latestBuild?.result).toBeUndefined()
  })

  it("maps a pipeline that has never run", () => {
    expect(mapBuildDefinition(parsed(null), "Beta").latestBuild).toBeUndefined()
  })

  it("keeps a partially succeeded result and a paused queue", () => {
    const mapped = mapBuildDefinition(
      buildDefinitionSchema.parse({
        id: 7,
        name: "Nightly",
        path: "\\",
        queueStatus: "paused",
        project: { name: "Beta" },
        latestBuild: { id: 3, result: "partiallySucceeded", finishTime: "2026-07-15T20:30:00Z" },
      }),
      "Beta",
    )
    expect(mapped.queueStatus).toBe("paused")
    expect(mapped.latestBuild?.result).toBe("partiallySucceeded")
    expect(mapped.path).toBe("\\")
  })

  it("uses the saved project name when the definition omits one", () => {
    const mapped = mapBuildDefinition(
      buildDefinitionSchema.parse({
        id: 8,
        latestBuild: { id: 44, result: "failed" },
      }),
      "Alpha",
    )
    expect(mapped.project).toBe("Alpha")
    expect(mapped.path).toBe("\\")
    expect(mapped.name).toBe("")
    expect(mapped.latestBuild).toEqual({ id: 44, buildNumber: "44", result: "failed" })
  })
})
