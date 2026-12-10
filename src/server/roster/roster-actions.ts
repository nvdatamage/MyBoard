import { avatarSrc, missingOrganizationMessage, missingTokenMessage, type Result } from "~/modules/board-policy/board-policy"
import {
  identityImageUrl,
  listAdoProjects,
  projectImageUrls,
  readAuthenticatedIdentity,
  readOrganization,
  readAuthenticatedUserId,
  searchIdentities,
  type AdoReaderOptions,
  type IdentityPerson,
} from "~/server/ado/client"
import { defaultRosterPath, openTeamStore, type SavedProject, type Teammate } from "./team-store"

const projectSearchCap = 20

export type RosterOptions = AdoReaderOptions & { path?: string }

export type TeamListValue = {
  teammates: Teammate[]
  me: Teammate | null
  rosterError?: string
  identityError?: string
}

function proxyPeople(people: Teammate[]): Teammate[] {
  return people.map((person) => ({
    ...person,
    imageUrl: avatarSrc(person.imageUrl),
  }))
}

function projectWithLogo(project: SavedProject, imageUrl?: string): SavedProject {
  const proxied = avatarSrc(imageUrl)
  return proxied ? { ...project, imageUrl: proxied } : { id: project.id, name: project.name }
}

async function withProjectLogos(projects: SavedProject[], options: RosterOptions): Promise<SavedProject[]> {
  if (projects.length === 0) return projects
  const images = await projectImageUrls(
    projects.map((project) => project.id),
    options,
  )
  return projects.map((project) => projectWithLogo(project, images.get(project.id)))
}

function rosterFailure(error: unknown): { ok: false; message: string } {
  const detail = error instanceof Error && error.message ? error.message : "unknown error"
  return { ok: false, message: `Could not read the team roster. ${detail}` }
}

function withStore<T>(path: string | undefined, fn: (store: ReturnType<typeof openTeamStore>) => T): Result<T> {
  let store: ReturnType<typeof openTeamStore> | undefined
  try {
    store = openTeamStore(path ?? defaultRosterPath)
    return { ok: true, value: fn(store) }
  } catch (error) {
    return rosterFailure(error)
  } finally {
    try {
      store?.close()
    } catch {
      // A failed close must not become a server-function throw.
    }
  }
}

function tokenOwner(id: string, displayName: string, organization: string): Teammate {
  return {
    id,
    displayName,
    imageUrl: avatarSrc(identityImageUrl(id, organization)),
  }
}

export async function listTeam(options: RosterOptions = {}): Promise<Result<TeamListValue>> {
  const identity = await readAuthenticatedIdentity(options)
  if (!identity.ok && identity.message === missingTokenMessage) return identity
  const listed = withStore(options.path, (store) => store.list())
  const teammates = listed.ok ? proxyPeople(listed.value) : []
  const value: TeamListValue = {
    teammates,
    me: identity.ok
      ? tokenOwner(identity.value.id, identity.value.displayName, readOrganization(options.env ?? process.env) ?? "")
      : null,
  }
  if (!listed.ok) value.rosterError = listed.message
  if (!identity.ok) value.identityError = identity.message
  return { ok: true, value }
}

export async function searchPeople(query: string, options: RosterOptions = {}): Promise<Result<IdentityPerson[]>> {
  const result = await searchIdentities(query, options)
  if (!result.ok) return result
  return { ok: true, value: proxyPeople(result.value) as IdentityPerson[] }
}

export async function addTeammate(person: Teammate, options: RosterOptions = {}): Promise<Result<Teammate[]>> {
  const user = await readAuthenticatedUserId(options)
  if (!user.ok) return user
  const organization = readOrganization(options.env ?? process.env)
  if (!organization) return { ok: false, message: missingOrganizationMessage }
  const added = withStore(options.path, (store) =>
    store.add(
      {
        id: person.id,
        displayName: person.displayName,
        imageUrl: identityImageUrl(person.id, organization),
      },
      user.value,
    ),
  )
  if (!added.ok) return added
  return { ok: true, value: proxyPeople(added.value) }
}

export async function removeTeammate(id: string, options: RosterOptions = {}): Promise<Result<Teammate[]>> {
  const removed = withStore(options.path, (store) => store.remove(id))
  if (!removed.ok) return removed
  return { ok: true, value: proxyPeople(removed.value) }
}

export async function listProjects(options: RosterOptions = {}): Promise<Result<SavedProject[]>> {
  const listed = withStore(options.path, (store) => store.listProjects())
  if (!listed.ok) return listed
  return { ok: true, value: await withProjectLogos(listed.value, options) }
}

export async function addProject(project: SavedProject, options: RosterOptions = {}): Promise<Result<SavedProject[]>> {
  const added = withStore(options.path, (store) => store.addProject({ id: project.id, name: project.name }))
  if (!added.ok) return added
  return { ok: true, value: await withProjectLogos(added.value, options) }
}

export async function removeProject(id: string, options: RosterOptions = {}): Promise<Result<SavedProject[]>> {
  const removed = withStore(options.path, (store) => store.removeProject(id))
  if (!removed.ok) return removed
  return { ok: true, value: await withProjectLogos(removed.value, options) }
}

export async function searchProjects(query: string, options: RosterOptions = {}): Promise<Result<SavedProject[]>> {
  const trimmed = query.trim()
  if (trimmed.length < 2) return { ok: true, value: [] }
  const listed = await listAdoProjects(options)
  if (!listed.ok) return listed
  const saved = withStore(options.path, (store) => {
    const current = store.listProjects()
    const byId = new Map(current.map((project) => [project.id, project]))
    for (const project of listed.value) {
      const known = byId.get(project.id)
      if (known && known.name !== project.name) store.addProject(project)
    }
    return store.listProjects()
  })
  if (!saved.ok) return saved
  const savedIds = new Set(saved.value.map((project) => project.id))
  const needle = trimmed.toLowerCase()
  const matches = listed.value
    .filter((project) => project.name.toLowerCase().startsWith(needle) && !savedIds.has(project.id))
    .slice(0, projectSearchCap)
  const images = await projectImageUrls(
    matches.map((project) => project.id),
    options,
  )
  return {
    ok: true,
    value: matches.map((project) => projectWithLogo({ id: project.id, name: project.name }, images.get(project.id))),
  }
}
