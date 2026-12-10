import { z } from "zod"

const identity = z
  .object({
    id: z.string().optional(),
    displayName: z.string().optional(),
    providerDisplayName: z.string().optional(),
    customDisplayName: z.string().optional(),
    imageUrl: z.string().optional(),
    _links: z
      .object({
        avatar: z.object({ href: z.string().optional() }).optional(),
      })
      .optional(),
  })
  .passthrough()

export const connectionDataSchema = z
  .object({
    authenticatedUser: identity,
  })
  .passthrough()

export const identitySearchItemSchema = z
  .object({
    id: z.string().optional(),
    providerDisplayName: z.string().optional(),
    customDisplayName: z.string().optional(),
    isContainer: z.boolean().optional(),
  })
  .passthrough()

export const graphUserSchema = z
  .object({
    descriptor: z.string().optional(),
    displayName: z.string().optional(),
    mailAddress: z.string().optional(),
    principalName: z.string().optional(),
    directoryAlias: z.string().optional(),
    subjectKind: z.string().optional(),
    originId: z.string().optional(),
    id: z.string().optional(),
    isContainer: z.boolean().optional(),
  })
  .passthrough()

export const graphStorageKeySchema = z
  .object({
    value: z.string().optional(),
  })
  .passthrough()

export const projectSchema = z
  .object({
    id: z.string().optional(),
    name: z.string(),
  })
  .passthrough()

export const latestBuildSchema = z
  .object({
    id: z.number(),
    buildNumber: z.string().nullish(),
    result: z.string().nullish(),
    status: z.string().nullish(),
    finishTime: z.string().nullish(),
    _links: z
      .object({
        web: z.object({ href: z.string().optional() }).optional(),
      })
      .optional(),
  })
  .passthrough()

export const buildDefinitionSchema = z
  .object({
    id: z.number(),
    name: z.string().optional(),
    path: z.string().optional(),
    queueStatus: z.string().optional(),
    project: z.object({ name: z.string().optional() }).optional(),
    latestBuild: latestBuildSchema.nullish(),
  })
  .passthrough()

export type AdoBuildDefinition = z.infer<typeof buildDefinitionSchema>

export const collectionSchema = <T extends z.ZodType>(item: T) =>
  z
    .object({
      value: z.array(item).optional(),
      continuationToken: z.string().optional(),
    })
    .passthrough()

export const reviewerSchema = z
  .object({
    id: z.string().optional(),
    vote: z.number().optional(),
    isRequired: z.boolean().optional(),
    hasDeclined: z.boolean().optional(),
    votedFor: z.array(z.unknown()).optional(),
  })
  .passthrough()

const commit = z
  .object({
    commitId: z.string().optional(),
  })
  .passthrough()

export const pullRequestSchema = z
  .object({
    pullRequestId: z.number(),
    title: z.string().optional(),
    description: z.string().nullish(),
    status: z.union([z.string(), z.number()]).optional(),
    isDraft: z.boolean().optional(),
    creationDate: z.string().optional(),
    createdBy: identity.optional(),
    repository: z
      .object({
        id: z.string().optional(),
        name: z.string().optional(),
        project: z.object({ id: z.string().optional(), name: z.string().optional() }).optional(),
      })
      .optional(),
    reviewers: z.array(reviewerSchema).optional(),
    lastMergeSourceCommit: commit.optional(),
    mergeStatus: z.union([z.string(), z.number()]).nullish(),
  })
  .passthrough()

export const commentSchema = z
  .object({
    id: z.number().optional(),
    author: identity.nullish(),
    content: z.string().nullish(),
    publishedDate: z.string().nullish(),
    isDeleted: z.boolean().nullish(),
    commentType: z.union([z.string(), z.number()]).nullish(),
  })
  .passthrough()

const filePosition = z
  .object({
    line: z.number().optional(),
    offset: z.number().optional(),
  })
  .passthrough()

export const threadSchema = z
  .object({
    id: z.number(),
    status: z.union([z.string(), z.number()]).nullish(),
    comments: z.array(commentSchema).nullish(),
    threadContext: z
      .object({
        filePath: z.string().nullish(),
        rightFileStart: filePosition.nullish(),
        rightFileEnd: filePosition.nullish(),
        leftFileStart: filePosition.nullish(),
        leftFileEnd: filePosition.nullish(),
      })
      .nullish(),
    pullRequestThreadContext: z
      .object({
        iterationContext: z
          .object({
            firstComparingIteration: z.number().nullish(),
            secondComparingIteration: z.number().nullish(),
          })
          .nullish(),
      })
      .nullish(),
  })
  .passthrough()

export const workItemRefSchema = z
  .object({
    id: z.union([z.string(), z.number()]).optional(),
    url: z.string().optional(),
  })
  .passthrough()

export const workItemSchema = z
  .object({
    id: z.number().optional(),
    fields: z
      .object({
        "System.Id": z.number().optional(),
        "System.Title": z.string().optional(),
        "System.WorkItemType": z.string().optional(),
      })
      .optional(),
    url: z.string().optional(),
  })
  .passthrough()

export const itemContentSchema = z
  .object({
    content: z.string().optional(),
  })
  .passthrough()

export const iterationSchema = z
  .object({
    sourceRefCommit: commit.optional(),
  })
  .passthrough()

export type AdoPullRequest = z.infer<typeof pullRequestSchema>
export type AdoThread = z.infer<typeof threadSchema>
export type AdoWorkItemRef = z.infer<typeof workItemRefSchema>
export type AdoWorkItem = z.infer<typeof workItemSchema>
