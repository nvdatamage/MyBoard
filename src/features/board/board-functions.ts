import { createServerFn } from "@tanstack/solid-start"
import { z } from "zod"
import type {
  FileRange,
  HumanComment,
  PullRequest,
  PullRequestThread,
  Reviewer,
  WorkItem,
} from "~/modules/board-policy/board-policy"

export const pullRequestReadInput = z.object({
  scope: z.enum(["full", "created", "reviewer", "team", "replies"]).optional(),
  includeTagged: z.boolean().optional(),
})

export const loadPullRequestsFn = createServerFn({ method: "GET" })
  .validator(pullRequestReadInput)
  .handler(async ({ data }) => {
    const { defaultAdoReader } = await import("~/server/ado/client")
    const { loadPullRequests } = await import("./load-board")
    return loadPullRequests(defaultAdoReader(), data.scope, data.includeTagged)
  })

const humanCommentInput = z.object({
  id: z.number(),
  authorId: z.string(),
  authorName: z.string(),
  imageUrl: z.string().optional(),
  publishedAt: z.string(),
  text: z.string(),
}) satisfies z.ZodType<HumanComment>

const fileRangeInput = z.object({
  path: z.string(),
  startLine: z.number(),
  endLine: z.number(),
  iteration: z.number().optional(),
}) satisfies z.ZodType<FileRange>

const threadInput = z.object({
  id: z.number(),
  status: z.enum(["active", "pending", "fixed", "wontFix", "closed", "byDesign"]).nullable(),
  comments: z.array(humanCommentInput),
  fileRange: fileRangeInput.optional(),
}) satisfies z.ZodType<PullRequestThread>

const reviewerInput = z.object({
  id: z.string(),
  vote: z.number(),
  isRequired: z.boolean(),
  hasDeclined: z.boolean(),
}) satisfies z.ZodType<Reviewer>

const workItemInput = z.object({
  id: z.number(),
  title: z.string(),
  type: z.string(),
}) satisfies z.ZodType<WorkItem>

export const pullRequestInput = z.object({
  id: z.number(),
  title: z.string(),
  description: z.string(),
  status: z.enum(["active", "completed", "abandoned"]),
  isDraft: z.boolean(),
  creatorId: z.string(),
  creatorName: z.string(),
  creatorImageUrl: z.string().optional(),
  project: z.string(),
  organization: z.string(),
  repository: z.string(),
  repositoryId: z.string(),
  createdAt: z.string(),
  lastMergeSourceCommit: z.string().optional(),
  hasMergeConflicts: z.boolean(),
  reviewers: z.array(reviewerInput),
  threads: z.array(threadInput),
  workItems: z.array(workItemInput),
}) satisfies z.ZodType<PullRequest>

export const threadPhaseInput = z.object({
  userId: z.string(),
  pullRequests: z.array(pullRequestInput),
  failedProjects: z.array(z.string()),
  rosterError: z.string().optional(),
})

export const loadWoundedPipelinesFn = createServerFn({ method: "GET" }).handler(async () => {
  const { defaultAdoReader } = await import("~/server/ado/client")
  const { loadWoundedPipelines } = await import("./load-board")
  return loadWoundedPipelines(defaultAdoReader())
})

export const loadThreadsFn = createServerFn({ method: "POST" })
  .validator(threadPhaseInput)
  .handler(async ({ data }) => {
    const { defaultAdoReader } = await import("~/server/ado/client")
    const { loadThreads } = await import("./load-board")
    return loadThreads(defaultAdoReader(), data)
  })

const codeInput = z.object({
  project: z.string(),
  repositoryId: z.string(),
  pullRequestId: z.number(),
  threadId: z.number(),
  lastMergeSourceCommit: z.string().optional(),
})

export const loadCodeFn = createServerFn({ method: "POST" })
  .validator(codeInput)
  .handler(async ({ data }) => {
    const { defaultAdoReader } = await import("~/server/ado/client")
    const { loadCommentCode } = await import("./load-board")
    return loadCommentCode(defaultAdoReader(), data)
  })

const threadWriteInput = z.object({
  project: z.string(),
  repositoryId: z.string(),
  pullRequestId: z.number().int(),
  threadId: z.number().int(),
})

export const replyThreadInput = threadWriteInput.extend({
  content: z.string(),
})

export const resolveThreadInput = threadWriteInput

export const replyThreadFn = createServerFn({ method: "POST" })
  .validator(replyThreadInput)
  .handler(async ({ data }) => {
    const { defaultAdoReader } = await import("~/server/ado/client")
    return defaultAdoReader().replyToThread(data)
  })

export const resolveThreadFn = createServerFn({ method: "POST" })
  .validator(resolveThreadInput)
  .handler(async ({ data }) => {
    const { defaultAdoReader } = await import("~/server/ado/client")
    return defaultAdoReader().resolveThread(data)
  })

const teammateInput = z.object({
  id: z.string(),
  displayName: z.string(),
  imageUrl: z.string().optional(),
})

export const listTeamFn = createServerFn({ method: "GET" }).handler(async () => {
  const { listTeam } = await import("~/server/roster/roster-actions")
  return listTeam()
})

export const searchPeopleFn = createServerFn({ method: "POST" })
  .validator(z.object({ query: z.string() }))
  .handler(async ({ data }) => {
    const { searchPeople } = await import("~/server/roster/roster-actions")
    return searchPeople(data.query)
  })

export const addTeammateFn = createServerFn({ method: "POST" })
  .validator(teammateInput)
  .handler(async ({ data }) => {
    const { addTeammate } = await import("~/server/roster/roster-actions")
    return addTeammate(data)
  })

export const removeTeammateFn = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data }) => {
    const { removeTeammate } = await import("~/server/roster/roster-actions")
    return removeTeammate(data.id)
  })

const projectInput = z.object({
  id: z.string(),
  name: z.string(),
})

export const listProjectsFn = createServerFn({ method: "GET" }).handler(async () => {
  const { listProjects } = await import("~/server/roster/roster-actions")
  return listProjects()
})

export const searchProjectsFn = createServerFn({ method: "POST" })
  .validator(z.object({ query: z.string() }))
  .handler(async ({ data }) => {
    const { searchProjects } = await import("~/server/roster/roster-actions")
    return searchProjects(data.query)
  })

export const addProjectFn = createServerFn({ method: "POST" })
  .validator(projectInput)
  .handler(async ({ data }) => {
    const { addProject } = await import("~/server/roster/roster-actions")
    return addProject(data)
  })

export const removeProjectFn = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data }) => {
    const { removeProject } = await import("~/server/roster/roster-actions")
    return removeProject(data.id)
  })
