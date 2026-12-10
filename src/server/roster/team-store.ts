import { mkdirSync } from "node:fs"
import { dirname } from "node:path"
import { DatabaseSync } from "node:sqlite"

export const defaultRosterPath = "data/team.sqlite"

export type Teammate = {
  id: string
  displayName: string
  imageUrl?: string
}

export type SavedProject = {
  id: string
  name: string
}

export type TeamStore = {
  list(): Teammate[]
  add(teammate: Teammate, currentUserId: string): Teammate[]
  remove(id: string): Teammate[]
  listProjects(): SavedProject[]
  addProject(project: SavedProject): SavedProject[]
  removeProject(id: string): SavedProject[]
  close(): void
}

type TeammateRow = {
  id: string
  display_name: string
  image_url: string | null
}

type ProjectRow = {
  id: string
  name: string
}

export function openTeamStore(path: string = defaultRosterPath): TeamStore {
  if (path !== ":memory:") {
    mkdirSync(dirname(path), { recursive: true })
  }
  const db = new DatabaseSync(path)
  db.exec(`
    CREATE TABLE IF NOT EXISTS teammate (
      id TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      image_url TEXT
    );
    CREATE TABLE IF NOT EXISTS project (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL
    )
  `)

  function list(): Teammate[] {
    const rows = db.prepare("SELECT id, display_name, image_url FROM teammate").all() as TeammateRow[]
    return rows.map(mapRow)
  }

  function add(teammate: Teammate, currentUserId: string): Teammate[] {
    if (teammate.id === currentUserId) return list()
    db.prepare("INSERT OR REPLACE INTO teammate (id, display_name, image_url) VALUES (?, ?, ?)").run(
      teammate.id,
      teammate.displayName,
      teammate.imageUrl ?? null,
    )
    return list()
  }

  function remove(id: string): Teammate[] {
    db.prepare("DELETE FROM teammate WHERE id = ?").run(id)
    return list()
  }

  function listProjects(): SavedProject[] {
    const rows = db.prepare("SELECT id, name FROM project").all() as ProjectRow[]
    return rows.map((row) => ({ id: row.id, name: row.name }))
  }

  function addProject(project: SavedProject): SavedProject[] {
    db.prepare("INSERT OR REPLACE INTO project (id, name) VALUES (?, ?)").run(project.id, project.name)
    return listProjects()
  }

  function removeProject(id: string): SavedProject[] {
    db.prepare("DELETE FROM project WHERE id = ?").run(id)
    return listProjects()
  }

  return { list, add, remove, listProjects, addProject, removeProject, close: () => db.close() }
}

function mapRow(row: TeammateRow): Teammate {
  return {
    id: row.id,
    displayName: row.display_name,
    ...(row.image_url ? { imageUrl: row.image_url } : {}),
  }
}
