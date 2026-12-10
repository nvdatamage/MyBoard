import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { DatabaseSync } from "node:sqlite"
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

  it("adds, removes, and keeps a project after a new connection", () => {
    const path = tempPath()
    const first = openTeamStore(path)
    first.addProject({ id: "proj-alpha", name: "Alpha" })
    first.addProject({ id: "proj-beta", name: "Beta" })
    expect(first.listProjects()).toEqual([
      { id: "proj-alpha", name: "Alpha" },
      { id: "proj-beta", name: "Beta" },
    ])
    first.removeProject("proj-alpha")
    expect(first.listProjects()).toEqual([{ id: "proj-beta", name: "Beta" }])
    first.close()
    const second = openTeamStore(path)
    expect(second.listProjects()).toEqual([{ id: "proj-beta", name: "Beta" }])
    expect(second.list()).toEqual([])
    second.close()
  })

  it("refreshes the stored name when the same project id is saved again", () => {
    const store = openTeamStore(tempPath())
    store.add({ id: "p1", displayName: "Paul" }, "user-me")
    store.addProject({ id: "proj-alpha", name: "Alpha" })
    store.addProject({ id: "proj-alpha", name: "Alpha Renamed" })
    expect(store.listProjects()).toEqual([{ id: "proj-alpha", name: "Alpha Renamed" }])
    expect(store.list()).toEqual([{ id: "p1", displayName: "Paul" }])
    store.close()
  })

  it("stores projects in the same sqlite file as teammates", () => {
    const path = tempPath()
    const store = openTeamStore(path)
    store.add({ id: "p1", displayName: "Paul" }, "user-me")
    store.addProject({ id: "proj-alpha", name: "Alpha" })
    store.removeProject("proj-missing")
    expect(store.list()).toEqual([{ id: "p1", displayName: "Paul" }])
    expect(store.listProjects()).toEqual([{ id: "proj-alpha", name: "Alpha" }])
    store.close()

    const db = new DatabaseSync(path)
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").all() as {
      name: string
    }[]
    expect(tables.map((table) => table.name).sort()).toEqual(["project", "teammate"])
    const columns = db.prepare("PRAGMA table_info(project)").all() as { name: string; type: string; notnull: number; pk: number }[]
    expect(columns.map((column) => [column.name, column.type, column.notnull, column.pk])).toEqual([
      ["id", "TEXT", 0, 1],
      ["name", "TEXT", 1, 0],
    ])
    db.close()
  })
})
