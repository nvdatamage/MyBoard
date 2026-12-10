import {
  activeCommentsOnMyPrs,
  avatarSrc,
  buildBoard,
  projectFailureMessage,
  taggedPullRequests,
  type BoardTabs,
  type CommentCard,
  type DisplayComment,
  type PullRequest,
  type PullRequestCard,
  type Result,
  type WoundedPipelineCard,
} from "~/modules/board-policy/board-policy"
import type { CodeContextInput, CodeContextValue } from "~/modules/board-policy/board-policy"
import type { AdoReader, BoardRead, PullRequestScope } from "~/server/ado/client"

export type { PullRequestScope }

export type BoardPayload = BoardTabs & { tagged: PullRequestCard[]; errors: string[] }

export type PullRequestPhasePayload = {
  approved: BoardTabs["approved"]
  team: BoardTabs["team"]
  tagged: PullRequestCard[]
  errors: string[]
  userId: string
  displayName: string
  imageUrl?: string
  pullRequests: PullRequest[]
  failedProjects: string[]
  rosterError?: string
}

export type ThreadPhasePayload = {
  unanswered: BoardTabs["unanswered"]
  activeCommentsOnMyPrs: CommentCard[]
  replies: BoardTabs["replies"]
  errors: string[]
}

function proxyComment(comment: DisplayComment): DisplayComment {
  return { ...comment, imageUrl: avatarSrc(comment.imageUrl) }
}

function proxyCard(card: CommentCard): CommentCard {
  return {
    ...card,
    comment: proxyComment(card.comment),
    conversation: card.conversation.map(proxyComment),
  }
}

function proxyPullRequestCard(card: PullRequestCard): PullRequestCard {
  if (!card.author) return { ...card, createdAt: card.createdAt }
  return {
    ...card,
    createdAt: card.createdAt,
    author: { ...card.author, imageUrl: avatarSrc(card.author.imageUrl) },
  }
}

function proxyTabs(tabs: BoardTabs): BoardTabs {
  return {
    unanswered: tabs.unanswered.map(proxyCard),
    approved: tabs.approved,
    replies: tabs.replies.map(proxyCard),
    team: tabs.team.map(proxyPullRequestCard),
  }
}

function phaseErrors(failedProjects: string[], rosterError?: string): string[] {
  return [...(rosterError ? [rosterError] : []), ...failedProjects.map(projectFailureMessage)]
}

export async function loadPullRequests(
  reader: AdoReader,
  scope?: PullRequestScope,
  includeTagged = false,
): Promise<Result<PullRequestPhasePayload>> {
  const read = await reader.readPullRequests(scope)
  if (!read.ok) return read
  const teammateIds = read.value.teammateIds ?? []
  const tabs = proxyTabs(buildBoard(read.value.pullRequests, read.value.userId, teammateIds))
  const tagged = includeTagged
    ? taggedPullRequests(read.value.pullRequests, read.value.userId, teammateIds).map(proxyPullRequestCard)
    : []
  return {
    ok: true,
    value: {
      approved: tabs.approved,
      team: read.value.rosterError ? [] : tabs.team,
      tagged: read.value.rosterError ? [] : tagged,
      errors: phaseErrors(read.value.failedProjects, read.value.rosterError),
      userId: read.value.userId,
      displayName: read.value.displayName ?? "",
      imageUrl: read.value.imageUrl,
      pullRequests: read.value.pullRequests,
      failedProjects: read.value.failedProjects,
      rosterError: read.value.rosterError,
    },
  }
}

export async function loadThreads(reader: AdoReader, input: BoardRead): Promise<Result<ThreadPhasePayload>> {
  const read = await reader.readThreads(input)
  if (!read.ok) return read
  const tabs = proxyTabs(
    buildBoard(read.value.pullRequests, read.value.userId, read.value.teammateIds ?? []),
  )
  const wider = activeCommentsOnMyPrs(read.value.pullRequests, read.value.userId).map(proxyCard)
  return {
    ok: true,
    value: {
      unanswered: tabs.unanswered,
      activeCommentsOnMyPrs: wider,
      replies: tabs.replies,
      errors: phaseErrors(read.value.failedProjects, read.value.rosterError),
    },
  }
}

export async function loadBoard(reader: AdoReader): Promise<Result<BoardPayload>> {
  const first = await loadPullRequests(reader)
  if (!first.ok) return first
  const second = await loadThreads(reader, {
    userId: first.value.userId,
    displayName: first.value.displayName,
    imageUrl: first.value.imageUrl,
    pullRequests: first.value.pullRequests,
    failedProjects: first.value.failedProjects,
    rosterError: first.value.rosterError,
  })
  if (!second.ok) return second
  return {
    ok: true,
    value: {
      unanswered: second.value.unanswered,
      approved: first.value.approved,
      replies: second.value.replies,
      team: first.value.team,
      tagged: first.value.tagged,
      errors: second.value.errors,
    },
  }
}

export async function loadCommentCode(reader: AdoReader, input: CodeContextInput): Promise<Result<CodeContextValue>> {
  return reader.loadCode(input)
}

export type WoundedPipelinesPayload = {
  cards: WoundedPipelineCard[]
  errors: string[]
  noProjectsSaved: boolean
}

export async function loadWoundedPipelines(reader: AdoReader): Promise<Result<WoundedPipelinesPayload>> {
  return reader.readWoundedPipelines()
}
