import { describe, expect, it } from "vitest"
import {
  buildBoard,
  codeSelectionFailedMessage,
  missingTokenMessage,
  rejectedTokenMessage,
  rosterReadFailureMessage,
} from "~/modules/board-policy/board-policy"
import { createAdoReader, searchIdentities, type AdoReaderOptions } from "./client"

const fakeToken = "fake-ado-token-DO-NOT-LEAK"
const me = "user-me"

function jsonResponse(body: unknown, init?: { status?: number; headers?: Record<string, string> }): Response {
  return new Response(JSON.stringify(body), {
    status: init?.status ?? 200,
    headers: { "content-type": "application/json", ...init?.headers },
  })
}

function textThread(overrides: Record<string, unknown> = {}) {
  return {
    id: 12,
    status: "active",
    comments: [
      {
        id: 1,
        content: "Please keep returnUrl.",
        publishedDate: "2026-07-15T20:30:00Z",
        commentType: "text",
        isDeleted: false,
        author: { id: "user-other", displayName: "Riley Chen", imageUrl: "https://dev.azure.com/example/_apis/GraphProfile/MemberAvatars/riley" },
      },
    ],
    threadContext: {
      filePath: "/src/auth/readReturnUrl.ts",
      rightFileStart: { line: 10, offset: 1 },
      rightFileEnd: { line: 12, offset: 1 },
    },
    pullRequestThreadContext: {
      iterationContext: { firstComparingIteration: 1, secondComparingIteration: 2 },
    },
    ...overrides,
  }
}

function betaPullRequest() {
  return {
    pullRequestId: 1842,
    title: "Keep the return URL",
    status: "active",
    isDraft: false,
    creationDate: "2026-07-01T12:00:00Z",
    createdBy: { id: me, displayName: "Casey" },
    repository: { id: "repo-api", name: "api", project: { name: "Beta" } },
    reviewers: [{ id: "rev-1", vote: 10, isRequired: true }],
    lastMergeSourceCommit: { commitId: "merge-commit" },
  }
}

function routeFetch(routes: (url: URL) => Response | undefined, seen: string[] = []) {
  return async (input: string) => {
    const url = new URL(input)
    seen.push(url.toString())
    const matched = routes(url)
    if (!matched) return jsonResponse({ value: [] })
    return matched
  }
}

function assertNoToken(value: unknown) {
  expect(JSON.stringify(value).includes(fakeToken)).toBe(false)
}

function adoReader(options: AdoReaderOptions) {
  return createAdoReader({
    listTeammateIds: () => ({ ok: true, value: [] }),
    ...options,
    env: { ADO_ORGANIZATION: "example", ...(options.env ?? {}) },
  })
}

describe("ADO reader", () => {
  it("returns cards from a project that succeeded and names a project that failed", async () => {
    const seen: string[] = []
    const reader = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      fetch: routeFetch((url) => {
        if (url.pathname.endsWith("/_apis/connectionData")) {
          return jsonResponse({ authenticatedUser: { id: me, displayName: "Casey" } })
        }
        if (url.pathname.endsWith("/_apis/projects")) {
          return jsonResponse({ value: [{ name: "Alpha" }, { name: "Beta" }] })
        }
        if (url.pathname.includes("/Alpha/_apis/git/pullrequests")) {
          return jsonResponse({ message: "boom" }, { status: 500 })
        }
        if (url.pathname.includes("/Beta/_apis/git/pullrequests") && url.search.includes("creatorId")) {
          return jsonResponse({ value: [betaPullRequest()] })
        }
        if (url.pathname.includes("/pullRequests/1842/threads")) {
          return jsonResponse({ value: [textThread()] })
        }
        if (url.pathname.includes("/pullRequests/1842/workitems")) {
          return jsonResponse({
            value: [{ id: "1042", url: "https://dev.azure.com/example/OtherProject/_apis/wit/workItems/1042" }],
          })
        }
        if (url.pathname.includes("/OtherProject/_apis/wit/workitems")) {
          return jsonResponse({
            value: [{ id: 1042, fields: { "System.Id": 1042, "System.Title": "Login fails", "System.WorkItemType": "Bug" } }],
          })
        }
        return jsonResponse({ value: [] })
      }, seen),
    })
    const result = await reader.readBoard()
    expect(result.ok).toBe(true)
    if (!result.ok) return
    assertNoToken(result)
    expect(seen.some((url) => url.includes("/_apis/connectionData") && url.includes("api-version=7.1-preview.1"))).toBe(true)
    expect(result.value.failedProjects).toEqual(["Alpha"])
    const tabs = buildBoard(result.value.pullRequests, result.value.userId)
    expect(tabs.unanswered.some((card) => card.project === "Beta" && card.pullRequestId === 1842)).toBe(true)
    expect(tabs.unanswered[0]?.workItems[0]?.title).toBe("Login fails")
  })

  it("reads pull requests without threads, then threads only for those pull requests", async () => {
    const seen: string[] = []
    const reader = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      fetch: routeFetch((url) => {
        if (url.pathname.endsWith("/_apis/connectionData")) {
          return jsonResponse({ authenticatedUser: { id: me, displayName: "Casey" } })
        }
        if (url.pathname.endsWith("/_apis/projects")) {
          return jsonResponse({ value: [{ name: "Beta" }] })
        }
        if (url.pathname.includes("/Beta/_apis/git/pullrequests") && url.search.includes("creatorId")) {
          return jsonResponse({ value: [betaPullRequest()] })
        }
        if (url.pathname.includes("/pullRequests/1842/threads")) {
          return jsonResponse({ value: [textThread()] })
        }
        if (url.pathname.includes("/pullRequests/1842/workitems")) {
          return jsonResponse({ value: [] })
        }
        return jsonResponse({ value: [] })
      }, seen),
    })
    const first = await reader.readPullRequests()
    expect(first.ok).toBe(true)
    if (!first.ok) return
    expect(seen.some((url) => url.includes("/threads"))).toBe(false)
    expect(first.value.pullRequests).toEqual([
      expect.objectContaining({ id: 1842, project: "Beta", threads: [] }),
    ])
    const afterProjects = seen.filter((url) => url.includes("/_apis/projects")).length
    const second = await reader.readThreads(first.value)
    expect(second.ok).toBe(true)
    if (!second.ok) return
    const threadUrls = seen.filter((url) => url.includes("/threads"))
    expect(threadUrls.length).toBeGreaterThan(0)
    expect(threadUrls.every((url) => url.includes("/pullRequests/1842/threads"))).toBe(true)
    expect(seen.filter((url) => url.includes("/_apis/projects")).length).toBe(afterProjects)
    expect(second.value.pullRequests[0]?.threads[0]?.comments[0]?.text).toBe("Please keep returnUrl.")
  })

  it("produces the CLAUDE_ADO_PAT message when the token is missing", async () => {
    const reader = adoReader({ env: {}, fetch: async () => jsonResponse({}) })
    const result = await reader.readBoard()
    expect(result).toEqual({ ok: false, message: missingTokenMessage })
    expect(result.ok === false && result.message.includes("CLAUDE_ADO_PAT")).toBe(true)
  })

  it("produces the ADO_ORGANIZATION message when the organization is missing", async () => {
    const reader = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "" },
      fetch: async () => jsonResponse({}),
    })
    const result = await reader.readBoard()
    expect(result.ok === false && result.message.includes("ADO_ORGANIZATION")).toBe(true)
  })

  it("prefers the thread iteration commit", async () => {
    const requested: string[] = []
    const reader = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      fetch: async (input) => {
        requested.push(input)
        const url = new URL(input)
        if (url.pathname.includes("/threads")) return jsonResponse({ value: [textThread()] })
        if (url.pathname.includes("/iterations/2")) return jsonResponse({ sourceRefCommit: { commitId: "iteration-commit" } })
        if (url.pathname.includes("/items")) {
          expect(url.searchParams.get("versionDescriptor.version")).toBe("iteration-commit")
          return jsonResponse({
            content: Array.from({ length: 20 }, (_, index) => `line ${index + 1}`).join("\n"),
          })
        }
        return jsonResponse({ value: [] })
      },
    })
    const result = await reader.loadCode({
      project: "Beta",
      repositoryId: "repo-api",
      pullRequestId: 1842,
      threadId: 12,
      lastMergeSourceCommit: "merge-commit",
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.codeFailed).toBe(false)
    expect(result.value.code?.lines.some((line) => line.highlighted && line.number === 10)).toBe(true)
    expect(requested.some((url) => url.includes("iteration-commit"))).toBe(true)
    assertNoToken(result)
  })

  it("falls back to lastMergeSourceCommit", async () => {
    const reader = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      fetch: async (input) => {
        const url = new URL(input)
        if (url.pathname.includes("/threads")) {
          return jsonResponse({
            value: [textThread({ pullRequestThreadContext: undefined })],
          })
        }
        if (url.pathname.includes("/items")) {
          expect(url.searchParams.get("versionDescriptor.version")).toBe("merge-commit")
          return jsonResponse({ content: "const x = 1\n" })
        }
        return jsonResponse({ value: [] })
      },
    })
    const result = await reader.loadCode({
      project: "Beta",
      repositoryId: "repo-api",
      pullRequestId: 1842,
      threadId: 12,
      lastMergeSourceCommit: "merge-commit",
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.codeFailed).toBe(false)
  })

  it("returns comments plus the code-selection failure when the file request fails", async () => {
    const reader = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      fetch: async (input) => {
        const url = new URL(input)
        if (url.pathname.includes("/threads")) return jsonResponse({ value: [textThread()] })
        if (url.pathname.includes("/iterations/2")) return jsonResponse({ sourceRefCommit: { commitId: "iteration-commit" } })
        if (url.pathname.includes("/items")) return jsonResponse({ message: "missing" }, { status: 404 })
        return jsonResponse({ value: [] })
      },
    })
    const result = await reader.loadCode({
      project: "Beta",
      repositoryId: "repo-api",
      pullRequestId: 1842,
      threadId: 12,
      lastMergeSourceCommit: "merge-commit",
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.comments[0]?.text).toBe("Please keep returnUrl.")
    expect(result.value.codeFailed).toBe(true)
    expect(result.value.message).toBe(codeSelectionFailedMessage)
    assertNoToken(result)
  })

  it("returns a person from identity search and drops a group", async () => {
    const seen: string[] = []
    const result = await searchIdentities("pa", {
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      fetch: async (input) => {
        seen.push(input)
        return jsonResponse({
          value: [
            { id: "person-1", providerDisplayName: "Paul", isContainer: false },
            { id: "group-1", providerDisplayName: "Developers", isContainer: true },
          ],
        })
      },
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    assertNoToken(result)
    expect(result.value).toEqual([
      {
        id: "person-1",
        displayName: "Paul",
        imageUrl: "https://dev.azure.com/example/_api/_common/identityImage?id=person-1",
      },
    ])
    expect(seen).toHaveLength(1)
    const url = new URL(seen[0] ?? "")
    expect(url.origin + url.pathname).toBe("https://vssps.dev.azure.com/example/_apis/identities")
    expect(url.searchParams.get("searchFilter")).toBe("General")
    expect(url.searchParams.get("filterValue")).toBe("pa")
    expect(url.searchParams.get("queryMembership")).toBe("None")
    expect(url.searchParams.get("api-version")).toBe("7.1")
  })

  it("caps identity search at 20 people", async () => {
    const people = Array.from({ length: 21 }, (_, index) => ({
      id: `person-${index + 1}`,
      providerDisplayName: `Person ${index + 1}`,
      isContainer: false,
    }))
    const result = await searchIdentities("pe", {
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      fetch: async () => jsonResponse({ value: people }),
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    assertNoToken(result)
    expect(result.value).toHaveLength(20)
    expect(result.value.map((person) => person.id)).toEqual(people.slice(0, 20).map((person) => person.id))
    expect(result.value.some((person) => person.id === "person-21")).toBe(false)
  })

  it("does not request identities for one character", async () => {
    let called = false
    const result = await searchIdentities(" p ", {
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      fetch: async () => {
        called = true
        return jsonResponse({ value: [] })
      },
    })
    expect(called).toBe(false)
    expect(result).toEqual({ ok: true, value: [] })
  })

  it("keeps a fake token out of a 401 message", async () => {
    const reader = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      fetch: async () => jsonResponse({ message: "nope" }, { status: 401 }),
    })
    const result = await reader.readBoard()
    expect(result).toEqual({ ok: false, message: rejectedTokenMessage })
    assertNoToken(result)
  })

  it("queries teammate creators, skips teammate reviewers, and collapses duplicate pull request ids", async () => {
    const teammate = "user-teammate"
    const seen: string[] = []
    const theirs = {
      pullRequestId: 1910,
      title: "Team change",
      status: "active",
      isDraft: false,
      creationDate: "2026-07-03T12:00:00Z",
      createdBy: { id: teammate, displayName: "Pat Lee" },
      repository: { id: "repo-api", name: "api", project: { name: "Beta" } },
      reviewers: [{ id: me, vote: 0, isRequired: false }],
    }
    const reader = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      listTeammateIds: () => ({ ok: true, value: [me, teammate, teammate] }),
      fetch: routeFetch((url) => {
        if (url.pathname.endsWith("/_apis/connectionData")) {
          return jsonResponse({ authenticatedUser: { id: me, displayName: "Casey" } })
        }
        if (url.pathname.endsWith("/_apis/projects")) {
          return jsonResponse({ value: [{ name: "Beta" }] })
        }
        if (url.pathname.includes("/Beta/_apis/git/pullrequests")) {
          const creatorId = url.searchParams.get("searchCriteria.creatorId")
          const reviewerId = url.searchParams.get("searchCriteria.reviewerId")
          if (creatorId === me) return jsonResponse({ value: [betaPullRequest()] })
          if (reviewerId === me) return jsonResponse({ value: [theirs] })
          if (creatorId === teammate) return jsonResponse({ value: [theirs] })
          if (reviewerId === teammate) {
            return jsonResponse({
              value: [{ ...theirs, pullRequestId: 2222, createdBy: { id: "outsider", displayName: "Out" } }],
            })
          }
        }
        if (url.pathname.includes("/workitems")) return jsonResponse({ value: [] })
        return jsonResponse({ value: [] })
      }, seen),
    })
    const result = await reader.readPullRequests()
    expect(result.ok).toBe(true)
    if (!result.ok) return
    assertNoToken(result)
    const pullUrls = seen.filter((url) => url.includes("/_apis/git/pullrequests"))
    expect(pullUrls.filter((url) => url.includes(`searchCriteria.creatorId=${me}`))).toHaveLength(1)
    expect(pullUrls.filter((url) => url.includes(`searchCriteria.creatorId=${teammate}`))).toHaveLength(1)
    expect(pullUrls.some((url) => url.includes(`searchCriteria.reviewerId=${teammate}`))).toBe(false)
    expect(result.value.pullRequests.map((item) => item.id).sort((a, b) => a - b)).toEqual([1842, 1910])
    expect(result.value.teammateIds).toEqual([me, teammate, teammate])
  })

  it("keeps two active pull requests that share an id in different repositories", async () => {
    const teammate = "user-teammate"
    const mine = {
      pullRequestId: 1910,
      title: "Mine in api",
      status: "active",
      isDraft: false,
      creationDate: "2026-07-03T12:00:00Z",
      createdBy: { id: me, displayName: "Casey" },
      repository: { id: "repo-api", name: "api", project: { name: "Beta" } },
      reviewers: [],
    }
    const theirs = {
      pullRequestId: 1910,
      title: "Theirs in web",
      status: "active",
      isDraft: false,
      creationDate: "2026-07-04T12:00:00Z",
      createdBy: { id: teammate, displayName: "Pat Lee" },
      repository: { id: "repo-web", name: "web", project: { name: "Beta" } },
      reviewers: [],
    }
    const reader = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      listTeammateIds: () => ({ ok: true, value: [teammate] }),
      fetch: routeFetch((url) => {
        if (url.pathname.endsWith("/_apis/connectionData")) {
          return jsonResponse({ authenticatedUser: { id: me, displayName: "Casey" } })
        }
        if (url.pathname.endsWith("/_apis/projects")) {
          return jsonResponse({ value: [{ name: "Beta" }] })
        }
        if (url.pathname.includes("/Beta/_apis/git/pullrequests")) {
          const creatorId = url.searchParams.get("searchCriteria.creatorId")
          if (creatorId === me) return jsonResponse({ value: [mine] })
          if (creatorId === teammate) return jsonResponse({ value: [theirs] })
        }
        if (url.pathname.includes("/workitems")) return jsonResponse({ value: [] })
        return jsonResponse({ value: [] })
      }),
    })
    const result = await reader.readPullRequests()
    expect(result.ok).toBe(true)
    if (!result.ok) return
    assertNoToken(result)
    expect(result.value.pullRequests.map((item) => item.id)).toEqual([1910, 1910])
    expect(result.value.pullRequests.map((item) => item.repositoryId).sort()).toEqual(["repo-api", "repo-web"])
    expect(result.value.pullRequests.map((item) => item.title).sort()).toEqual(["Mine in api", "Theirs in web"])
  })

  it("still returns the current user's pull requests when the roster cannot be read", async () => {
    const seen: string[] = []
    const reader = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      listTeammateIds: () => ({ ok: false, message: rosterReadFailureMessage }),
      fetch: routeFetch((url) => {
        if (url.pathname.endsWith("/_apis/connectionData")) {
          return jsonResponse({ authenticatedUser: { id: me, displayName: "Casey" } })
        }
        if (url.pathname.endsWith("/_apis/projects")) {
          return jsonResponse({ value: [{ name: "Beta" }] })
        }
        if (url.pathname.includes("/Beta/_apis/git/pullrequests") && url.search.includes("creatorId")) {
          return jsonResponse({ value: [betaPullRequest()] })
        }
        if (url.pathname.includes("/workitems")) return jsonResponse({ value: [] })
        return jsonResponse({ value: [] })
      }, seen),
    })
    const result = await reader.readPullRequests()
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.pullRequests.map((item) => item.id)).toEqual([1842])
    expect(result.value.rosterError).toBe(rosterReadFailureMessage)
    expect(result.value.teammateIds).toEqual([])
    expect(seen.some((url) => url.includes("/Beta/_apis/git/pullrequests"))).toBe(true)
  })

  it("requests only the queries for each scope, and all three kinds when the scope is omitted", async () => {
    const teammate = "user-teammate"
    const scopes = [undefined, "full", "created", "reviewer", "team", "replies"] as const
    for (const scope of scopes) {
      const seen: string[] = []
      let rosterReads = 0
      const reader = adoReader({
        env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
        onError() {},
        listTeammateIds: () => {
          rosterReads += 1
          return { ok: true, value: [me, teammate, teammate] }
        },
        fetch: routeFetch((url) => {
          if (url.pathname.endsWith("/_apis/connectionData")) {
            return jsonResponse({ authenticatedUser: { id: me, displayName: "Casey" } })
          }
          if (url.pathname.endsWith("/_apis/projects")) {
            return jsonResponse({ value: [{ name: "Beta" }] })
          }
          if (url.pathname.includes("/workitems")) return jsonResponse({ value: [] })
          return jsonResponse({ value: [] })
        }, seen),
      })
      const result = scope === undefined ? await reader.readPullRequests() : await reader.readPullRequests(scope)
      expect(result.ok).toBe(true)
      const queries = seen.filter((url) => url.includes("/_apis/git/pullrequests") && url.includes("searchCriteria."))
      const creators = queries.filter((url) => url.includes(`searchCriteria.creatorId=${me}`))
      const reviewers = queries.filter((url) => url.includes(`searchCriteria.reviewerId=${me}`))
      const teammates = queries.filter((url) => url.includes(`searchCriteria.creatorId=${teammate}`))
      const teammateReviewers = queries.filter((url) => url.includes(`searchCriteria.reviewerId=${teammate}`))
      expect(teammateReviewers).toEqual([])
      const kind = scope ?? "full"
      if (kind === "full") {
        expect(creators).toHaveLength(1)
        expect(reviewers).toHaveLength(1)
        expect(teammates).toHaveLength(1)
        expect(queries).toHaveLength(3)
        expect(rosterReads).toBe(1)
      } else if (kind === "created") {
        expect(queries).toEqual(creators)
        expect(creators).toHaveLength(1)
        expect(rosterReads).toBe(0)
      } else if (kind === "reviewer") {
        expect(queries).toEqual(reviewers)
        expect(reviewers).toHaveLength(1)
        expect(rosterReads).toBe(0)
      } else if (kind === "team") {
        expect(reviewers).toHaveLength(0)
        expect(creators).toHaveLength(1)
        expect(teammates).toHaveLength(1)
        expect(queries).toHaveLength(2)
        expect(rosterReads).toBe(1)
      } else {
        expect(creators).toHaveLength(0)
        expect(reviewers).toHaveLength(1)
        expect(teammates).toHaveLength(1)
        expect(queries).toHaveLength(2)
        expect(rosterReads).toBe(1)
      }
    }
  })

  it("keeps reviewer pull requests when the roster fails on a replies read", async () => {
    const seen: string[] = []
    const review = {
      pullRequestId: 1915,
      title: "Needs review",
      status: "active",
      isDraft: false,
      creationDate: "2026-07-02T12:00:00Z",
      createdBy: { id: "someone", displayName: "Riley" },
      repository: { id: "repo-api", name: "api", project: { name: "Beta" } },
      reviewers: [{ id: me, vote: 0, isRequired: false }],
    }
    const reader = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      listTeammateIds: () => ({ ok: false, message: rosterReadFailureMessage }),
      fetch: routeFetch((url) => {
        if (url.pathname.endsWith("/_apis/connectionData")) {
          return jsonResponse({ authenticatedUser: { id: me, displayName: "Casey" } })
        }
        if (url.pathname.endsWith("/_apis/projects")) {
          return jsonResponse({ value: [{ name: "Beta" }] })
        }
        if (url.pathname.includes("/Beta/_apis/git/pullrequests") && url.searchParams.get("searchCriteria.reviewerId") === me) {
          return jsonResponse({ value: [review] })
        }
        if (url.pathname.includes("/Beta/_apis/git/pullrequests") && url.searchParams.get("searchCriteria.creatorId")) {
          return jsonResponse({ value: [betaPullRequest()] })
        }
        if (url.pathname.includes("/workitems")) return jsonResponse({ value: [] })
        return jsonResponse({ value: [] })
      }, seen),
    })
    const result = await reader.readPullRequests("replies")
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.pullRequests.map((item) => item.id)).toEqual([1915])
    expect(result.value.rosterError).toBe(rosterReadFailureMessage)
    expect(result.value.teammateIds).toEqual([])
    expect(seen.some((url) => url.includes(`searchCriteria.creatorId=${me}`))).toBe(false)
    expect(seen.some((url) => url.includes(`searchCriteria.reviewerId=${me}`))).toBe(true)
  })
})
