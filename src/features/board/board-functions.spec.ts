import { describe, expect, it } from "vitest"
import type { PullRequest } from "~/modules/board-policy/board-policy"
import { pullRequestInput, pullRequestReadInput, replyThreadInput, resolveThreadInput, threadPhaseInput } from "./board-functions"

const mapped = {
  id: 1842,
  title: "Keep the return URL",
  description: "Keep returnUrl on the sign-in response.",
  status: "active",
  isDraft: false,
  creatorId: "user-me",
  creatorName: "Casey Nguyen",
  creatorImageUrl: "https://example.test/casey.png",
  project: "Beta",
  organization: "example",
  repository: "api",
  repositoryId: "repo-api",
  createdAt: "2026-07-01T12:00:00Z",
  lastMergeSourceCommit: "abc123",
  hasMergeConflicts: false,
  reviewers: [{ id: "rev-1", vote: 10, isRequired: true, hasDeclined: false }],
  threads: [
    {
      id: 12,
      status: "active",
      comments: [
        {
          id: 1,
          authorId: "user-other",
          authorName: "Riley Chen",
          imageUrl: "https://example.test/riley.png",
          publishedAt: "2026-07-15T20:30:00Z",
          text: "Please keep returnUrl.",
        },
      ],
      fileRange: { path: "/src/app.ts", startLine: 4, endLine: 9, iteration: 2 },
    },
    {
      id: 13,
      status: null,
      comments: [],
    },
  ],
  workItems: [{ id: 90, title: "Return URL", type: "Bug" }],
} satisfies Required<PullRequest>

describe("pull request read input", () => {
  it("accepts each scope and an omitted scope", () => {
    expect(pullRequestReadInput.parse({})).toEqual({})
    for (const scope of ["full", "created", "reviewer", "team", "replies"] as const) {
      expect(pullRequestReadInput.parse({ scope })).toEqual({ scope })
    }
    expect(pullRequestReadInput.parse({ scope: "full", includeTagged: true })).toEqual({
      scope: "full",
      includeTagged: true,
    })
    expect(pullRequestReadInput.safeParse({ scope: "threads" }).success).toBe(false)
  })
})

describe("load threads input", () => {
  it("round-trips a mapped pull request through the phase-two schema", () => {
    const input = {
      userId: "user-me",
      pullRequests: [mapped],
      failedProjects: ["Alpha"],
    }
    expect(pullRequestInput.parse(mapped)).toEqual(mapped)
    expect(threadPhaseInput.parse(input)).toEqual(input)
  })
})

describe("thread write input", () => {
  const target = {
    project: "Beta",
    repositoryId: "repo-api",
    pullRequestId: 1842,
    threadId: 12,
  }

  it("rejects a non-integer pull request or thread id", () => {
    expect(replyThreadInput.safeParse({ ...target, content: "Landed." }).success).toBe(true)
    expect(replyThreadInput.safeParse({ ...target, pullRequestId: 1.5, content: "Landed." }).success).toBe(false)
    expect(resolveThreadInput.safeParse(target).success).toBe(true)
    expect(resolveThreadInput.safeParse({ ...target, threadId: 12.2 }).success).toBe(false)
  })
})
