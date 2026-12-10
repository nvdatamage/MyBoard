import { mkdirSync, mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, describe, expect, it } from "vitest"
import { avatarSrc, missingTokenMessage } from "~/modules/board-policy/board-policy"
import { identityImageUrl, projectAvatarUrl } from "~/server/ado/client"
import { addProject, addTeammate, listProjects, listTeam, removeProject, searchProjects } from "./roster-actions"
import { openTeamStore } from "./team-store"

const fakeToken = "fake-ado-token-DO-NOT-LEAK"
const me = "user-me"

function jsonResponse(body: unknown, init?: { status?: number }): Response {
  return new Response(JSON.stringify(body), {
    status: init?.status ?? 200,
    headers: { "content-type": "application/json" },
  })
}

function connectionFetch(user: unknown, init?: { status?: number }) {
  return async (input: string) => {
    const url = new URL(input)
    if (url.pathname.endsWith("/_apis/connectionData")) {
      return jsonResponse({ authenticatedUser: user }, init)
    }
    return jsonResponse({})
  }
}

describe("roster actions", () => {
  const dirs: string[] = []

  afterEach(() => {
    for (const dir of dirs) rmSync(dir, { recursive: true, force: true })
    dirs.length = 0
  })

  function tempPath() {
    const dir = mkdtempSync(join(tmpdir(), "team-roster-actions-"))
    dirs.push(dir)
    return join(dir, "team.sqlite")
  }

  it("keeps the current user out of sqlite after add and includes me on a successful list", async () => {
    const path = tempPath()
    const added = await addTeammate(
      { id: me, displayName: "Casey" },
      {
        path,
        env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
        fetch: connectionFetch({ id: me, displayName: "Casey" }),
      },
    )
    expect(added).toEqual({ ok: true, value: [] })
    const store = openTeamStore(path)
    expect(store.list()).toEqual([])
    store.close()

    const listed = await listTeam({
      path,
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      fetch: connectionFetch({ id: me, displayName: "Casey" }),
    })
    expect(listed).toEqual({
      ok: true,
      value: {
        teammates: [],
        me: {
          id: me,
          displayName: "Casey",
          imageUrl: avatarSrc(identityImageUrl(me, "example")),
        },
      },
    })
  })

  it("still returns me when the roster file cannot be read", async () => {
    const dir = mkdtempSync(join(tmpdir(), "team-roster-blocked-"))
    dirs.push(dir)
    const path = join(dir, "team.sqlite")
    mkdirSync(path)
    const listed = await listTeam({
      path,
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      fetch: connectionFetch({ id: me, providerDisplayName: "Casey" }),
    })
    expect(listed.ok).toBe(true)
    if (!listed.ok) return
    expect(listed.value.teammates).toEqual([])
    expect(listed.value.rosterError).toMatch(/^Could not read the team roster\./)
    expect(listed.value.me).toEqual({
      id: me,
      displayName: "Casey",
      imageUrl: avatarSrc(identityImageUrl(me, "example")),
    })
  })

  it("returns an identity error and no me when connectionData fails", async () => {
    const listed = await listTeam({
      path: tempPath(),
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      fetch: connectionFetch({ id: me }, { status: 500 }),
    })
    expect(listed).toEqual({
      ok: true,
      value: {
        teammates: [],
        me: null,
        identityError: "Azure DevOps request failed (500).",
      },
    })
  })

  it("returns the existing not-ok result when the token is missing", async () => {
    const listed = await listTeam({
      path: tempPath(),
      env: {},
    })
    expect(listed).toEqual({ ok: false, message: missingTokenMessage })
  })
})

describe("project roster actions", () => {
  const dirs: string[] = []

  afterEach(() => {
    for (const dir of dirs) rmSync(dir, { recursive: true, force: true })
    dirs.length = 0
  })

  function tempPath() {
    const dir = mkdtempSync(join(tmpdir(), "project-roster-actions-"))
    dirs.push(dir)
    return join(dir, "team.sqlite")
  }

  function projectsFetch(projects: { id: string; name: string }[], seen: string[] = []) {
    return async (input: string) => {
      seen.push(input)
      const url = new URL(input)
      if (url.pathname.endsWith("/_apis/projects")) return jsonResponse({ value: projects })
      return jsonResponse({ value: [] })
    }
  }

  it("lists, adds, and removes projects without an identity call", async () => {
    const path = tempPath()
    const seen: string[] = []
    const env = { ADO_ORGANIZATION: "example" }
    const added = await addProject(
      { id: "proj-alpha", name: "Alpha" },
      { path, env, fetch: async (input) => { seen.push(input); return jsonResponse({}) } },
    )
    expect(added).toEqual({ ok: true, value: [{ id: "proj-alpha", name: "Alpha" }] })
    const listed = await listProjects({ path, env })
    expect(listed).toEqual({ ok: true, value: [{ id: "proj-alpha", name: "Alpha" }] })
    const removed = await removeProject("proj-alpha", { path, env })
    expect(removed).toEqual({ ok: true, value: [] })
    expect(seen).toEqual([])
  })

  it("does not call Azure DevOps before two characters", async () => {
    const seen: string[] = []
    const result = await searchProjects(" a ", {
      path: tempPath(),
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      fetch: async (input) => {
        seen.push(input)
        return jsonResponse({ value: [{ id: "proj-alpha", name: "Alpha" }] })
      },
    })
    expect(result).toEqual({ ok: true, value: [] })
    expect(seen).toEqual([])
  })

  it("returns a prefix match, hides saved projects, and caps at 20", async () => {
    const path = tempPath()
    await addProject({ id: "proj-alpha", name: "Alpha" }, { path, env: { ADO_ORGANIZATION: "example" } })
    const projects = [
      { id: "proj-alpha", name: "Alpha" },
      { id: "proj-alpine", name: "Alpine" },
      { id: "proj-beta", name: "Beta" },
      ...Array.from({ length: 25 }, (_, index) => ({ id: `proj-al-${index}`, name: `Alps ${index}` })),
    ]
    const seen: string[] = []
    const result = await searchProjects("al", {
      path,
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      fetch: projectsFetch(projects, seen),
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.some((project) => project.id === "proj-alpha")).toBe(false)
    expect(result.value.some((project) => project.name === "Beta")).toBe(false)
    expect(result.value[0]).toEqual({ id: "proj-alpine", name: "Alpine" })
    expect(result.value).toHaveLength(20)
    const projectList = seen.filter((item) => new URL(item).pathname.endsWith("/_apis/projects"))
    expect(projectList).toHaveLength(1)
    const url = new URL(projectList[0]!)
    expect(url.pathname).toBe("/example/_apis/projects")
    expect(url.searchParams.get("api-version")).toBe("7.1")
    expect(url.searchParams.has("getDefaultTeamImageUrl")).toBe(false)
    const descriptorIds = seen
      .filter((item) => new URL(item).pathname.includes("/_apis/graph/descriptors/"))
      .map((item) => decodeURIComponent(new URL(item).pathname.split("/").pop() ?? ""))
    expect(new Set(descriptorIds)).toEqual(new Set(result.value.map((project) => project.id)))
    expect(descriptorIds).not.toContain("proj-alpha")
    expect(descriptorIds).not.toContain("proj-beta")
    expect(JSON.stringify(result).includes(fakeToken)).toBe(false)
  })

  it("refreshes a saved project's name from the project list", async () => {
    const path = tempPath()
    await addProject({ id: "proj-alpha", name: "Alpha" }, { path })
    await searchProjects("al", {
      path,
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      fetch: projectsFetch([{ id: "proj-alpha", name: "Alpha Renamed" }]),
    })
    const store = openTeamStore(path)
    expect(store.listProjects()).toEqual([{ id: "proj-alpha", name: "Alpha Renamed" }])
    store.close()
  })

  it("matches a case-insensitive prefix and skips an infix", async () => {
    const projects = [
      { id: "proj-alpine", name: "Alpine" },
      { id: "proj-alps", name: "Alps" },
      { id: "proj-beta", name: "Beta" },
    ]
    const prefix = await searchProjects("AL", {
      path: tempPath(),
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      fetch: projectsFetch(projects),
    })
    expect(prefix.ok).toBe(true)
    if (!prefix.ok) return
    expect(prefix.value.map((project) => project.name)).toEqual(["Alpine", "Alps"])
    const infix = await searchProjects("lps", {
      path: tempPath(),
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      fetch: projectsFetch(projects),
    })
    expect(infix).toEqual({ ok: true, value: [] })
    const tail = await searchProjects("eta", {
      path: tempPath(),
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      fetch: projectsFetch(projects),
    })
    expect(tail).toEqual({ ok: true, value: [] })
  })

  it("returns the project image from the project descriptor, not the team image", async () => {
    const seen: string[] = []
    const result = await searchProjects("al", {
      path: tempPath(),
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      fetch: async (input) => {
        seen.push(input)
        const url = new URL(input)
        if (url.pathname.endsWith("/_apis/projects")) {
          return jsonResponse({
            value: [{ id: "proj-alpha", name: "Alpha", defaultTeamImageUrl: "https://dev.azure.com/example/team.png" }],
          })
        }
        if (url.pathname.endsWith("/_apis/graph/descriptors/proj-alpha")) return jsonResponse({ value: "scp.alpha" })
        return jsonResponse({})
      },
    })
    const logo = projectAvatarUrl("scp.alpha", "example")
    expect(result).toEqual({
      ok: true,
      value: [{ id: "proj-alpha", name: "Alpha", imageUrl: avatarSrc(logo) }],
    })
    expect(seen.some((item) => item.includes("getDefaultTeamImageUrl"))).toBe(false)
    expect(seen.some((item) => item.includes("team.png"))).toBe(false)
    expect(logo).toContain("/_apis/GraphProfile/MemberAvatars/scp.alpha")
  })

  it("shows a saved project's image and keeps the row when the descriptor lookup fails", async () => {
    const path = tempPath()
    await addProject({ id: "proj-alpha", name: "Alpha" }, { path, env: { ADO_ORGANIZATION: "example" } })
    const listed = await listProjects({
      path,
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      fetch: async (input) => {
        const url = new URL(input)
        if (url.pathname.endsWith("/_apis/graph/descriptors/proj-alpha")) return jsonResponse({ value: "scp.alpha" })
        throw new Error("down")
      },
    })
    expect(listed).toEqual({
      ok: true,
      value: [{ id: "proj-alpha", name: "Alpha", imageUrl: avatarSrc(projectAvatarUrl("scp.alpha", "example")) }],
    })
    const failed = await listProjects({
      path,
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      fetch: async () => {
        throw new Error("down")
      },
    })
    expect(failed).toEqual({ ok: true, value: [{ id: "proj-alpha", name: "Alpha" }] })
  })

  it("does not call Azure DevOps for whitespace", async () => {
    const seen: string[] = []
    const result = await searchProjects("   ", {
      path: tempPath(),
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      fetch: async (input) => {
        seen.push(input)
        return jsonResponse({ value: [{ id: "proj-alpha", name: "Alpha" }] })
      },
    })
    expect(result).toEqual({ ok: true, value: [] })
    expect(seen).toEqual([])
  })
})
