import { beforeEach, describe, expect, it, vi } from "vitest"
import {
  avatarSrc,
  buildBoard,
  codeSelectionFailedMessage,
  projectBuildForbiddenMessage,
  projectFailureMessage,
  emptyReplyMessage,
  maxReplyCharacters,
  missingTokenMessage,
  rejectedGraphTokenMessage,
  rejectedThreadsWriteMessage,
  rejectedTokenMessage,
  replyTooLongMessage,
  rosterReadFailureMessage,
} from "~/modules/board-policy/board-policy"
import {
  createAdoReader,
  graphApiVersion,
  identityImageUrl,
  resetGraphUserCache,
  searchIdentities,
  type AdoReaderOptions,
} from "./client"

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
    expect(first.value.displayName).toBe("Casey")
    expect(first.value.imageUrl).toBe(avatarSrc(identityImageUrl(me, "example")))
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

  it("returns an empty display name when authenticatedUser has no name", async () => {
    const reader = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      fetch: routeFetch((url) => {
        if (url.pathname.endsWith("/_apis/connectionData")) {
          return jsonResponse({ authenticatedUser: { id: me } })
        }
        if (url.pathname.endsWith("/_apis/projects")) {
          return jsonResponse({ value: [] })
        }
        return jsonResponse({ value: [] })
      }),
    })
    const first = await reader.readPullRequests()
    expect(first.ok).toBe(true)
    if (!first.ok) return
    expect(first.value.displayName).toBe("")
    expect(first.value.imageUrl).toBe(avatarSrc(identityImageUrl(me, "example")))
  })

  it("uses providerDisplayName then customDisplayName when displayName is missing", async () => {
    const provider = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      fetch: routeFetch((url) => {
        if (url.pathname.endsWith("/_apis/connectionData")) {
          return jsonResponse({ authenticatedUser: { id: me, providerDisplayName: "Casey From Provider" } })
        }
        if (url.pathname.endsWith("/_apis/projects")) {
          return jsonResponse({ value: [] })
        }
        return jsonResponse({ value: [] })
      }),
    })
    const fromProvider = await provider.readPullRequests()
    expect(fromProvider.ok).toBe(true)
    if (!fromProvider.ok) return
    expect(fromProvider.value.displayName).toBe("Casey From Provider")

    const custom = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      fetch: routeFetch((url) => {
        if (url.pathname.endsWith("/_apis/connectionData")) {
          return jsonResponse({ authenticatedUser: { id: me, customDisplayName: "Casey Custom" } })
        }
        if (url.pathname.endsWith("/_apis/projects")) {
          return jsonResponse({ value: [] })
        }
        return jsonResponse({ value: [] })
      }),
    })
    const fromCustom = await custom.readPullRequests()
    expect(fromCustom.ok).toBe(true)
    if (!fromCustom.ok) return
    expect(fromCustom.value.displayName).toBe("Casey Custom")
  })

  it("proxies identityImage from connectionData once and never hits /api/me or Graph MemberAvatars for Me", async () => {
    const seen: string[] = []
    const reader = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      fetch: routeFetch((url) => {
        if (url.pathname.endsWith("/_apis/connectionData")) {
          return jsonResponse({
            authenticatedUser: {
              id: me,
              displayName: "Casey",
              imageUrl: "https://dev.azure.com/example/_apis/GraphProfile/MemberAvatars/casey",
            },
          })
        }
        if (url.pathname.endsWith("/_apis/projects")) {
          return jsonResponse({ value: [] })
        }
        return jsonResponse({ value: [] })
      }, seen),
    })
    const first = await reader.readPullRequests()
    expect(first.ok).toBe(true)
    if (!first.ok) return
    expect(seen.filter((url) => url.includes("/_apis/connectionData")).length).toBe(1)
    expect(seen.some((url) => url.includes("/api/me"))).toBe(false)
    expect(seen.some((url) => url.includes("MemberAvatars"))).toBe(false)
    expect(first.value.imageUrl).toBe(avatarSrc(identityImageUrl(me, "example")))
    expect(first.value.imageUrl).toContain("identityImage")
    expect(first.value.userId).toBe(me)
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

  describe("searchIdentities", () => {
    beforeEach(() => {
      resetGraphUserCache()
    })

    const keys: Record<string, string> = {
      "aad.paul": "person-1",
      "aad.madison": "person-madison",
      "aad.lee-madison": "person-lee-madison",
      "aad.unique-madison": "person-unique-madison",
      "aad.calvin": "person-calvin",
      "aad.caleb": "person-caleb",
      "aad.calhoun": "person-calhoun",
    }

    const directory = [
      {
        descriptor: "aad.paul",
        displayName: "Paul",
        subjectKind: "user",
        mailAddress: "paul@example.com",
        principalName: "paul@example.com",
        id: "graph-id-not-vsid",
      },
      { descriptor: "vssgp.devs", displayName: "Developers", subjectKind: "group" },
      { descriptor: "aad.madison", displayName: "Smith, Madison", subjectKind: "user" },
      { descriptor: "aad.lee-madison", displayName: "Lee,Madison", subjectKind: "user" },
      {
        descriptor: "aad.unique-madison",
        displayName: "",
        subjectKind: "user",
        mailAddress: "madison@example.com",
        principalName: "madison@example.com",
      },
      { descriptor: "aad.calvin", displayName: "Calvin Hart", subjectKind: "user" },
      { descriptor: "aad.caleb", displayName: "Caleb Ortiz", subjectKind: "user" },
      { descriptor: "aad.calhoun", displayName: "Calhoun Reed", subjectKind: "user" },
    ]

    function graphFetch(
      pages: unknown[][],
      options: { keys?: Record<string, string>; seen?: string[] } = {},
    ) {
      const storageKeys = options.keys ?? keys
      const seen = options.seen
      let page = 0
      return async (input: string) => {
        seen?.push(input)
        const url = new URL(input)
        if (url.pathname.endsWith("/_apis/graph/users")) {
          const body = { value: pages[page] ?? [] }
          const headers: Record<string, string> = {}
          if (page < pages.length - 1) headers["x-ms-continuationtoken"] = `page-${page + 1}`
          page += 1
          return jsonResponse(body, { headers })
        }
        if (url.pathname.includes("/_apis/graph/storagekeys/")) {
          const descriptor = decodeURIComponent(url.pathname.split("/").pop() ?? "")
          const id = storageKeys[descriptor]
          if (!id) return jsonResponse({ value: "" }, { status: 404 })
          return jsonResponse({ value: id })
        }
        return jsonResponse({ value: [] })
      }
    }

    it("returns a person from Graph users and drops a group", async () => {
      const seen: string[] = []
      const result = await searchIdentities("pa", {
        env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
        onError() {},
        fetch: graphFetch([directory], { seen }),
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
      expect(JSON.stringify(result.value)).not.toContain("graph-id-not-vsid")
      const usersUrl = seen.map((item) => new URL(item)).find((url) => url.pathname.endsWith("/_apis/graph/users"))
      expect(usersUrl?.origin + (usersUrl?.pathname ?? "")).toBe("https://vssps.dev.azure.com/example/_apis/graph/users")
      expect(usersUrl?.searchParams.get("api-version")).toBe(graphApiVersion)
      expect(seen.some((item) => item.includes("/_apis/identities"))).toBe(false)
      expect(seen.some((item) => item.toLowerCase().includes("identitypicker"))).toBe(false)
    })

    it("matches given-name prefixes, last-name prefixes, and mixed case", async () => {
      const seen: string[] = []
      const fetchImpl = graphFetch([directory], { seen })
      const mad = await searchIdentities("mad", {
        env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
        onError() {},
        fetch: fetchImpl,
      })
      expect(mad.ok).toBe(true)
      if (!mad.ok) return
      expect(mad.value.map((person) => person.id)).toEqual([
        "person-madison",
        "person-lee-madison",
        "person-unique-madison",
      ])
      expect(mad.value.map((person) => person.displayName)).toEqual([
        "Smith, Madison",
        "Lee,Madison",
        "madison@example.com",
      ])

      const cal = await searchIdentities("Cal", {
        env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
        onError() {},
        fetch: fetchImpl,
      })
      expect(cal.ok).toBe(true)
      if (!cal.ok) return
      expect(cal.value.map((person) => person.displayName)).toEqual(["Calvin Hart", "Caleb Ortiz", "Calhoun Reed"])

      const last = await searchIdentities("smi", {
        env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
        onError() {},
        fetch: fetchImpl,
      })
      expect(last.ok).toBe(true)
      if (!last.ok) return
      expect(last.value.map((person) => person.displayName)).toEqual(["Smith, Madison"])

      const mixed = await searchIdentities("MAD", {
        env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
        onError() {},
        fetch: fetchImpl,
      })
      expect(mixed.ok).toBe(true)
      if (!mixed.ok) return
      expect(mixed.value).toEqual(mad.value)
      assertNoToken(mixed)

      const substring = await searchIdentities("dison", {
        env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
        onError() {},
        fetch: fetchImpl,
      })
      expect(substring.ok).toBe(true)
      if (!substring.ok) return
      expect(substring.value).toEqual([])

      const unique = await searchIdentities("madison@", {
        env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
        onError() {},
        fetch: fetchImpl,
      })
      expect(unique.ok).toBe(true)
      if (!unique.ok) return
      expect(unique.value.map((person) => person.id)).toEqual(["person-unique-madison"])
      expect(unique.value.map((person) => person.displayName)).toEqual(["madison@example.com"])

      const userCalls = seen.filter((item) => new URL(item).pathname.endsWith("/_apis/graph/users"))
      expect(userCalls).toHaveLength(1)
    })

    it("does not return the Graph directory as a dump", async () => {
      const result = await searchIdentities("mad", {
        env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
        onError() {},
        fetch: graphFetch([directory]),
      })
      expect(result.ok).toBe(true)
      if (!result.ok) return
      expect(result.value).toHaveLength(3)
      expect(JSON.stringify(result)).not.toContain("Calvin Hart")
      expect(JSON.stringify(result)).not.toContain("Developers")
      expect(JSON.stringify(result)).not.toContain("aad.calvin")
      assertNoToken(result)
    })

    it("walks Graph continuation until prefix matches are filled", async () => {
      const seen: string[] = []
      const page1 = [{ descriptor: "aad.paul", displayName: "Paul", subjectKind: "user" }]
      const page2 = [
        { descriptor: "aad.calvin", displayName: "Calvin Hart", subjectKind: "user" },
        { descriptor: "aad.caleb", displayName: "Caleb Ortiz", subjectKind: "user" },
      ]
      const result = await searchIdentities("Cal", {
        env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
        onError() {},
        fetch: graphFetch([page1, page2], { seen }),
      })
      expect(result.ok).toBe(true)
      if (!result.ok) return
      expect(result.value.map((person) => person.displayName)).toEqual(["Calvin Hart", "Caleb Ortiz"])
      const userCalls = seen.filter((item) => new URL(item).pathname.endsWith("/_apis/graph/users"))
      expect(userCalls).toHaveLength(2)
      expect(new URL(userCalls[1] ?? "").searchParams.get("continuationToken")).toBe("page-1")
    })

    it("resolves storage keys in parallel", async () => {
      const inner = graphFetch([directory])
      let inflight = 0
      let peak = 0
      const result = await searchIdentities("Cal", {
        env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
        onError() {},
        fetch: async (input) => {
          const url = new URL(input)
          if (url.pathname.includes("/_apis/graph/storagekeys/")) {
            inflight += 1
            peak = Math.max(peak, inflight)
            await new Promise((resolve) => setTimeout(resolve, 20))
            inflight -= 1
          }
          return inner(input)
        },
      })
      expect(result.ok).toBe(true)
      if (!result.ok) return
      expect(result.value.map((person) => person.id)).toEqual(["person-calvin", "person-caleb", "person-calhoun"])
      expect(peak).toBeGreaterThan(1)
    })

    it("caps identity search at 20 people", async () => {
      const people = Array.from({ length: 21 }, (_, index) => ({
        descriptor: `aad.person-${index + 1}`,
        displayName: `Person ${index + 1}`,
        subjectKind: "user",
      }))
      const storageKeys = Object.fromEntries(people.map((person, index) => [person.descriptor, `person-${index + 1}`]))
      const result = await searchIdentities("pe", {
        env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
        onError() {},
        fetch: graphFetch([people], { keys: storageKeys }),
      })
      expect(result.ok).toBe(true)
      if (!result.ok) return
      assertNoToken(result)
      expect(result.value).toHaveLength(20)
      expect(result.value.map((person) => person.id)).toEqual(people.slice(0, 20).map((_, index) => `person-${index + 1}`))
      expect(result.value.some((person) => person.id === "person-21")).toBe(false)
    })

    it("does not request Azure DevOps for one character", async () => {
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

    it("skips a person when storagekeys fails and keeps other prefix hits", async () => {
      const inner = graphFetch([directory])
      const result = await searchIdentities("mad", {
        env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
        onError() {},
        fetch: async (input) => {
          const url = new URL(input)
          if (url.pathname.includes("/_apis/graph/storagekeys/aad.madison")) {
            return jsonResponse({ message: "nope" }, { status: 500 })
          }
          return inner(input)
        },
      })
      expect(result.ok).toBe(true)
      if (!result.ok) return
      expect(result.value.map((person) => person.id)).toEqual(["person-lee-madison", "person-unique-madison"])
      expect(result.value.map((person) => person.displayName)).toEqual(["Lee,Madison", "madison@example.com"])
    })

    it("names Graph (Read) when Graph users reject the token", async () => {
      const result = await searchIdentities("mad", {
        env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
        onError() {},
        fetch: async () => jsonResponse({ message: "nope" }, { status: 401 }),
      })
      expect(result).toEqual({ ok: false, message: rejectedGraphTokenMessage })
      expect(result).not.toEqual({ ok: false, message: rejectedTokenMessage })
    })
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

describe("pull request thread writes", () => {
  const target = {
    project: "Beta",
    repositoryId: "repo-api",
    pullRequestId: 1842,
    threadId: 12,
  }

  function postedComment(extra: Record<string, unknown> = {}) {
    return {
      id: 9,
      content: "Landed.",
      publishedDate: "2026-07-15T21:00:00Z",
      commentType: 1,
      author: {
        id: me,
        displayName: "Casey Nguyen",
        imageUrl: "https://dev.azure.com/example/_apis/GraphProfile/MemberAvatars/casey",
      },
      authorization: fakeToken,
      ...extra,
    }
  }

  function recordingFetch(response: Response) {
    const calls: { url: string; method: string; body: string; headers: Headers }[] = []
    const fetchImpl = async (input: string, init?: RequestInit) => {
      calls.push({
        url: input,
        method: init?.method ?? "GET",
        body: typeof init?.body === "string" ? init.body : "",
        headers: new Headers(init?.headers),
      })
      return response
    }
    return { calls, fetchImpl }
  }

  function assertClean(value: unknown) {
    const text = JSON.stringify(value)
    expect(text.includes(fakeToken)).toBe(false)
    expect(text.toLowerCase().includes("authorization")).toBe(false)
    expect(text.includes("Basic ")).toBe(false)
  }

  it("posts trimmed text and maps the comment without the token", async () => {
    vi.useFakeTimers({ toFake: ["Date"] })
    vi.setSystemTime(new Date("2026-07-17T17:00:00Z"))
    try {
      const { calls, fetchImpl } = recordingFetch(jsonResponse(postedComment()))
      const reader = adoReader({
        env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
        onError() {},
        fetch: fetchImpl,
      })
      const result = await reader.replyToThread({ ...target, content: "  Landed.  " })
      expect(calls).toHaveLength(1)
      expect(calls[0]?.method).toBe("POST")
      expect(calls[0]?.url).toBe(
        "https://dev.azure.com/example/Beta/_apis/git/repositories/repo-api/pullRequests/1842/threads/12/comments?api-version=7.1",
      )
      expect(JSON.parse(calls[0]?.body ?? "")).toEqual({ content: "Landed.", commentType: 1 })
      expect(calls[0]?.headers.get("content-type")).toBe("application/json")
      expect(result.ok).toBe(true)
      if (!result.ok) return
      expect(result.value.text).toBe("Landed.")
      expect(result.value.authorName).toBe("Casey Nguyen")
      expect(result.value.publishedAt).toBe("Jul 15, 2026, 4:00 PM CDT")
      expect(result.value.imageUrl?.startsWith("/api/avatar?url=")).toBe(true)
      assertClean(result)
    } finally {
      vi.useRealTimers()
    }
  })

  it("patches fixed and no other fields", async () => {
    const { calls, fetchImpl } = recordingFetch(jsonResponse({ status: "fixed", token: fakeToken }))
    const reader = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      fetch: fetchImpl,
    })
    const result = await reader.resolveThread(target)
    expect(result).toEqual({ ok: true, value: true })
    expect(calls).toHaveLength(1)
    expect(calls[0]?.method).toBe("PATCH")
    expect(calls[0]?.url).toBe(
      "https://dev.azure.com/example/Beta/_apis/git/repositories/repo-api/pullRequests/1842/threads/12?api-version=7.1",
    )
    expect(JSON.parse(calls[0]?.body ?? "")).toEqual({ status: "fixed" })
    expect(Object.keys(JSON.parse(calls[0]?.body ?? ""))).toEqual(["status"])
    assertClean(result)
  })

  it("does not fetch an empty or over-length reply", async () => {
    let called = false
    const reader = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      fetch: async () => {
        called = true
        return jsonResponse({})
      },
    })
    expect(await reader.replyToThread({ ...target, content: "  \n  " })).toEqual({
      ok: false,
      message: emptyReplyMessage,
    })
    expect(await reader.replyToThread({ ...target, content: "a".repeat(maxReplyCharacters + 1) })).toEqual({
      ok: false,
      message: replyTooLongMessage,
    })
    expect(called).toBe(false)
    const boundary = recordingFetch(jsonResponse(postedComment({ content: "a".repeat(maxReplyCharacters) })))
    const allowed = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      fetch: boundary.fetchImpl,
    })
    const result = await allowed.replyToThread({ ...target, content: "a".repeat(maxReplyCharacters) })
    expect(boundary.calls).toHaveLength(1)
    expect(result.ok).toBe(true)
  })

  it("uses the threads write message on 403 and the rejected-token message on 401", async () => {
    const forbidden = recordingFetch(jsonResponse({ message: fakeToken }, { status: 403 }))
    const denied = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      fetch: forbidden.fetchImpl,
    })
    const forbiddenResult = await denied.replyToThread({ ...target, content: "Landed." })
    expect(forbiddenResult).toEqual({ ok: false, message: rejectedThreadsWriteMessage })
    assertClean(forbiddenResult)
    const unauthorized = recordingFetch(jsonResponse({ message: fakeToken }, { status: 401 }))
    const rejected = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      fetch: unauthorized.fetchImpl,
    })
    const rejectedResult = await rejected.resolveThread(target)
    expect(rejectedResult).toEqual({ ok: false, message: rejectedTokenMessage })
    assertClean(rejectedResult)
  })
})

describe("wounded pipelines reader", () => {
  function definition(name: string, result: string | null, extras: Record<string, unknown> = {}) {
    return {
      id: name.length,
      name,
      path: name === "Nested" ? "\\Tools\\CI" : "\\",
      queueStatus: extras.queueStatus ?? "enabled",
      project: { name: "Beta" },
      ...(result === null
        ? {}
        : {
            latestBuild: {
              id: 88,
              buildNumber: "2024",
              result,
              status: result ? "completed" : "inProgress",
              finishTime: "2026-07-15T20:30:00Z",
              _links: { web: { href: "https://dev.azure.com/example/Beta/_build/results?buildId=88&view=results" } },
            },
          }),
      ...extras,
    }
  }

  it("keeps a failed latest run and drops succeeded, canceled, in-progress, and never-run", async () => {
    const seen: string[] = []
    const reader = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      listProjects: () => ({ ok: true, value: [{ id: "proj-beta", name: "Beta" }] }),
      fetch: routeFetch((url) => {
        if (url.pathname.endsWith("/_apis/build/definitions")) {
          return jsonResponse({
            value: [
              definition("Red", "failed"),
              definition("Green", "succeeded"),
              definition("Stopped", "canceled"),
              definition("Partial", "partiallySucceeded"),
              definition("Running", null, { latestBuild: { id: 5, status: "inProgress", result: null } }),
              definition("New", null),
              definition("Paused", "failed", { queueStatus: "paused" }),
            ],
          })
        }
        return undefined
      }, seen),
    })
    const result = await reader.readWoundedPipelines()
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.cards.map((card) => card.name)).toEqual(["Red", "Paused"])
    expect(result.value.noProjectsSaved).toBe(false)
    expect(seen.some((url) => url.includes("includeLatestBuilds=true"))).toBe(true)
    expect(seen.some((url) => url.includes("api-version=7.1"))).toBe(true)
    expect(JSON.stringify(result).includes(fakeToken)).toBe(false)
  })

  it("does not call the build API when no projects are saved", async () => {
    const seen: string[] = []
    const reader = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      listProjects: () => ({ ok: true, value: [] }),
      fetch: async (input) => {
        seen.push(input)
        return jsonResponse({ value: [] })
      },
    })
    const result = await reader.readWoundedPipelines()
    expect(result).toEqual({ ok: true, value: { cards: [], errors: [], noProjectsSaved: true } })
    expect(seen).toEqual([])
  })

  it("maps 403 to Build (Read) and still reads pull requests", async () => {
    const reader = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      listProjects: () => ({ ok: true, value: [{ id: "proj-beta", name: "Beta" }] }),
      fetch: routeFetch((url) => {
        if (url.pathname.includes("/_apis/build/definitions")) return jsonResponse({ message: fakeToken }, { status: 403 })
        if (url.pathname.endsWith("/_apis/connectionData")) {
          return jsonResponse({ authenticatedUser: { id: me, displayName: "Casey" } })
        }
        if (url.pathname.endsWith("/_apis/projects")) return jsonResponse({ value: [] })
        return undefined
      }),
    })
    const wounded = await reader.readWoundedPipelines()
    expect(wounded.ok).toBe(true)
    if (!wounded.ok) return
    expect(wounded.value.errors.join(" ")).toContain("Build (Read)")
    expect(wounded.value.errors.join(" ")).not.toBe(projectFailureMessage("Beta"))
    const pulls = await reader.readPullRequests("created")
    expect(pulls.ok).toBe(true)
    if (!pulls.ok) return
    expect(pulls.value.pullRequests).toEqual([])
  })

  it("names the project that failed and keeps the other project's card", async () => {
    const reader = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      listProjects: () => ({
        ok: true,
        value: [
          { id: "proj-alpha", name: "Alpha" },
          { id: "proj-beta", name: "Beta" },
        ],
      }),
      fetch: routeFetch((url) => {
        if (url.pathname.includes("/Alpha/_apis/build/definitions")) return jsonResponse({}, { status: 500 })
        if (url.pathname.includes("/Beta/_apis/build/definitions")) {
          return jsonResponse({ value: [definition("Red", "failed")] })
        }
        return undefined
      }),
    })
    const result = await reader.readWoundedPipelines()
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.cards.map((card) => card.name)).toEqual(["Red"])
    expect(result.value.errors).toContain(projectFailureMessage("Alpha"))
  })

  it("keeps the other project's card when one project throws", async () => {
    const reader = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      listProjects: () => ({
        ok: true,
        value: [
          { id: "proj-alpha", name: "Alpha" },
          { id: "proj-beta", name: "Beta" },
        ],
      }),
      fetch: routeFetch((url) => {
        if (url.pathname.includes("/Alpha/_apis/build/definitions")) throw new Error("network down")
        if (url.pathname.includes("/Beta/_apis/build/definitions")) {
          return jsonResponse({ value: [definition("Red", "failed")] })
        }
        return undefined
      }),
    })
    const result = await reader.readWoundedPipelines()
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.cards.map((card) => card.name)).toEqual(["Red"])
    expect(result.value.errors).toContain(projectFailureMessage("Alpha"))
    expect(result.value.errors.join(" ")).not.toContain("network down")
  })

  it("rejects the wounded read when one project returns 401", async () => {
    const reader = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      listProjects: () => ({
        ok: true,
        value: [
          { id: "proj-alpha", name: "Alpha" },
          { id: "proj-beta", name: "Beta" },
        ],
      }),
      fetch: routeFetch((url) => {
        if (url.pathname.includes("/Alpha/_apis/build/definitions")) return jsonResponse({}, { status: 401 })
        if (url.pathname.includes("/Beta/_apis/build/definitions")) {
          return jsonResponse({ value: [definition("Red", "failed")] })
        }
        return undefined
      }),
    })
    const result = await reader.readWoundedPipelines()
    expect(result).toEqual({ ok: false, message: rejectedTokenMessage })
  })

  it("reads each saved project once and does not scan the organization", async () => {
    const seen: string[] = []
    const reader = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      listProjects: () => ({
        ok: true,
        value: [
          { id: "proj-alpha", name: "Alpha" },
          { id: "proj-beta", name: "Beta Tools" },
        ],
      }),
      fetch: routeFetch((url) => {
        if (url.pathname.includes("/_apis/build/definitions")) return jsonResponse({ value: [] })
        return undefined
      }, seen),
    })
    const result = await reader.readWoundedPipelines()
    expect(result).toEqual({ ok: true, value: { cards: [], errors: [], noProjectsSaved: false } })
    expect(seen).toHaveLength(2)
    for (const url of seen) {
      const parsed = new URL(url)
      expect(parsed.pathname.endsWith("/_apis/build/definitions")).toBe(true)
      expect(parsed.searchParams.get("includeLatestBuilds")).toBe("true")
      expect(parsed.searchParams.get("api-version")).toBe("7.1")
      expect(parsed.pathname.includes("/_apis/projects")).toBe(false)
      expect(parsed.pathname.toLowerCase().includes("release")).toBe(false)
    }
    expect(seen.some((url) => url.includes("/Alpha/_apis/build/definitions"))).toBe(true)
    expect(seen.some((url) => url.includes("/Beta%20Tools/_apis/build/definitions"))).toBe(true)
  })

  it("keeps at most four definition reads in flight", async () => {
    const releases: Array<() => void> = []
    const reader = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      listProjects: () => ({
        ok: true,
        value: Array.from({ length: 6 }, (_, index) => ({ id: `proj-${index}`, name: `Project ${index}` })),
      }),
      fetch: () =>
        new Promise((resolve) => {
          releases.push(() => resolve(jsonResponse({ value: [] })))
        }),
    })
    const pending = reader.readWoundedPipelines()
    await vi.waitFor(() => expect(releases).toHaveLength(4))
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(releases).toHaveLength(4)
    releases[0]?.()
    await vi.waitFor(() => expect(releases).toHaveLength(5))
    releases[1]?.()
    await vi.waitFor(() => expect(releases).toHaveLength(6))
    for (const release of releases.slice(2)) release()
    await expect(pending).resolves.toEqual({ ok: true, value: { cards: [], errors: [], noProjectsSaved: false } })
  })

  it("names Build (Read) for one forbidden project and keeps the other card", async () => {
    const reader = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      listProjects: () => ({
        ok: true,
        value: [
          { id: "proj-alpha", name: "Alpha" },
          { id: "proj-beta", name: "Beta" },
        ],
      }),
      fetch: routeFetch((url) => {
        if (url.pathname.includes("/Alpha/_apis/build/definitions")) return jsonResponse({}, { status: 403 })
        if (url.pathname.includes("/Beta/_apis/build/definitions")) return jsonResponse({ value: [definition("Red", "failed")] })
        return undefined
      }),
    })
    const result = await reader.readWoundedPipelines()
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.cards.map((card) => card.name)).toEqual(["Red"])
    expect(result.value.errors).toContain(projectBuildForbiddenMessage("Alpha"))
    expect(result.value.errors.join(" ")).not.toContain("Code (Read)")
  })

  it("follows a continuation token for one project's definitions", async () => {
    const seen: string[] = []
    const reader = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      listProjects: () => ({ ok: true, value: [{ id: "proj-beta", name: "Beta" }] }),
      fetch: routeFetch((url) => {
        if (!url.pathname.includes("/_apis/build/definitions")) return undefined
        if (url.searchParams.get("continuationToken") === "page-2") {
          return jsonResponse({
            value: [{ ...definition("Second", "failed"), id: 2 }],
          })
        }
        return jsonResponse(
          { value: [{ ...definition("First", "failed"), id: 1 }] },
          { headers: { "x-ms-continuationtoken": "page-2" } },
        )
      }, seen),
    })
    const result = await reader.readWoundedPipelines()
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.cards.map((card) => card.name).sort()).toEqual(["First", "Second"])
    expect(seen.some((url) => url.includes("continuationToken=page-2"))).toBe(true)
    expect(seen.every((url) => url.includes("includeLatestBuilds=true"))).toBe(true)
  })

  it("names a project whose definition payload cannot be parsed", async () => {
    const reader = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      listProjects: () => ({
        ok: true,
        value: [
          { id: "proj-alpha", name: "Alpha" },
          { id: "proj-beta", name: "Beta" },
        ],
      }),
      fetch: routeFetch((url) => {
        if (url.pathname.includes("/Alpha/_apis/build/definitions")) return jsonResponse({ value: [{ id: "bad" }] })
        if (url.pathname.includes("/Beta/_apis/build/definitions")) return jsonResponse({ value: [definition("Red", "failed")] })
        return undefined
      }),
    })
    const result = await reader.readWoundedPipelines()
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.cards.map((card) => card.name)).toEqual(["Red"])
    expect(result.value.errors).toContain(projectFailureMessage("Alpha"))
  })

  it("names a deleted saved project and keeps the other card", async () => {
    const reader = adoReader({
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      onError() {},
      listProjects: () => ({
        ok: true,
        value: [
          { id: "proj-gone", name: "Gone" },
          { id: "proj-beta", name: "Beta" },
        ],
      }),
      fetch: routeFetch((url) => {
        if (url.pathname.includes("/Gone/_apis/build/definitions")) return jsonResponse({}, { status: 404 })
        if (url.pathname.includes("/Beta/_apis/build/definitions")) return jsonResponse({ value: [definition("Red", "failed")] })
        return undefined
      }),
    })
    const result = await reader.readWoundedPipelines()
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.cards.map((card) => card.name)).toEqual(["Red"])
    expect(result.value.errors).toContain(projectFailureMessage("Gone"))
  })
})
