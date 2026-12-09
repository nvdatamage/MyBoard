import { mkdirSync, mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, describe, expect, it } from "vitest"
import { avatarSrc, missingTokenMessage } from "~/modules/board-policy/board-policy"
import { identityImageUrl } from "~/server/ado/client"
import { addTeammate, listTeam } from "./roster-actions"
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
