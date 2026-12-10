export type Result<T> = { ok: true; value: T } | { ok: false; message: string }

export type ThreadStatus = "active" | "pending" | "fixed" | "wontFix" | "closed" | "byDesign"

export type HumanComment = {
  id: number
  authorId: string
  authorName: string
  imageUrl?: string
  publishedAt: string
  text: string
}

export type Reviewer = {
  id: string
  vote: number
  isRequired: boolean
  hasDeclined: boolean
}

export type WorkItem = {
  id: number
  title: string
  type: string
}

export type DisplayedWorkItems = {
  items: WorkItem[]
  hiddenCount: number
}

const workItemTypeRank: Record<string, number> = {
  feature: 0,
  "user story": 1,
  story: 1,
  bug: 2,
  task: 3,
}

function rankWorkItemType(type: string): number {
  return workItemTypeRank[type.trim().toLowerCase()] ?? 4
}

export function displayedWorkItems(items: WorkItem[]): DisplayedWorkItems {
  const ranked = items
    .map((item, index) => ({ item, index }))
    .sort((left, right) => {
      const byRank = rankWorkItemType(left.item.type) - rankWorkItemType(right.item.type)
      return byRank !== 0 ? byRank : left.index - right.index
    })
    .map((entry) => entry.item)
  if (ranked.length <= 3) return { items: ranked, hiddenCount: 0 }
  return { items: ranked.slice(0, 2), hiddenCount: items.length - 2 }
}

export type FileRange = {
  path: string
  startLine: number
  endLine: number
  iteration?: number
}

export type PullRequestThread = {
  id: number
  status: ThreadStatus | null
  comments: HumanComment[]
  fileRange?: FileRange
}

export type PullRequest = {
  id: number
  title: string
  description: string
  status: "active" | "completed" | "abandoned"
  isDraft: boolean
  creatorId: string
  creatorName: string
  creatorImageUrl?: string
  project: string
  organization: string
  repository: string
  repositoryId: string
  createdAt: string
  lastMergeSourceCommit?: string
  hasMergeConflicts: boolean
  reviewers: Reviewer[]
  threads: PullRequestThread[]
  workItems: WorkItem[]
}

export type CodeLine = {
  number: number
  text: string
  highlighted: boolean
}

export type CodeWindow = {
  path: string
  lines: CodeLine[]
  truncated: boolean
}

export type CodeContextInput = {
  project: string
  repositoryId: string
  pullRequestId: number
  threadId: number
  lastMergeSourceCommit?: string
}

export type CodeContextValue = {
  comments: HumanComment[]
  code?: CodeWindow
  codeFailed: boolean
  message?: string
}

export type DisplayComment = {
  authorId: string
  authorName: string
  imageUrl?: string
  initials: string
  publishedAt: string
  text: string
  snippet: string
}

export type CommentCard = {
  key: string
  pullRequestId: number
  threadId: number
  title: string
  description: string
  project: string
  repository?: string
  repositoryName: string
  isDraft: boolean
  workItems: WorkItem[]
  adoUrl: string
  comment: DisplayComment
  conversation: DisplayComment[]
  fileRange?: FileRange
  lastMergeSourceCommit?: string
  repositoryId: string
  threadStatus: ThreadStatus | null
  creatorName: string
}

export type PullRequestCard = {
  key: string
  pullRequestId: number
  title: string
  description: string
  project: string
  repository?: string
  repositoryName: string
  isDraft: boolean
  workItems: WorkItem[]
  adoUrl: string
  creatorId: string
  creatorName: string
  createdAt: string
  createdByCurrentUser?: boolean
  hasMergeConflicts: boolean
  hasWaitingForAuthor: boolean
  author?: {
    name: string
    initials: string
    imageUrl?: string
  }
}

export type BoardTabs = {
  unanswered: CommentCard[]
  approved: PullRequestCard[]
  replies: CommentCard[]
  team: PullRequestCard[]
}

export const missingTokenMessage =
  "Set CLAUDE_ADO_PAT in the environment and restart."

export const missingOrganizationMessage =
  "Set ADO_ORGANIZATION in the environment and restart."

export const rejectedTokenMessage =
  "The token was rejected. It needs Code (Read) and Work Items (Read) on that Azure DevOps organization."

export const rejectedThreadsWriteMessage =
  "The token was rejected. It needs Pull Request Threads (Read & Write) on that Azure DevOps organization."

export const emptyReplyMessage = "Write a reply before sending."

export const replyTooLongMessage = "A reply can be at most 20,000 characters."

export const invalidThreadTargetMessage = "Pull request and thread ids must be integers."

export const maxReplyCharacters = 20_000

export const rejectedGraphTokenMessage =
  "The token was rejected. It needs Graph (Read) on that Azure DevOps organization."

export const codeSelectionFailedMessage = "The code selection could not be loaded."

export const emptyTabMessage = "Nothing matches."

export const rosterReadFailureMessage = "Could not read the team roster."

export function projectFailureMessage(project: string): string {
  return `Could not read project ${project}.`
}

export const rejectedBuildTokenMessage =
  "The token was rejected. It needs Build (Read) on that Azure DevOps organization."

export function projectBuildForbiddenMessage(project: string): string {
  return `Could not read project ${project}. The token needs Build (Read) on that Azure DevOps organization.`
}

export const chooseProjectsMessage = "Choose projects in Settings."

export type BuildLatest = {
  id: number
  buildNumber: string
  result?: string
  finishTime?: string
  webUrl?: string
}

export type BuildDefinitionRecord = {
  id: number
  name: string
  path: string
  project: string
  queueStatus?: string
  latestBuild?: BuildLatest
}

export type WoundedPipelineCard = {
  key: string
  definitionId: number
  name: string
  project: string
  runNumber: string
  finishTime: string
  folder?: string
  adoUrl: string
}

export function woundedRunUrl(input: {
  organization: string
  project: string
  buildId: number
  webHref?: string
}): string {
  if (input.webHref) {
    try {
      if (new URL(input.webHref).hostname === "dev.azure.com") return input.webHref
    } catch {
      // A bad link falls back to the results page for this build.
    }
  }
  return `https://dev.azure.com/${encodeURIComponent(input.organization)}/${encodeURIComponent(input.project)}/_build/results?buildId=${input.buildId}&view=results`
}

export function woundedPipelines(
  definitions: readonly BuildDefinitionRecord[],
  organization: string,
  now: Date = new Date(),
): WoundedPipelineCard[] {
  const failed = definitions.filter((definition) => definition.latestBuild?.result === "failed")
  const ordered = [...failed].sort((left, right) => {
    const byTime = (left.latestBuild?.finishTime ?? "").localeCompare(right.latestBuild?.finishTime ?? "")
    if (byTime !== 0) return byTime
    return left.id - right.id
  })
  return ordered.map((definition) => {
    const latest = definition.latestBuild!
    const folder = definition.path.length > 1 ? definition.path : undefined
    return {
      key: `${definition.project}:${definition.id}`,
      definitionId: definition.id,
      name: definition.name,
      project: definition.project,
      runNumber: latest.buildNumber,
      finishTime: latest.finishTime ? formatCentralTime(latest.finishTime, now) : "",
      ...(folder ? { folder } : {}),
      adoUrl: woundedRunUrl({
        organization,
        project: definition.project,
        buildId: latest.id,
        webHref: latest.webUrl,
      }),
    }
  })
}

export function collapseWhitespace(text: string): string {
  return text.replace(/\s+/g, " ").trim()
}

export function snippet(text: string): string {
  const collapsed = collapseWhitespace(text)
  if (collapsed.length <= 100) return collapsed
  return `${collapsed.slice(0, 100)}...`
}

type ChicagoDay = { year: number; month: number; day: number }

export function formatCentralTime(iso: string, now: Date = new Date()): string {
  const date = new Date(iso)
  const time = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(date)
    .replace(/\u202f/g, " ")
  const commentDay = chicagoCalendarDay(date)
  const today = chicagoCalendarDay(now)
  let day = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date)
  if (sameChicagoDay(commentDay, today)) day = "Today"
  else if (sameChicagoDay(commentDay, previousChicagoDay(today))) day = "Yesterday"
  return `${day}, ${time} ${chicagoZone(date)}`.replace(/\u202f/g, " ")
}

function chicagoCalendarDay(date: Date): ChicagoDay {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date)
  const read = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value)
  return { year: read("year"), month: read("month"), day: read("day") }
}

function previousChicagoDay(day: ChicagoDay): ChicagoDay {
  const previous = new Date(Date.UTC(day.year, day.month - 1, day.day, 12) - 24 * 60 * 60 * 1000)
  return {
    year: previous.getUTCFullYear(),
    month: previous.getUTCMonth() + 1,
    day: previous.getUTCDate(),
  }
}

function sameChicagoDay(left: ChicagoDay, right: ChicagoDay): boolean {
  return left.year === right.year && left.month === right.month && left.day === right.day
}

function chicagoZone(date: Date): "CST" | "CDT" {
  const name = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    timeZoneName: "short",
  })
    .formatToParts(date)
    .find((part) => part.type === "timeZoneName")?.value
  if (name === "CDT" || name === "CST") return name
  const chicagoHour = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Chicago",
      hour: "numeric",
      hourCycle: "h23",
    }).format(date),
  )
  const utcHour = date.getUTCHours()
  const offset = (utcHour - chicagoHour + 24) % 24
  return offset === 5 ? "CDT" : "CST"
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  const first = parts[0][0] ?? ""
  const last = parts[parts.length - 1][0] ?? ""
  return `${first}${last}`.toUpperCase()
}

export function codeWindow(input: {
  path: string
  fileText: string
  startLine: number
  endLine: number
}): CodeWindow {
  const lines = input.fileText.split("\n")
  const total = lines.length
  const startLine = Math.max(1, input.startLine)
  const endLine = Math.max(startLine, input.endLine)
  const truncated = endLine - startLine + 1 > 40
  const highlightedEnd = truncated ? startLine + 39 : endLine
  const windowStart = Math.max(1, startLine - 3)
  const windowEnd = Math.min(total, highlightedEnd + 3)
  const windowLines: CodeLine[] = []
  for (let number = windowStart; number <= windowEnd; number += 1) {
    windowLines.push({
      number,
      text: lines[number - 1] ?? "",
      highlighted: number >= startLine && number <= highlightedEnd,
    })
  }
  return { path: input.path, lines: windowLines, truncated }
}

export function repositoryLabel(project: string, repository: string): string | undefined {
  if (project.toLowerCase() === repository.toLowerCase()) return undefined
  return repository
}

export function pullRequestUrl(
  organization: string,
  project: string,
  repository: string,
  pullRequestId: number,
): string {
  return `https://dev.azure.com/${encodeURIComponent(organization)}/${encodeURIComponent(project)}/_git/${encodeURIComponent(repository)}/pullrequest/${pullRequestId}`
}

export function threadUrl(
  organization: string,
  project: string,
  repository: string,
  pullRequestId: number,
  threadId: number,
): string {
  return `${pullRequestUrl(organization, project, repository, pullRequestId)}?_a=files&discussionId=${threadId}`
}

export type AgentMetadataTab = "comments" | "approved" | "replies" | "team"

function organizationFromAdoUrl(url: string): string {
  try {
    const first = new URL(url).pathname.split("/").filter(Boolean)[0]
    return first ? decodeURIComponent(first) : ""
  } catch {
    return ""
  }
}

function isCommentCard(card: CommentCard | PullRequestCard): card is CommentCard {
  return "threadId" in card
}

function metadataMode(card: CommentCard | PullRequestCard, tab: AgentMetadataTab): string {
  if (tab === "comments") return "own-pr"
  if (tab === "replies") return "resolve-threads"
  if (tab === "approved") return "none"
  return "createdByCurrentUser" in card && card.createdByCurrentUser ? "own-pr" : "review-others"
}

function threadStatusLabel(status: ThreadStatus | null): string {
  if (status === "active") return "Active"
  if (status === "pending") return "Pending"
  return status ?? "?"
}

function fileLine(range?: FileRange): string {
  if (!range) return "File: none"
  return `File: ${range.path} ${range.startLine}-${range.endLine}`
}

export function agentMetadata(card: CommentCard | PullRequestCard, tab: AgentMetadataTab): string {
  const lines = [`Mode: ${metadataMode(card, tab)}`]
  if (tab === "approved") {
    lines.push("The user will say what to do with this approved pull request.")
  }
  lines.push(
    `Org: ${organizationFromAdoUrl(card.adoUrl)}`,
    `Project: ${card.project}`,
    `Repository: ${card.repositoryName}`,
    `Pull request: ${card.pullRequestId}`,
    `Title: ${card.title}`,
    `Draft: ${card.isDraft ? "yes" : "no"}`,
    `URL: ${card.adoUrl}`,
    `Author: ${card.creatorName.trim() ? card.creatorName : "?"}`,
  )
  if (card.workItems.length === 0) {
    lines.push("Work items: none")
  } else {
    lines.push("Work items:")
    for (const item of card.workItems) {
      lines.push(`${item.type} ${item.id}`, item.title)
    }
  }
  if (!card.description.trim()) {
    lines.push("Description: none")
  } else {
    lines.push("Description:", card.description)
  }
  if (isCommentCard(card)) {
    lines.push(`Thread: ${card.threadId}`, `Thread status: ${threadStatusLabel(card.threadStatus)}`, fileLine(card.fileRange))
    const comments = tab === "replies" ? card.conversation : [card.comment]
    for (const comment of comments) {
      lines.push(comment.authorName, comment.publishedAt, comment.text)
    }
  }
  return lines.join("\n")
}

function isOpen(pr: PullRequest): boolean {
  return pr.status === "active"
}

function isBlocking(status: ThreadStatus | null): boolean {
  return status === "active" || status === "pending"
}

export function displayComment(comment: HumanComment): DisplayComment {
  return {
    authorId: comment.authorId,
    authorName: comment.authorName,
    imageUrl: comment.imageUrl,
    initials: initials(comment.authorName),
    publishedAt: formatCentralTime(comment.publishedAt),
    text: comment.text,
    snippet: snippet(comment.text),
  }
}

function pullRequestCard(pr: PullRequest): PullRequestCard {
  return {
    key: `${pr.project}:${pr.repositoryId}:${pr.id}`,
    pullRequestId: pr.id,
    title: pr.title,
    description: pr.description,
    project: pr.project,
    repository: repositoryLabel(pr.project, pr.repository),
    repositoryName: pr.repository,
    isDraft: pr.isDraft,
    workItems: pr.workItems,
    adoUrl: pullRequestUrl(pr.organization, pr.project, pr.repository, pr.id),
    creatorId: pr.creatorId,
    creatorName: pr.creatorName,
    createdAt: pr.createdAt,
    hasMergeConflicts: pr.hasMergeConflicts,
    hasWaitingForAuthor: pr.reviewers.some((reviewer) => reviewer.vote === -5),
  }
}

function commentCard(pr: PullRequest, thread: PullRequestThread, shown: HumanComment, conversation: HumanComment[]): CommentCard {
  return {
    key: `${pr.project}:${pr.repositoryId}:${pr.id}:${thread.id}`,
    pullRequestId: pr.id,
    threadId: thread.id,
    title: pr.title,
    description: pr.description,
    project: pr.project,
    repository: repositoryLabel(pr.project, pr.repository),
    repositoryName: pr.repository,
    isDraft: pr.isDraft,
    workItems: pr.workItems,
    adoUrl: threadUrl(pr.organization, pr.project, pr.repository, pr.id, thread.id),
    comment: displayComment(shown),
    conversation: conversation.map(displayComment),
    fileRange: thread.fileRange,
    lastMergeSourceCommit: pr.lastMergeSourceCommit,
    repositoryId: pr.repositoryId,
    threadStatus: thread.status,
    creatorName: pr.creatorName,
  }
}

type AgeRank = {
  at: string
  pullRequestId: number
  threadId?: number
}

function compareAge(a: AgeRank, b: AgeRank): number {
  if (a.at === "" && b.at === "" && a.threadId === undefined && b.threadId === undefined) return 0
  const byTime = a.at.localeCompare(b.at)
  if (byTime !== 0) return byTime
  if (a.pullRequestId !== b.pullRequestId) return a.pullRequestId - b.pullRequestId
  return (a.threadId ?? 0) - (b.threadId ?? 0)
}

export function orderPullRequestsByAge(cards: PullRequestCard[]): PullRequestCard[] {
  return [...cards].sort((a, b) =>
    compareAge(
      { at: a.createdAt, pullRequestId: a.pullRequestId },
      { at: b.createdAt, pullRequestId: b.pullRequestId },
    ),
  )
}

function latestHuman(comments: HumanComment[]): HumanComment | undefined {
  return comments[comments.length - 1]
}

function latestOther(comments: HumanComment[], userId: string): HumanComment | undefined {
  for (let index = comments.length - 1; index >= 0; index -= 1) {
    if (comments[index].authorId !== userId) return comments[index]
  }
  return undefined
}

function ownOpenCommentCards(pullRequests: PullRequest[], userId: string, includeUserLast: boolean): CommentCard[] {
  const ranked: (AgeRank & { card: CommentCard })[] = []
  for (const pr of pullRequests) {
    if (!isOpen(pr) || pr.creatorId !== userId) continue
    for (const thread of pr.threads) {
      if (!isBlocking(thread.status)) continue
      const humans = thread.comments
      if (!humans.some((comment) => comment.authorId !== userId)) continue
      const latest = latestHuman(humans)
      if (!latest) continue
      if (!includeUserLast && latest.authorId === userId) continue
      const shown = includeUserLast ? latest : latestOther(humans, userId)
      if (!shown) continue
      ranked.push({
        at: shown.publishedAt,
        pullRequestId: pr.id,
        threadId: thread.id,
        card: commentCard(pr, thread, shown, humans),
      })
    }
  }
  return ranked.sort(compareAge).map((item) => item.card)
}

export function unansweredComments(pullRequests: PullRequest[], userId: string): CommentCard[] {
  return ownOpenCommentCards(pullRequests, userId, false)
}

export function activeCommentsOnMyPrs(pullRequests: PullRequest[], userId: string): CommentCard[] {
  return ownOpenCommentCards(pullRequests, userId, true)
}

export type CommentListKind = "unanswered" | "active" | "replies"

export function applyReply(
  cards: CommentCard[],
  key: string,
  added: DisplayComment,
  userId: string,
  list: CommentListKind,
): CommentCard[] {
  return cards.flatMap((card) => {
    if (card.key !== key) return [card]
    const conversation = [...card.conversation, added]
    const latest = conversation[conversation.length - 1] ?? added
    if (list === "unanswered" && latest.authorId === userId) return []
    const other = [...conversation].reverse().find((comment) => comment.authorId !== userId)
    const comment = list === "replies" ? (other ?? card.comment) : latest
    return [{ ...card, conversation, comment }]
  })
}

export function dropResolved(cards: CommentCard[], key: string): CommentCard[] {
  return cards.filter((card) => card.key !== key)
}

export function isApproved(pr: PullRequest): boolean {
  const reviewers = pr.reviewers
  if (!reviewers.some((reviewer) => reviewer.vote === 10)) return false
  if (reviewers.some((reviewer) => reviewer.vote === -5 || reviewer.vote === -10)) return false
  if (reviewers.some((reviewer) => reviewer.isRequired && reviewer.hasDeclined)) return false
  if (reviewers.some((reviewer) => reviewer.isRequired && reviewer.vote !== 10)) return false
  return true
}

export function approvedPullRequests(
  pullRequests: PullRequest[],
  userId: string,
  teammateIds: readonly string[] = [],
): PullRequestCard[] {
  const creators = new Set([userId, ...teammateIds])
  const ranked: (AgeRank & { card: PullRequestCard })[] = []
  for (const pr of pullRequests) {
    if (!isOpen(pr) || !creators.has(pr.creatorId)) continue
    if (!isApproved(pr)) continue
    ranked.push({
      at: pr.createdAt,
      pullRequestId: pr.id,
      card: { ...pullRequestCard(pr), createdByCurrentUser: pr.creatorId === userId },
    })
  }
  return ranked.sort(compareAge).map((item) => item.card)
}

export function filterOnlyMine(cards: PullRequestCard[]): PullRequestCard[] {
  return cards.filter((card) => card.createdByCurrentUser)
}

function isDirectReviewer(pr: PullRequest, userId: string): boolean {
  const mine = pr.reviewers.find((reviewer) => reviewer.id === userId)
  return Boolean(mine && !mine.hasDeclined)
}

function cardAuthor(pr: PullRequest): NonNullable<PullRequestCard["author"]> {
  return {
    name: pr.creatorName,
    initials: initials(pr.creatorName),
    imageUrl: pr.creatorImageUrl,
  }
}

function openCard(pr: PullRequest, userId: string): PullRequestCard {
  return {
    ...pullRequestCard(pr),
    author: cardAuthor(pr),
    createdByCurrentUser: pr.creatorId === userId,
  }
}

export function teamPullRequests(
  pullRequests: PullRequest[],
  userId: string,
  teammateIds: readonly string[] = [],
): PullRequestCard[] {
  const creators = new Set([userId, ...teammateIds])
  const cards: PullRequestCard[] = []
  for (const pr of pullRequests) {
    if (!isOpen(pr) || !creators.has(pr.creatorId)) continue
    if (isApproved(pr)) continue
    cards.push(openCard(pr, userId))
  }
  return orderPullRequestsByAge(cards)
}

export function taggedPullRequests(
  pullRequests: PullRequest[],
  userId: string,
  teammateIds: readonly string[] = [],
): PullRequestCard[] {
  const creators = new Set([userId, ...teammateIds])
  const cards: PullRequestCard[] = []
  for (const pr of pullRequests) {
    if (!isOpen(pr) || creators.has(pr.creatorId)) continue
    if (!isDirectReviewer(pr, userId)) continue
    cards.push(openCard(pr, userId))
  }
  return orderPullRequestsByAge(cards)
}

export function openPullRequests(
  pullRequests: PullRequest[],
  userId: string,
  teammateIds: readonly string[] = [],
  options: { includeTagged?: boolean; onlyMine?: boolean } = {},
): PullRequestCard[] {
  const team = teamPullRequests(pullRequests, userId, teammateIds)
  const cards =
    options.includeTagged && !options.onlyMine
      ? [...team, ...taggedPullRequests(pullRequests, userId, teammateIds)]
      : team
  const ordered = orderPullRequestsByAge(cards)
  if (options.onlyMine) return filterOnlyMine(ordered)
  return ordered
}

export function commentReplies(pullRequests: PullRequest[], userId: string): CommentCard[] {
  const ranked: (AgeRank & { card: CommentCard })[] = []
  for (const pr of pullRequests) {
    if (!isOpen(pr) || pr.creatorId === userId) continue
    for (const thread of pr.threads) {
      if (!isBlocking(thread.status)) continue
      const humans = thread.comments
      const userIndex = humans.findIndex((comment) => comment.authorId === userId)
      if (userIndex < 0) continue
      if (!humans.slice(userIndex + 1).some((comment) => comment.authorId !== userId)) continue
      const shown = latestOther(humans, userId)
      if (!shown) continue
      ranked.push({
        at: shown.publishedAt,
        pullRequestId: pr.id,
        threadId: thread.id,
        card: commentCard(pr, thread, shown, humans.slice(userIndex)),
      })
    }
  }
  return ranked.sort(compareAge).map((item) => item.card)
}

export function buildBoard(
  pullRequests: PullRequest[],
  userId: string,
  teammateIds: readonly string[] = [],
): BoardTabs {
  return {
    unanswered: unansweredComments(pullRequests, userId),
    approved: approvedPullRequests(pullRequests, userId, teammateIds),
    replies: commentReplies(pullRequests, userId),
    team: teamPullRequests(pullRequests, userId, teammateIds),
  }
}

export function avatarSrc(imageUrl?: string): string | undefined {
  if (!imageUrl) return undefined
  return `/api/avatar?url=${encodeURIComponent(imageUrl)}`
}
