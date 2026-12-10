import type {
  BuildDefinitionRecord,
  FileRange,
  HumanComment,
  PullRequest,
  PullRequestThread,
  Reviewer,
  ThreadStatus,
  WorkItem,
} from "~/modules/board-policy/board-policy"
import type { AdoBuildDefinition, AdoPullRequest, AdoThread, AdoWorkItem, AdoWorkItemRef } from "./schemas"

export function mapThreadStatus(value: unknown): ThreadStatus | null {
  if (value === undefined || value === null || value === "" || value === 0) return null
  const text = String(value)
  const lower = text.toLowerCase()
  if (text === "1" || lower === "active") return "active"
  if (text === "2" || lower === "fixed") return "fixed"
  if (text === "3" || lower === "wontfix") return "wontFix"
  if (text === "4" || lower === "closed") return "closed"
  if (text === "5" || lower === "bydesign") return "byDesign"
  if (text === "6" || lower === "pending") return "pending"
  return null
}

function mapPrStatus(value: unknown): PullRequest["status"] {
  const text = String(value ?? "active")
  const lower = text.toLowerCase()
  if (text === "3" || lower === "completed") return "completed"
  if (text === "2" || lower === "abandoned") return "abandoned"
  return "active"
}

function mapHasMergeConflicts(value: unknown): boolean {
  if (value === undefined || value === null || value === "") return false
  const text = String(value).toLowerCase()
  return text === "2" || text === "conflicts"
}

function isTextComment(commentType: unknown): boolean {
  if (commentType === undefined || commentType === null) return true
  if (commentType === 1) return true
  return String(commentType).toLowerCase() === "text"
}

export function mapHumanComments(thread: AdoThread): HumanComment[] {
  const comments = [...(thread.comments ?? [])]
    .filter((comment) => !comment.isDeleted && isTextComment(comment.commentType))
    .map((comment) => ({
      id: comment.id ?? 0,
      authorId: comment.author?.id ?? "",
      authorName: comment.author?.displayName ?? "",
      imageUrl: comment.author?.imageUrl ?? comment.author?._links?.avatar?.href,
      publishedAt: comment.publishedDate ?? "",
      text: comment.content ?? "",
    }))
  return comments.sort((a, b) => a.publishedAt.localeCompare(b.publishedAt))
}

export function mapFileRange(thread: AdoThread): FileRange | undefined {
  const context = thread.threadContext
  if (!context?.filePath) return undefined
  const start = context.rightFileStart ?? context.leftFileStart
  const end = context.rightFileEnd ?? context.leftFileEnd
  if (!start?.line || !end?.line) return undefined
  const path = context.filePath.replace(/^\//, "")
  const iteration = thread.pullRequestThreadContext?.iterationContext?.secondComparingIteration
  return {
    path,
    startLine: start.line,
    endLine: end.line,
    iteration: iteration ?? undefined,
  }
}

export function mapThread(thread: AdoThread): PullRequestThread {
  return {
    id: thread.id,
    status: mapThreadStatus(thread.status),
    comments: mapHumanComments(thread),
    fileRange: mapFileRange(thread),
  }
}

export function mapReviewers(raw: AdoPullRequest["reviewers"]): Reviewer[] {
  return (raw ?? [])
    .filter((reviewer) => Boolean(reviewer.id))
    .map((reviewer) => ({
      id: reviewer.id as string,
      vote: reviewer.vote ?? 0,
      isRequired: reviewer.isRequired ?? false,
      hasDeclined: reviewer.hasDeclined ?? false,
    }))
}

export function workItemProjectFromUrl(url: string | undefined): string | undefined {
  if (!url) return undefined
  try {
    const parsed = new URL(url)
    const parts = parsed.pathname.split("/").filter(Boolean)
    const apis = parts.indexOf("_apis")
    if (apis < 2) return undefined
    const before = parts[apis - 1]
    if (!before) return undefined
    return decodeURIComponent(before)
  } catch {
    return undefined
  }
}

export function mapWorkItem(item: AdoWorkItem): WorkItem | undefined {
  const id = item.id ?? item.fields?.["System.Id"]
  const title = item.fields?.["System.Title"]
  const type = item.fields?.["System.WorkItemType"]
  if (id === undefined || title === undefined || type === undefined) return undefined
  return { id, title, type }
}

export function mapWorkItemRefs(refs: AdoWorkItemRef[]): { id: number; project?: string }[] {
  const items: { id: number; project?: string }[] = []
  for (const ref of refs) {
    const id = Number(ref.id)
    if (!Number.isFinite(id)) continue
    items.push({ id, project: workItemProjectFromUrl(ref.url) })
  }
  return items
}

export function mapPullRequest(input: {
  pullRequest: AdoPullRequest
  project: string
  organization: string
  threads: AdoThread[]
  workItems: WorkItem[]
}): PullRequest {
  const raw = input.pullRequest
  const repository = raw.repository?.name ?? input.project
  return {
    id: raw.pullRequestId,
    title: raw.title ?? "",
    description: raw.description ?? "",
    status: mapPrStatus(raw.status),
    isDraft: raw.isDraft ?? false,
    creatorId: raw.createdBy?.id ?? "",
    creatorName: raw.createdBy?.displayName ?? "",
    creatorImageUrl: raw.createdBy?.imageUrl ?? raw.createdBy?._links?.avatar?.href,
    project: raw.repository?.project?.name ?? input.project,
    organization: input.organization,
    repository,
    repositoryId: raw.repository?.id ?? repository,
    createdAt: raw.creationDate ?? "",
    lastMergeSourceCommit: raw.lastMergeSourceCommit?.commitId,
    hasMergeConflicts: mapHasMergeConflicts(raw.mergeStatus),
    reviewers: mapReviewers(raw.reviewers),
    threads: input.threads.map(mapThread),
    workItems: input.workItems,
  }
}

export function mapBuildDefinition(definition: AdoBuildDefinition, projectName: string): BuildDefinitionRecord {
  const latest = definition.latestBuild
  return {
    id: definition.id,
    name: definition.name ?? "",
    path: definition.path ?? "\\",
    project: definition.project?.name || projectName,
    ...(definition.queueStatus ? { queueStatus: definition.queueStatus } : {}),
    ...(latest
      ? {
          latestBuild: {
            id: latest.id,
            buildNumber: latest.buildNumber ?? String(latest.id),
            ...(latest.result ? { result: latest.result } : {}),
            ...(latest.finishTime ? { finishTime: latest.finishTime } : {}),
            ...(latest._links?.web?.href ? { webUrl: latest._links.web.href } : {}),
          },
        }
      : {}),
  }
}
