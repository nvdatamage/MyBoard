import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, describe, expect, it } from "vitest"
import { openTeamStore } from "./team-store"

describe("team store", () => {
  const dirs: string[] = []

  afterEach(() => {
    for (const dir of dirs) rmSync(dir, { recursive: true, force: true })
    dirs.length = 0
  })

  function tempPath() {
    const dir = mkdtempSync(join(tmpdir(), "team-roster-"))
    dirs.push(dir)
    return join(dir, "team.sqlite")
  }

  it("keeps a row after a new connection", () => {
    const path = tempPath()
    const first = openTeamStore(path)
    first.add(
      { id: "p1", displayName: "Paul", imageUrl: "https://dev.azure.com/example/_api/_common/identityImage?id=p1" },
      "user-me",
    )
    first.close()
    const second = openTeamStore(path)
    expect(second.list()).toEqual([
      { id: "p1", displayName: "Paul", imageUrl: "https://dev.azure.com/example/_api/_common/identityImage?id=p1" },
    ])
    second.close()
  })

  it("does not insert the current user", () => {
    const store = openTeamStore(tempPath())
    store.add({ id: "user-me", displayName: "Casey" }, "user-me")
    expect(store.list()).toEqual([])
    store.close()
  })

  it("removes only that id", () => {
    const store = openTeamStore(tempPath())
    store.add({ id: "p1", displayName: "Paul" }, "user-me")
    store.add({ id: "p2", displayName: "Caleb" }, "user-me")
    store.remove("p1")
    expect(store.list()).toEqual([{ id: "p2", displayName: "Caleb" }])
    store.close()
  })
})
