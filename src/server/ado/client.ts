import {
  codeWindow,
  codeSelectionFailedMessage,
  missingOrganizationMessage,
  missingTokenMessage,
  projectFailureMessage,
  rejectedTokenMessage,
  rosterReadFailureMessage,
  type CodeContextInput,
  type CodeContextValue,
  type PullRequest,
  type Result,
  type WorkItem,
} from "~/modules/board-policy/board-policy"
import { defaultRosterPath, openTeamStore } from "~/server/roster/team-store"
import { mapPullRequest, mapThread, mapWorkItem, mapWorkItemRefs, workItemProjectFromUrl } from "./mapper"
import {
  collectionSchema,
  connectionDataSchema,
  identitySearchItemSchema,
  itemContentSchema,
  iterationSchema,
  projectSchema,
  pullRequestSchema,
  threadSchema,
  workItemRefSchema,
  workItemSchema,
  type AdoPullRequest,
} from "./schemas"

export const apiVersion = "7.1"
export const projectConcurrency = 4
export const identitySearchCap = 20

export type IdentityPerson = {
  id: string
  displayName: string
  imageUrl: string
}

export function readOrganization(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const value = env.ADO_ORGANIZATION
  if (!value || value.trim() === "") return undefined
  return value.trim()
}

function adoHosts(organization: string): { base: string; identityBase: string } {
  return {
    base: `https://dev.azure.com/${organization}`,
    identityBase: `https://vssps.dev.azure.com/${organization}`,
  }
}

export function identityImageUrl(id: string, organization: string): string {
  return `${adoHosts(organization).base}/_api/_common/identityImage?id=${encodeURIComponent(id)}`
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>

export type BoardRead = {
  userId: string
  pullRequests: PullRequest[]
  failedProjects: string[]
  teammateIds?: string[]
  rosterError?: string
}

export type PullRequestScope = "full" | "created" | "reviewer" | "team" | "replies"

type PullRequestQueryPlan = {
  userCreator: boolean
  userReviewer: boolean
  teammates: boolean
  readRoster: boolean
}

function pullRequestQueryPlan(scope: PullRequestScope = "full"): PullRequestQueryPlan {
  if (scope === "created") return { userCreator: true, userReviewer: false, teammates: false, readRoster: false }
  if (scope === "reviewer") return { userCreator: false, userReviewer: true, teammates: false, readRoster: false }
  if (scope === "team") return { userCreator: true, userReviewer: false, teammates: true, readRoster: true }
  if (scope === "replies") return { userCreator: false, userReviewer: true, teammates: true, readRoster: true }
  return { userCreator: true, userReviewer: true, teammates: true, readRoster: true }
}

export type AdoReader = {
  readPullRequests(scope?: PullRequestScope): Promise<Result<BoardRead>>
  readThreads(input: BoardRead): Promise<Result<BoardRead>>
  readBoard(): Promise<Result<BoardRead>>
  loadCode(input: CodeContextInput): Promise<Result<CodeContextValue>>
}

export type AdoReaderOptions = {
  env?: NodeJS.ProcessEnv
  fetch?: FetchLike
  onError?: (info: { status: number; project?: string }) => void
  listTeammateIds?: () => Result<string[]>
  rosterPath?: string
}

class AdoAuthError extends Error {
  constructor() {
    super(rejectedTokenMessage)
    this.name = "AdoAuthError"
  }
}

class AdoHttpError extends Error {
  status: number
  project?: string
  constructor(status: number, project?: string) {
    super(project ? projectFailureMessage(project) : `Azure DevOps request failed (${status}).`)
    this.name = "AdoHttpError"
    this.status = status
    this.project = project
  }
}

export function readAccessToken(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const value = env.CLAUDE_ADO_PAT
  if (!value || value.trim() === "") return undefined
  return value
}

function authorizationHeader(token: string): string {
  return `Basic ${Buffer.from(`:${token}`, "utf8").toString("base64")}`
}

function withApiVersion(url: string): string {
  const parsed = new URL(url)
  if (!parsed.searchParams.has("api-version")) parsed.searchParams.set("api-version", apiVersion)
  return parsed.toString()
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  if (items.length === 0) return []
  const results = new Array<R>(items.length)
  let next = 0
  async function worker() {
    while (next < items.length) {
      const index = next
      next += 1
      results[index] = await fn(items[index])
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()))
  return results
}

export function createAdoReader(options: AdoReaderOptions = {}): AdoReader {
  const fetchImpl = options.fetch ?? fetch
  const env = options.env ?? process.env
  const organization = readOrganization(env)
  const { base } = organization ? adoHosts(organization) : { base: "" }
  const onError =
    options.onError ??
    ((info: { status: number; project?: string }) => {
      console.error("Azure DevOps request failed", { status: info.status, project: info.project })
    })

  function readTeammateIds(): Result<string[]> {
    if (options.listTeammateIds) return options.listTeammateIds()
    try {
      const store = openTeamStore(options.rosterPath ?? defaultRosterPath)
      try {
        return { ok: true, value: store.list().map((teammate) => teammate.id) }
      } finally {
        store.close()
      }
    } catch {
      return { ok: false, message: rosterReadFailureMessage }
    }
  }

  async function request(url: string, token: string, project?: string): Promise<{ json: unknown; continuation?: string }> {
    const response = await fetchImpl(withApiVersion(url), {
      headers: {
        Accept: "application/json",
        Authorization: authorizationHeader(token),
      },
    })
    if (response.status === 401) {
      onError({ status: 401, project })
      throw new AdoAuthError()
    }
    if (!response.ok) {
      onError({ status: response.status, project })
      throw new AdoHttpError(response.status, project)
    }
    const json: unknown = await response.json()
    const continuation = response.headers.get("x-ms-continuationtoken") ?? undefined
    return { json, continuation }
  }

  async function listAll<T>(
    url: string,
    token: string,
    parse: (json: unknown) => T[],
    project?: string,
  ): Promise<T[]> {
    const items: T[] = []
    let current = url
    while (true) {
      const { json, continuation } = await request(current, token, project)
      items.push(...parse(json))
      const bodyToken =
        json && typeof json === "object" && "continuationToken" in json
          ? (json as { continuationToken?: string }).continuationToken
          : undefined
      const nextToken = continuation ?? bodyToken
      if (!nextToken) break
      const parsed = new URL(current)
      parsed.searchParams.set("continuationToken", nextToken)
      current = parsed.toString()
    }
    return items
  }

  async function readPullRequests(scope: PullRequestScope = "full"): Promise<Result<BoardRead>> {
    const token = readAccessToken(env)
    if (!token) return { ok: false, message: missingTokenMessage }
    if (!organization) return { ok: false, message: missingOrganizationMessage }
    const plan = pullRequestQueryPlan(scope)
    let teammateIds: string[] = []
    let rosterError: string | undefined
    if (plan.readRoster) {
      const roster = readTeammateIds()
      teammateIds = roster.ok ? roster.value : []
      rosterError = roster.ok ? undefined : roster.message
    }
    try {
      const { json } = await request(`${base}/_apis/connectionData?api-version=7.1-preview.1`, token)
      const connection = connectionDataSchema.parse(json)
      const userId = connection.authenticatedUser.id
      if (!userId) return { ok: false, message: rejectedTokenMessage }
      const projects = await listAll(`${base}/_apis/projects`, token, (body) => collectionSchema(projectSchema).parse(body).value ?? [])
      const perProject = await mapLimit(projects, projectConcurrency, async (project) => {
        try {
          const pullRequests = await readProject(token, project.name, userId, teammateIds, plan)
          return { ok: true as const, pullRequests }
        } catch (error) {
          if (error instanceof AdoAuthError) throw error
          return { ok: false as const, project: project.name }
        }
      })
      const pullRequests: PullRequest[] = []
      const failedProjects: string[] = []
      const seen = new Set<string>()
      for (const result of perProject) {
        if (!result.ok) {
          failedProjects.push(result.project)
          continue
        }
        for (const item of result.pullRequests) {
          const key = `${item.project}|${item.repositoryId}|${item.id}`
          if (seen.has(key)) continue
          seen.add(key)
          pullRequests.push(item)
        }
      }
      return { ok: true, value: { userId, pullRequests, failedProjects, teammateIds, rosterError } }
    } catch (error) {
      if (error instanceof AdoAuthError) return { ok: false, message: rejectedTokenMessage }
      return { ok: false, message: error instanceof Error ? error.message : "Azure DevOps request failed." }
    }
  }

  async function readThreads(input: BoardRead): Promise<Result<BoardRead>> {
    const token = readAccessToken(env)
    if (!token) return { ok: false, message: missingTokenMessage }
    if (!organization) return { ok: false, message: missingOrganizationMessage }
    try {
      const results = await mapLimit(input.pullRequests, projectConcurrency, async (pullRequest) => {
        try {
          return { ok: true as const, pullRequest: await readPullRequestThreads(token, pullRequest) }
        } catch (error) {
          if (error instanceof AdoAuthError) throw error
          return { ok: false as const, project: pullRequest.project, pullRequest }
        }
      })
      const pullRequests: PullRequest[] = []
      const failedProjects: string[] = []
      const seenFailed = new Set<string>()
      for (const project of input.failedProjects) {
        failedProjects.push(project)
        seenFailed.add(project)
      }
      for (const result of results) {
        pullRequests.push(result.pullRequest)
        if (!result.ok && !seenFailed.has(result.project)) {
          seenFailed.add(result.project)
          failedProjects.push(result.project)
        }
      }
      return {
        ok: true,
        value: {
          userId: input.userId,
          pullRequests,
          failedProjects,
          teammateIds: input.teammateIds,
          rosterError: input.rosterError,
        },
      }
    } catch (error) {
      if (error instanceof AdoAuthError) return { ok: false, message: rejectedTokenMessage }
      return { ok: false, message: error instanceof Error ? error.message : "Azure DevOps request failed." }
    }
  }

  async function readBoard(): Promise<Result<BoardRead>> {
    const first = await readPullRequests()
    if (!first.ok) return first
    return readThreads(first.value)
  }

  async function readProject(
    token: string,
    project: string,
    userId: string,
    teammateIds: string[],
    plan: PullRequestQueryPlan,
  ): Promise<PullRequest[]> {
    const encoded = encodeURIComponent(project)
    const parsePrs = (body: unknown) => collectionSchema(pullRequestSchema).parse(body).value ?? []
    const creatorUrl = (id: string) =>
      `${base}/${encoded}/_apis/git/pullrequests?searchCriteria.creatorId=${encodeURIComponent(id)}&searchCriteria.status=active`
    const urls: string[] = []
    if (plan.userCreator) urls.push(creatorUrl(userId))
    if (plan.userReviewer) {
      urls.push(
        `${base}/${encoded}/_apis/git/pullrequests?searchCriteria.reviewerId=${encodeURIComponent(userId)}&searchCriteria.status=active`,
      )
    }
    if (plan.teammates) {
      const seenCreators = new Set<string>()
      for (const id of teammateIds) {
        if (id === userId || seenCreators.has(id)) continue
        seenCreators.add(id)
        urls.push(creatorUrl(id))
      }
    }
    const lists = await Promise.all(urls.map((url) => listAll(url, token, parsePrs, project)))
    const merged = new Map<string, AdoPullRequest>()
    for (const item of lists.flat()) {
      const repositoryId = item.repository?.id ?? item.repository?.name ?? ""
      merged.set(`${repositoryId}|${item.pullRequestId}`, item)
    }
    const detailed: PullRequest[] = []
    for (const raw of merged.values()) {
      detailed.push(await readPullRequest(token, project, raw))
    }
    return detailed
  }

  async function readPullRequest(token: string, project: string, raw: AdoPullRequest): Promise<PullRequest> {
    const repoId = raw.repository?.id ?? raw.repository?.name ?? ""
    const encodedProject = encodeURIComponent(project)
    const encodedRepo = encodeURIComponent(repoId)
    const refs = await listAll(
      `${base}/${encodedProject}/_apis/git/repositories/${encodedRepo}/pullRequests/${raw.pullRequestId}/workitems`,
      token,
      (body) => collectionSchema(workItemRefSchema).parse(body).value ?? [],
      project,
    )
    const workItems = await readWorkItems(token, project, refs)
    return mapPullRequest({ pullRequest: raw, project, organization, threads: [], workItems })
  }

  async function readPullRequestThreads(token: string, pullRequest: PullRequest): Promise<PullRequest> {
    const encodedProject = encodeURIComponent(pullRequest.project)
    const encodedRepo = encodeURIComponent(pullRequest.repositoryId)
    const threads = await listAll(
      `${base}/${encodedProject}/_apis/git/repositories/${encodedRepo}/pullRequests/${pullRequest.id}/threads`,
      token,
      (body) => collectionSchema(threadSchema).parse(body).value ?? [],
      pullRequest.project,
    )
    return { ...pullRequest, threads: threads.map(mapThread) }
  }

  async function readWorkItems(token: string, gitProject: string, refs: { id?: string | number; url?: string }[]): Promise<WorkItem[]> {
    const mapped = mapWorkItemRefs(refs)
    const byProject = new Map<string, number[]>()
    for (const ref of mapped) {
      const project = ref.project ?? gitProject
      const list = byProject.get(project) ?? []
      list.push(ref.id)
      byProject.set(project, list)
    }
    const items: WorkItem[] = []
    for (const [project, ids] of byProject) {
      if (ids.length === 0) continue
      const url = `${base}/${encodeURIComponent(project)}/_apis/wit/workitems?ids=${ids.join(",")}&fields=System.Id,System.Title,System.WorkItemType&errorPolicy=omit`
      const { json } = await request(url, token, project)
      const parsed = collectionSchema(workItemSchema).parse(json).value ?? []
      for (const item of parsed) {
        const mappedItem = mapWorkItem(item)
        if (mappedItem) items.push(mappedItem)
      }
    }
    return items
  }

  async function loadCode(input: CodeContextInput): Promise<Result<CodeContextValue>> {
    const token = readAccessToken(env)
    if (!token) return { ok: false, message: missingTokenMessage }
    if (!organization) return { ok: false, message: missingOrganizationMessage }
    try {
      const encodedProject = encodeURIComponent(input.project)
      const encodedRepo = encodeURIComponent(input.repositoryId)
      const threads = await listAll(
        `${base}/${encodedProject}/_apis/git/repositories/${encodedRepo}/pullRequests/${input.pullRequestId}/threads`,
        token,
        (body) => collectionSchema(threadSchema).parse(body).value ?? [],
        input.project,
      )
      const rawThread = threads.find((thread) => thread.id === input.threadId)
      if (!rawThread) return { ok: true, value: { comments: [], codeFailed: true, message: codeSelectionFailedMessage } }
      const mapped = mapThread(rawThread)
      const comments = mapped.comments
      if (!mapped.fileRange) return { ok: true, value: { comments, codeFailed: false } }
      const commit = await resolveCommit(token, input, mapped.fileRange.iteration)
      if (!commit) return { ok: true, value: { comments, codeFailed: true, message: codeSelectionFailedMessage } }
      try {
        const path = mapped.fileRange.path.startsWith("/") ? mapped.fileRange.path : `/${mapped.fileRange.path}`
        const fileUrl = `${base}/${encodedProject}/_apis/git/repositories/${encodedRepo}/items?path=${encodeURIComponent(path)}&versionDescriptor.version=${encodeURIComponent(commit)}&versionDescriptor.versionType=commit&includeContent=true`
        const { json } = await request(fileUrl, token, input.project)
        const content = itemContentSchema.parse(json).content
        if (content === undefined) {
          return { ok: true, value: { comments, codeFailed: true, message: codeSelectionFailedMessage } }
        }
        return {
          ok: true,
          value: {
            comments,
            codeFailed: false,
            code: codeWindow({
              path: mapped.fileRange.path,
              fileText: content,
              startLine: mapped.fileRange.startLine,
              endLine: mapped.fileRange.endLine,
            }),
          },
        }
      } catch (error) {
        if (error instanceof AdoAuthError) throw error
        return { ok: true, value: { comments, codeFailed: true, message: codeSelectionFailedMessage } }
      }
    } catch (error) {
      if (error instanceof AdoAuthError) return { ok: false, message: rejectedTokenMessage }
      return { ok: false, message: error instanceof Error ? error.message : "Azure DevOps request failed." }
    }
  }

  async function resolveCommit(token: string, input: CodeContextInput, iteration?: number): Promise<string | undefined> {
    if (iteration) {
      const url = `${base}/${encodeURIComponent(input.project)}/_apis/git/repositories/${encodeURIComponent(input.repositoryId)}/pullRequests/${input.pullRequestId}/iterations/${iteration}`
      try {
        const { json } = await request(url, token, input.project)
        const commit = iterationSchema.parse(json).sourceRefCommit?.commitId
        if (commit) return commit
      } catch (error) {
        if (error instanceof AdoAuthError) throw error
      }
    }
    return input.lastMergeSourceCommit
  }

  return { readPullRequests, readThreads, readBoard, loadCode }
}

export function defaultAdoReader(): AdoReader {
  return createAdoReader()
}

export type AuthenticatedIdentity = {
  id: string
  displayName: string
}

function identityDisplayName(user: {
  displayName?: string
  providerDisplayName?: string
  customDisplayName?: string
}): string {
  return user.displayName || user.providerDisplayName || user.customDisplayName || ""
}

export async function readAuthenticatedIdentity(options: AdoReaderOptions = {}): Promise<Result<AuthenticatedIdentity>> {
  const env = options.env ?? process.env
  const token = readAccessToken(env)
  if (!token) return { ok: false, message: missingTokenMessage }
  const organization = readOrganization(env)
  if (!organization) return { ok: false, message: missingOrganizationMessage }
  const { base } = adoHosts(organization)
  const fetchImpl = options.fetch ?? fetch
  try {
    const response = await fetchImpl(withApiVersion(`${base}/_apis/connectionData?api-version=7.1-preview.1`), {
      headers: {
        Accept: "application/json",
        Authorization: authorizationHeader(token),
      },
    })
    if (response.status === 401) {
      options.onError?.({ status: 401 })
      return { ok: false, message: rejectedTokenMessage }
    }
    if (!response.ok) {
      options.onError?.({ status: response.status })
      return { ok: false, message: `Azure DevOps request failed (${response.status}).` }
    }
    const json: unknown = await response.json()
    const user = connectionDataSchema.parse(json).authenticatedUser
    if (!user.id) return { ok: false, message: rejectedTokenMessage }
    return { ok: true, value: { id: user.id, displayName: identityDisplayName(user) } }
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "Azure DevOps request failed." }
  }
}

export async function readAuthenticatedUserId(options: AdoReaderOptions = {}): Promise<Result<string>> {
  const identity = await readAuthenticatedIdentity(options)
  if (!identity.ok) return identity
  return { ok: true, value: identity.value.id }
}

export async function searchIdentities(query: string, options: AdoReaderOptions = {}): Promise<Result<IdentityPerson[]>> {
  const trimmed = query.trim()
  if (trimmed.length < 2) return { ok: true, value: [] }
  const env = options.env ?? process.env
  const token = readAccessToken(env)
  if (!token) return { ok: false, message: missingTokenMessage }
  const organization = readOrganization(env)
  if (!organization) return { ok: false, message: missingOrganizationMessage }
  const fetchImpl = options.fetch ?? fetch
  const url = new URL(`${adoHosts(organization).identityBase}/_apis/identities`)
  url.searchParams.set("searchFilter", "General")
  url.searchParams.set("filterValue", trimmed)
  url.searchParams.set("queryMembership", "None")
  url.searchParams.set("api-version", apiVersion)
  try {
    const response = await fetchImpl(url.toString(), {
      headers: {
        Accept: "application/json",
        Authorization: authorizationHeader(token),
      },
    })
    if (response.status === 401) {
      options.onError?.({ status: 401 })
      return { ok: false, message: rejectedTokenMessage }
    }
    if (!response.ok) {
      options.onError?.({ status: response.status })
      return { ok: false, message: `Azure DevOps request failed (${response.status}).` }
    }
    const json: unknown = await response.json()
    const items = collectionSchema(identitySearchItemSchema).parse(json).value ?? []
    const people: IdentityPerson[] = []
    for (const item of items) {
      if (item.isContainer) continue
      if (!item.id) continue
      const displayName = item.providerDisplayName || item.customDisplayName
      if (!displayName) continue
      people.push({
        id: item.id,
        displayName,
        imageUrl: identityImageUrl(item.id, organization),
      })
      if (people.length >= identitySearchCap) break
    }
    return { ok: true, value: people }
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "Azure DevOps request failed." }
  }
}

export { workItemProjectFromUrl }
