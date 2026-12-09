import { mkdirSync } from "node:fs"
import { dirname } from "node:path"
import { DatabaseSync } from "node:sqlite"

export const defaultRosterPath = "data/team.sqlite"

export type Teammate = {
  id: string
  displayName: string
  imageUrl?: string
}

export type TeamStore = {
  list(): Teammate[]
  add(teammate: Teammate, currentUserId: string): Teammate[]
  remove(id: string): Teammate[]
  close(): void
}

type TeammateRow = {
  id: string
  display_name: string
  image_url: string | null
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

  return { list, add, remove, close: () => db.close() }
}

function mapRow(row: TeammateRow): Teammate {
  return {
    id: row.id,
    displayName: row.display_name,
    ...(row.image_url ? { imageUrl: row.image_url } : {}),
  }
}
