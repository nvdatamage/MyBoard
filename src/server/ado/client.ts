import {
  avatarSrc,
  codeWindow,
  codeSelectionFailedMessage,
  displayComment,
  emptyReplyMessage,
  invalidThreadTargetMessage,
  maxReplyCharacters,
  missingOrganizationMessage,
  missingTokenMessage,
  projectBuildForbiddenMessage,
  projectFailureMessage,
  rejectedGraphTokenMessage,
  rejectedThreadsWriteMessage,
  rejectedTokenMessage,
  woundedPipelines,
  replyTooLongMessage,
  rosterReadFailureMessage,
  type CodeContextInput,
  type CodeContextValue,
  type DisplayComment,
  type PullRequest,
  type Result,
  type WorkItem,
  type WoundedPipelineCard,
} from "~/modules/board-policy/board-policy"
import { defaultRosterPath, openTeamStore, type SavedProject } from "~/server/roster/team-store"
import { mapBuildDefinition, mapHumanComments, mapPullRequest, mapThread, mapWorkItem, mapWorkItemRefs, workItemProjectFromUrl } from "./mapper"
import {
  buildDefinitionSchema,
  collectionSchema,
  commentSchema,
  connectionDataSchema,
  graphStorageKeySchema,
  graphUserSchema,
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
export const graphApiVersion = "7.1-preview.1"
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
  displayName?: string
  imageUrl?: string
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

export type ThreadWriteTarget = {
  project: string
  repositoryId: string
  pullRequestId: number
  threadId: number
}

export type ReplyTarget = ThreadWriteTarget & { content: string }

export type WoundedPipelineRead = {
  cards: WoundedPipelineCard[]
  errors: string[]
  noProjectsSaved: boolean
}

export type AdoReader = {
  readPullRequests(scope?: PullRequestScope): Promise<Result<BoardRead>>
  readThreads(input: BoardRead): Promise<Result<BoardRead>>
  readBoard(): Promise<Result<BoardRead>>
  readWoundedPipelines(): Promise<Result<WoundedPipelineRead>>
  loadCode(input: CodeContextInput): Promise<Result<CodeContextValue>>
  replyToThread(input: ReplyTarget): Promise<Result<DisplayComment>>
  resolveThread(input: ThreadWriteTarget): Promise<Result<true>>
}

export type AdoReaderOptions = {
  env?: NodeJS.ProcessEnv
  fetch?: FetchLike
  onError?: (info: { status: number; project?: string }) => void
  listTeammateIds?: () => Result<string[]>
  listProjects?: () => Result<SavedProject[]>
  rosterPath?: string
}

class AdoAuthError extends Error {
  constructor() {
    super(rejectedTokenMessage)
    this.name = "AdoAuthError"
  }
}

class AdoForbiddenWriteError extends Error {
  constructor() {
    super(rejectedThreadsWriteMessage)
    this.name = "AdoForbiddenWriteError"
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

  function readSavedProjects(): Result<SavedProject[]> {
    if (options.listProjects) return options.listProjects()
    try {
      const store = openTeamStore(options.rosterPath ?? defaultRosterPath)
      try {
        return { ok: true, value: store.listProjects() }
      } finally {
        store.close()
      }
    } catch {
      return { ok: false, message: rosterReadFailureMessage }
    }
  }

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
      const displayName = identityDisplayName(connection.authenticatedUser)
      const imageUrl = avatarSrc(identityImageUrl(userId, organization))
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
      return { ok: true, value: { userId, displayName, imageUrl, pullRequests, failedProjects, teammateIds, rosterError } }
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
          displayName: input.displayName,
          imageUrl: input.imageUrl,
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

  function integerTarget(input: ThreadWriteTarget): boolean {
    return Number.isInteger(input.pullRequestId) && Number.isInteger(input.threadId)
  }

  function threadResourceUrl(input: ThreadWriteTarget, comments: boolean): string {
    const path = `${base}/${encodeURIComponent(input.project)}/_apis/git/repositories/${encodeURIComponent(input.repositoryId)}/pullRequests/${input.pullRequestId}/threads/${input.threadId}`
    return comments ? `${path}/comments` : path
  }

  async function writeJson(
    url: string,
    token: string,
    method: "POST" | "PATCH",
    body: unknown,
    project: string,
  ): Promise<unknown> {
    const response = await fetchImpl(withApiVersion(url), {
      method,
      headers: {
        Accept: "application/json",
        Authorization: authorizationHeader(token),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    })
    if (response.status === 401) {
      onError({ status: 401, project })
      throw new AdoAuthError()
    }
    if (response.status === 403) {
      onError({ status: 403, project })
      throw new AdoForbiddenWriteError()
    }
    if (!response.ok) {
      onError({ status: response.status, project })
      throw new AdoHttpError(response.status, project)
    }
    if (method === "PATCH") {
      await response.text()
      return undefined
    }
    return response.json()
  }

  function writeFailure(error: unknown): Result<never> {
    if (error instanceof AdoAuthError) return { ok: false, message: rejectedTokenMessage }
    if (error instanceof AdoForbiddenWriteError) return { ok: false, message: rejectedThreadsWriteMessage }
    return { ok: false, message: error instanceof Error ? error.message : "Azure DevOps request failed." }
  }

  async function replyToThread(input: ReplyTarget): Promise<Result<DisplayComment>> {
    const content = input.content.trim()
    if (!content) return { ok: false, message: emptyReplyMessage }
    if (content.length > maxReplyCharacters) return { ok: false, message: replyTooLongMessage }
    if (!integerTarget(input)) return { ok: false, message: invalidThreadTargetMessage }
    const token = readAccessToken(env)
    if (!token) return { ok: false, message: missingTokenMessage }
    if (!organization) return { ok: false, message: missingOrganizationMessage }
    try {
      const json = await writeJson(
        threadResourceUrl(input, true),
        token,
        "POST",
        { content, commentType: 1 },
        input.project,
      )
      const parsed = commentSchema.parse(json)
      const [human] = mapHumanComments({ id: input.threadId, comments: [parsed] })
      if (!human) return { ok: false, message: "Azure DevOps request failed." }
      const shown = displayComment(human)
      return { ok: true, value: { ...shown, imageUrl: avatarSrc(shown.imageUrl) } }
    } catch (error) {
      return writeFailure(error)
    }
  }

  async function resolveThread(input: ThreadWriteTarget): Promise<Result<true>> {
    if (!integerTarget(input)) return { ok: false, message: invalidThreadTargetMessage }
    const token = readAccessToken(env)
    if (!token) return { ok: false, message: missingTokenMessage }
    if (!organization) return { ok: false, message: missingOrganizationMessage }
    try {
      await writeJson(threadResourceUrl(input, false), token, "PATCH", { status: "fixed" }, input.project)
      return { ok: true, value: true }
    } catch (error) {
      return writeFailure(error)
    }
  }

  async function readProjectDefinitions(
    token: string,
    project: SavedProject,
  ): Promise<{ ok: true; definitions: ReturnType<typeof mapBuildDefinition>[] } | { ok: false; forbidden: boolean; project: string }> {
    const items: ReturnType<typeof mapBuildDefinition>[] = []
    let current = `${base}/${encodeURIComponent(project.name)}/_apis/build/definitions?includeLatestBuilds=true`
    while (true) {
      const response = await fetchImpl(withApiVersion(current), {
        headers: {
          Accept: "application/json",
          Authorization: authorizationHeader(token),
        },
      })
      if (response.status === 401) {
        onError({ status: 401, project: project.name })
        throw new AdoAuthError()
      }
      if (response.status === 403) {
        onError({ status: 403, project: project.name })
        return { ok: false, forbidden: true, project: project.name }
      }
      if (!response.ok) {
        onError({ status: response.status, project: project.name })
        return { ok: false, forbidden: false, project: project.name }
      }
      const json: unknown = await response.json()
      const parsed = collectionSchema(buildDefinitionSchema).parse(json).value ?? []
      items.push(...parsed.map((definition) => mapBuildDefinition(definition, project.name)))
      const continuation = response.headers.get("x-ms-continuationtoken")
      const bodyToken =
        json && typeof json === "object" && "continuationToken" in json
          ? (json as { continuationToken?: string }).continuationToken
          : undefined
      const nextToken = continuation ?? bodyToken
      if (!nextToken) break
      const parsedUrl = new URL(withApiVersion(current))
      parsedUrl.searchParams.set("continuationToken", nextToken)
      current = parsedUrl.toString()
    }
    return { ok: true, definitions: items }
  }

  async function readWoundedPipelines(): Promise<Result<WoundedPipelineRead>> {
    const token = readAccessToken(env)
    if (!token) return { ok: false, message: missingTokenMessage }
    if (!organization) return { ok: false, message: missingOrganizationMessage }
    const saved = readSavedProjects()
    if (!saved.ok) return saved
    if (saved.value.length === 0) return { ok: true, value: { cards: [], errors: [], noProjectsSaved: true } }
    try {
      const perProject = await mapLimit(saved.value, projectConcurrency, async (project) => {
        try {
          return await readProjectDefinitions(token, project)
        } catch (error) {
          if (error instanceof AdoAuthError) throw error
          return { ok: false as const, forbidden: false, project: project.name }
        }
      })
      const definitions: ReturnType<typeof mapBuildDefinition>[] = []
      const errors: string[] = []
      for (const result of perProject) {
        if (!result.ok) {
          errors.push(result.forbidden ? projectBuildForbiddenMessage(result.project) : projectFailureMessage(result.project))
          continue
        }
        definitions.push(...result.definitions)
      }
      return {
        ok: true,
        value: { cards: woundedPipelines(definitions, organization), errors, noProjectsSaved: false },
      }
    } catch (error) {
      if (error instanceof AdoAuthError) return { ok: false, message: rejectedTokenMessage }
      return { ok: false, message: error instanceof Error ? error.message : "Azure DevOps request failed." }
    }
  }

  return { readPullRequests, readThreads, readBoard, readWoundedPipelines, loadCode, replyToThread, resolveThread }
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

type CachedGraphUser = {
  descriptor?: string
  displayName: string
  mailAddress?: string
  principalName?: string
  directoryAlias?: string
  subjectKind?: string
  isContainer?: boolean
  storageKey?: string
}

type OrgGraphUserCache = {
  users: CachedGraphUser[]
  continuation?: string
  done: boolean
  inflight?: Promise<void>
}

const graphUserCaches = new Map<string, OrgGraphUserCache>()

export function resetGraphUserCache(): void {
  graphUserCaches.clear()
}

function stripTrailingPunctuation(token: string): string {
  return token.replace(/[.,;:!?]+$/g, "")
}

function addDisplayNameHaystacks(haystacks: string[], field?: string): void {
  if (!field) return
  haystacks.push(field)
  for (const raw of field.split(/[\s,]+/)) {
    const token = stripTrailingPunctuation(raw)
    if (token) haystacks.push(token)
  }
}

function addAccountHaystacks(haystacks: string[], field?: string): void {
  if (!field) return
  haystacks.push(field)
  for (const token of field.split("\\")) {
    if (token) haystacks.push(token)
  }
  const at = field.indexOf("@")
  if (at > 0) haystacks.push(field.slice(0, at))
}

function prefixMatchHaystacks(user: CachedGraphUser): string[] {
  const haystacks: string[] = []
  addDisplayNameHaystacks(haystacks, user.displayName)
  addAccountHaystacks(haystacks, user.mailAddress)
  addAccountHaystacks(haystacks, user.principalName)
  addAccountHaystacks(haystacks, user.directoryAlias)
  return haystacks
}

function graphUserMatchesPrefix(user: CachedGraphUser, needle: string): boolean {
  if (user.isContainer) return false
  if (user.subjectKind && user.subjectKind.toLowerCase() !== "user") return false
  return prefixMatchHaystacks(user).some((part) => part.toLowerCase().startsWith(needle))
}

function graphUserLabel(user: CachedGraphUser): string {
  return user.displayName || user.principalName || user.mailAddress || user.directoryAlias || ""
}

function continuationTokenOf(json: unknown, header: string | null): string | undefined {
  const fromHeader = header?.trim()
  if (fromHeader) return fromHeader
  if (json && typeof json === "object" && "continuationToken" in json) {
    const value = (json as { continuationToken?: unknown }).continuationToken
    if (typeof value === "string" && value.trim()) return value.trim()
  }
  return undefined
}

async function adoJson(
  fetchImpl: FetchLike,
  url: string,
  token: string,
  onError?: AdoReaderOptions["onError"],
): Promise<{ json: unknown; continuation?: string }> {
  const response = await fetchImpl(url, {
    headers: {
      Accept: "application/json",
      Authorization: authorizationHeader(token),
    },
  })
  if (response.status === 401) {
    onError?.({ status: 401 })
    throw new AdoAuthError()
  }
  if (!response.ok) {
    onError?.({ status: response.status })
    throw new AdoHttpError(response.status)
  }
  const json: unknown = await response.json()
  return { json, continuation: continuationTokenOf(json, response.headers.get("x-ms-continuationtoken")) }
}

function graphUsersUrl(organization: string, continuation?: string): string {
  const url = new URL(`${adoHosts(organization).identityBase}/_apis/graph/users`)
  url.searchParams.set("api-version", graphApiVersion)
  if (continuation) url.searchParams.set("continuationToken", continuation)
  return url.toString()
}

function storageKeyUrl(organization: string, descriptor: string): string {
  const url = new URL(
    `${adoHosts(organization).identityBase}/_apis/graph/storagekeys/${encodeURIComponent(descriptor)}`,
  )
  url.searchParams.set("api-version", graphApiVersion)
  return url.toString()
}

async function fetchGraphUserPage(
  cache: OrgGraphUserCache,
  organization: string,
  token: string,
  fetchImpl: FetchLike,
  onError?: AdoReaderOptions["onError"],
): Promise<void> {
  const { json, continuation } = await adoJson(fetchImpl, graphUsersUrl(organization, cache.continuation), token, onError)
  const items = collectionSchema(graphUserSchema).parse(json).value ?? []
  for (const item of items) {
    const displayName = item.displayName?.trim() ?? ""
    cache.users.push({
      descriptor: item.descriptor,
      displayName,
      mailAddress: item.mailAddress,
      principalName: item.principalName,
      directoryAlias: item.directoryAlias,
      subjectKind: item.subjectKind,
      isContainer: item.isContainer,
    })
  }
  cache.continuation = continuation
  cache.done = !continuation
}

async function fillGraphUserCache(
  organization: string,
  token: string,
  fetchImpl: FetchLike,
  needle: string,
  onError?: AdoReaderOptions["onError"],
): Promise<CachedGraphUser[]> {
  let cache = graphUserCaches.get(organization)
  if (!cache) {
    cache = { users: [], done: false }
    graphUserCaches.set(organization, cache)
  }
  while (!cache.done) {
    const matched = cache.users.filter((user) => graphUserMatchesPrefix(user, needle)).length
    if (matched >= identitySearchCap) break
    if (cache.inflight) {
      await cache.inflight
      continue
    }
    const pending = fetchGraphUserPage(cache, organization, token, fetchImpl, onError)
    cache.inflight = pending
    try {
      await pending
    } finally {
      if (cache.inflight === pending) cache.inflight = undefined
    }
  }
  return cache.users
}

async function resolveStorageKey(
  user: CachedGraphUser,
  organization: string,
  token: string,
  fetchImpl: FetchLike,
  onError?: AdoReaderOptions["onError"],
): Promise<string | undefined> {
  if (user.storageKey) return user.storageKey
  if (!user.descriptor) return undefined
  try {
    const { json } = await adoJson(fetchImpl, storageKeyUrl(organization, user.descriptor), token, onError)
    const value = graphStorageKeySchema.parse(json).value?.trim()
    if (!value) return undefined
    user.storageKey = value
    return value
  } catch {
    return undefined
  }
}

export function projectAvatarUrl(descriptor: string, organization: string): string {
  return `${adoHosts(organization).base}/_apis/GraphProfile/MemberAvatars/${encodeURIComponent(descriptor)}`
}

function projectDescriptorUrl(organization: string, projectId: string): string {
  const url = new URL(`${adoHosts(organization).identityBase}/_apis/graph/descriptors/${encodeURIComponent(projectId)}`)
  url.searchParams.set("api-version", graphApiVersion)
  return url.toString()
}

export async function projectImageUrls(ids: readonly string[], options: AdoReaderOptions = {}): Promise<Map<string, string>> {
  const images = new Map<string, string>()
  const env = options.env ?? process.env
  const token = readAccessToken(env)
  const organization = readOrganization(env)
  const unique = [...new Set(ids.map((id) => id.trim()).filter(Boolean))]
  if (!token || !organization || unique.length === 0) return images
  const fetchImpl = options.fetch ?? fetch
  await mapLimit(unique, 4, async (id) => {
    try {
      const { json } = await adoJson(fetchImpl, projectDescriptorUrl(organization, id), token, options.onError)
      const descriptor = graphStorageKeySchema.parse(json).value?.trim()
      if (!descriptor) return
      images.set(id, projectAvatarUrl(descriptor, organization))
    } catch {
      // A missing project image falls back to initials.
    }
  })
  return images
}

export async function listAdoProjects(
  options: AdoReaderOptions = {},
): Promise<Result<{ id: string; name: string }[]>> {
  const env = options.env ?? process.env
  const token = readAccessToken(env)
  if (!token) return { ok: false, message: missingTokenMessage }
  const organization = readOrganization(env)
  if (!organization) return { ok: false, message: missingOrganizationMessage }
  const fetchImpl = options.fetch ?? fetch
  const { base } = adoHosts(organization)
  try {
    const projects: { id: string; name: string }[] = []
    let continuation: string | undefined
    do {
      const url = new URL(`${base}/_apis/projects`)
      url.searchParams.set("api-version", apiVersion)
      if (continuation) url.searchParams.set("continuationToken", continuation)
      const page = await adoJson(fetchImpl, url.toString(), token, options.onError)
      const value = collectionSchema(projectSchema).parse(page.json).value ?? []
      for (const project of value) {
        const id = project.id?.trim()
        const name = project.name.trim()
        if (!id || !name) continue
        projects.push({ id, name })
      }
      continuation = page.continuation
    } while (continuation)
    return { ok: true, value: projects }
  } catch (error) {
    if (error instanceof AdoAuthError) return { ok: false, message: rejectedTokenMessage }
    return { ok: false, message: error instanceof Error ? error.message : "Azure DevOps request failed." }
  }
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
  const needle = trimmed.toLowerCase()
  try {
    const users = await fillGraphUserCache(organization, token, fetchImpl, needle, options.onError)
    const matched = users.filter((user) => graphUserMatchesPrefix(user, needle)).slice(0, identitySearchCap)
    const resolved = await mapLimit(matched, identitySearchCap, async (user) => {
      const id = await resolveStorageKey(user, organization, token, fetchImpl, options.onError)
      const displayName = graphUserLabel(user)
      if (!id || !displayName) return undefined
      return {
        id,
        displayName,
        imageUrl: identityImageUrl(id, organization),
      }
    })
    return { ok: true, value: resolved.filter((person): person is IdentityPerson => person != null) }
  } catch (error) {
    if (error instanceof AdoAuthError) return { ok: false, message: rejectedGraphTokenMessage }
    return { ok: false, message: error instanceof Error ? error.message : "Azure DevOps request failed." }
  }
}

export { workItemProjectFromUrl }
