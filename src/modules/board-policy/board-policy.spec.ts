import { describe, expect, it, vi } from "vitest"
import {
  activeCommentsOnMyPrs,
  agentMetadata,
  applyReply,
  approvedPullRequests,
  buildBoard,
  codeWindow,
  commentReplies,
  displayedWorkItems,
  dropResolved,
  filterOnlyMine,
  formatCentralTime,
  woundedPipelines,
  type BuildDefinitionRecord,
  isApproved,
  openPullRequests,
  orderPullRequestsByAge,
  snippet,
  taggedPullRequests,
  teamPullRequests,
  unansweredComments,
  type DisplayComment,
  type HumanComment,
  type PullRequest,
  type PullRequestThread,
  type Reviewer,
  type WorkItem,
} from "./board-policy"

const me = "user-me"
const other = "user-other"

function comment(partial: Partial<HumanComment> & Pick<HumanComment, "authorId" | "text">): HumanComment {
  return {
    id: partial.id ?? 1,
    authorName: partial.authorName ?? (partial.authorId === me ? "Casey Nguyen" : "Riley Chen"),
    publishedAt: partial.publishedAt ?? "2026-07-15T20:30:00Z",
    ...partial,
  }
}

function thread(partial: Partial<PullRequestThread> = {}): PullRequestThread {
  return {
    id: partial.id ?? 12,
    status: partial.status === undefined ? "active" : partial.status,
    comments: partial.comments ?? [comment({ authorId: other, text: "Please fix this." })],
    fileRange: partial.fileRange,
  }
}

function reviewer(partial: Partial<Reviewer> & Pick<Reviewer, "id">): Reviewer {
  return {
    vote: 0,
    isRequired: false,
    hasDeclined: false,
    ...partial,
  }
}

function pr(partial: Partial<PullRequest> = {}): PullRequest {
  return {
    id: partial.id ?? 1842,
    title: partial.title ?? "Keep the return URL",
    description: partial.description ?? "",
    status: partial.status ?? "active",
    isDraft: partial.isDraft ?? false,
    creatorId: partial.creatorId ?? me,
    creatorName: partial.creatorName ?? "",
    creatorImageUrl: partial.creatorImageUrl,
    project: partial.project ?? "Platform",
    organization: partial.organization ?? "example",
    repository: partial.repository ?? "api",
    repositoryId: partial.repositoryId ?? "repo-api",
    createdAt: partial.createdAt ?? "2026-07-01T12:00:00Z",
    lastMergeSourceCommit: partial.lastMergeSourceCommit,
    hasMergeConflicts: partial.hasMergeConflicts ?? false,
    reviewers: partial.reviewers ?? [],
    threads: partial.threads ?? [],
    workItems: partial.workItems ?? [],
  }
}

function ids(cards: { pullRequestId: number; threadId?: number }[]): number[] {
  return cards.map((card) => card.threadId ?? card.pullRequestId)
}

describe("snippet", () => {
  it("keeps 100 characters with no ellipsis", () => {
    const text = "a".repeat(100)
    expect(snippet(text)).toBe(text)
    expect(snippet(text).includes("...")).toBe(false)
  })

  it("adds ... after a longer snippet", () => {
    const text = `${"a".repeat(100)}b`
    expect(snippet(text)).toBe(`${"a".repeat(100)}...`)
  })
})

describe("America/Chicago formatting", () => {
  const july15 = "2026-07-15T20:30:00Z"

  it("shows a summer instant two Chicago days later as Jul 15, 2026, 3:30 PM CDT", () => {
    expect(formatCentralTime(july15, new Date("2026-07-17T17:00:00Z"))).toBe("Jul 15, 2026, 3:30 PM CDT")
  })

  it("shows a winter instant as Jan 15, 2026, 2:30 PM CST", () => {
    expect(formatCentralTime("2026-01-15T20:30:00Z", new Date("2026-01-17T17:00:00Z"))).toBe(
      "Jan 15, 2026, 2:30 PM CST",
    )
  })

  it("keeps a future Chicago day as a real date", () => {
    expect(formatCentralTime(july15, new Date("2026-07-14T17:00:00Z"))).toBe("Jul 15, 2026, 3:30 PM CDT")
  })

  it("says Today on the same Chicago calendar day", () => {
    expect(formatCentralTime(july15, new Date("2026-07-15T21:00:00Z"))).toBe("Today, 3:30 PM CDT")
  })

  it("says Yesterday for the previous Chicago calendar day", () => {
    expect(formatCentralTime(july15, new Date("2026-07-16T17:00:00Z"))).toBe("Yesterday, 3:30 PM CDT")
  })

  it("splits Today and Yesterday at midnight in CST", () => {
    const now = new Date("2026-01-16T12:00:00Z")
    expect(formatCentralTime("2026-01-16T05:59:00Z", now)).toBe("Yesterday, 11:59 PM CST")
    expect(formatCentralTime("2026-01-16T06:01:00Z", now)).toBe("Today, 12:01 AM CST")
  })

  it("splits Today and Yesterday at midnight in CDT", () => {
    const now = new Date("2026-07-16T12:00:00Z")
    expect(formatCentralTime("2026-07-16T04:59:00Z", now)).toBe("Yesterday, 11:59 PM CDT")
    expect(formatCentralTime("2026-07-16T05:01:00Z", now)).toBe("Today, 12:01 AM CDT")
  })

  it("says Yesterday for the Chicago day after spring forward", () => {
    expect(formatCentralTime("2026-03-08T13:30:00Z", new Date("2026-03-09T05:30:00Z"))).toBe(
      "Yesterday, 8:30 AM CDT",
    )
  })
})

describe("code window", () => {
  it("includes three surrounding lines", () => {
    const fileText = Array.from({ length: 20 }, (_, index) => `line ${index + 1}`).join("\n")
    const window = codeWindow({ path: "src/auth/readReturnUrl.ts", fileText, startLine: 10, endLine: 12 })
    expect(window.path).toBe("src/auth/readReturnUrl.ts")
    expect(window.lines.map((line) => line.number)).toEqual([7, 8, 9, 10, 11, 12, 13, 14, 15])
    expect(window.lines.filter((line) => line.highlighted).map((line) => line.number)).toEqual([10, 11, 12])
    expect(window.truncated).toBe(false)
  })

  it("cuts a highlighted range at 40 lines", () => {
    const fileText = Array.from({ length: 80 }, (_, index) => `line ${index + 1}`).join("\n")
    const window = codeWindow({ path: "src/long.ts", fileText, startLine: 10, endLine: 60 })
    const highlighted = window.lines.filter((line) => line.highlighted)
    expect(highlighted).toHaveLength(40)
    expect(highlighted[0]?.number).toBe(10)
    expect(highlighted.at(-1)?.number).toBe(49)
    expect(window.truncated).toBe(true)
    expect(window.lines.at(-1)?.number).toBe(52)
  })
})

describe("unanswered comments", () => {
  it("shows a reviewer comment the user has not answered", () => {
    const cards = unansweredComments([pr({ threads: [thread()] })], me)
    expect(cards).toHaveLength(1)
    expect(cards[0]?.threadId).toBe(12)
  })

  it("includes a draft pull request", () => {
    const cards = unansweredComments([pr({ isDraft: true, threads: [thread()] })], me)
    expect(cards).toHaveLength(1)
  })

  it("includes a pending thread", () => {
    const cards = unansweredComments([pr({ threads: [thread({ status: "pending" })] })], me)
    expect(cards).toHaveLength(1)
  })

  it("omits a thread when the user replied last", () => {
    const cards = unansweredComments(
      [
        pr({
          threads: [
            thread({
              comments: [
                comment({ authorId: other, text: "Please fix this." }),
                comment({ id: 2, authorId: me, text: "Done." }),
              ],
            }),
          ],
        }),
      ],
      me,
    )
    expect(cards).toHaveLength(0)
  })

  it("omits resolved thread statuses", () => {
    for (const status of ["fixed", "wontFix", "closed", "byDesign"] as const) {
      expect(unansweredComments([pr({ threads: [thread({ status })] })], me)).toHaveLength(0)
    }
  })

  it("omits a thread with no status", () => {
    expect(unansweredComments([pr({ threads: [thread({ status: null })] })], me)).toHaveLength(0)
  })

  it("omits a system-only thread", () => {
    expect(unansweredComments([pr({ threads: [thread({ comments: [] })] })], me)).toHaveLength(0)
  })

  it("omits completed and abandoned pull requests", () => {
    expect(unansweredComments([pr({ status: "completed", threads: [thread()] })], me)).toHaveLength(0)
    expect(unansweredComments([pr({ status: "abandoned", threads: [thread()] })], me)).toHaveLength(0)
  })

  it("ignores a deleted reply and uses the remaining human comment", () => {
    const cards = unansweredComments(
      [
        pr({
          threads: [
            thread({
              comments: [comment({ authorId: other, text: "Still open." })],
            }),
          ],
        }),
      ],
      me,
    )
    expect(cards[0]?.comment.text).toBe("Still open.")
  })

  it("orders newest unanswered comment first", () => {
    const cards = unansweredComments(
      [
        pr({
          threads: [
            thread({
              id: 1,
              comments: [comment({ authorId: other, publishedAt: "2026-07-01T12:00:00Z", text: "older" })],
            }),
            thread({
              id: 2,
              comments: [comment({ authorId: other, publishedAt: "2026-07-02T12:00:00Z", text: "newer" })],
            }),
          ],
        }),
      ],
      me,
    )
    expect(ids(cards)).toEqual([1, 2])
  })

  it("keeps the full human thread and pastes only the latest other comment", () => {
    const cards = unansweredComments(
      [
        pr({
          threads: [
            thread({
              comments: [
                comment({ authorId: me, authorName: "Casey Nguyen", text: "Earlier note." }),
                comment({ id: 2, authorId: other, text: "Please fix this.", publishedAt: "2026-07-15T21:00:00Z" }),
              ],
            }),
          ],
        }),
      ],
      me,
    )
    expect(cards[0]?.comment.authorId).toBe(other)
    expect(cards[0]?.conversation.map((entry) => entry.text)).toEqual(["Earlier note.", "Please fix this."])
    const paste = agentMetadata(cards[0]!, "comments")
    expect(paste).toContain("Please fix this.")
    expect(paste).not.toContain("Earlier note.")
  })
})

describe("active comments on my PRs", () => {
  const userLast = thread({
    comments: [
      comment({ authorId: other, text: "Please fix this." }),
      comment({ id: 2, authorId: me, authorName: "Casey Nguyen", text: "Done.", publishedAt: "2026-07-15T21:00:00Z" }),
    ],
  })

  it("hides a user-last thread from the default list and shows it with the user's face on the wider list", () => {
    const source = [pr({ threads: [userLast] })]
    expect(unansweredComments(source, me)).toHaveLength(0)
    const cards = activeCommentsOnMyPrs(source, me)
    expect(cards).toHaveLength(1)
    expect(cards[0]?.comment.authorId).toBe(me)
    expect(cards[0]?.comment.text).toBe("Done.")
    expect(cards[0]?.conversation.map((entry) => entry.text)).toEqual(["Please fix this.", "Done."])
  })

  it("leaves out a thread whose only human comments are the current user's", () => {
    const cards = activeCommentsOnMyPrs(
      [pr({ threads: [thread({ comments: [comment({ authorId: me, text: "Only me." })] })] })],
      me,
    )
    expect(cards).toHaveLength(0)
  })

  it("leaves out another person's pull request and a resolved thread", () => {
    const source = [
      pr({ creatorId: other, threads: [userLast] }),
      pr({ id: 2, threads: [{ ...userLast, status: "fixed" }] }),
    ]
    expect(activeCommentsOnMyPrs(source, me)).toHaveLength(0)
  })

  it("sorts the wider list by the latest human comment", () => {
    const cards = activeCommentsOnMyPrs(
      [
        pr({
          threads: [
            thread({
              id: 1,
              comments: [
                comment({ authorId: other, text: "older" }),
                comment({ id: 2, authorId: me, text: "old reply", publishedAt: "2026-07-01T12:00:00Z" }),
              ],
            }),
            thread({
              id: 2,
              comments: [comment({ authorId: other, text: "newer", publishedAt: "2026-07-02T12:00:00Z" })],
            }),
          ],
        }),
      ],
      me,
    )
    expect(ids(cards)).toEqual([1, 2])
    expect(cards[0]?.comment.text).toBe("old reply")
  })
})

describe("reply and resolve on loaded cards", () => {
  function added(text: string): DisplayComment {
    return {
      authorId: me,
      authorName: "Casey Nguyen",
      initials: "CN",
      publishedAt: "4:30 PM CDT",
      text,
      snippet: text,
    }
  }

  it("appends a reply to the replies paste and keeps the latest other face", () => {
    const cards = commentReplies(
      [
        pr({
          creatorId: other,
          threads: [
            thread({
              comments: [
                comment({ authorId: me, authorName: "Casey Nguyen", text: "Please keep returnUrl." }),
                comment({ id: 2, authorId: other, text: "Agreed.", publishedAt: "2026-07-15T21:00:00Z" }),
              ],
            }),
          ],
        }),
      ],
      me,
    )
    const next = applyReply(cards, cards[0]!.key, added("Thanks."), me, "replies")
    expect(next[0]?.comment.authorId).toBe(other)
    const paste = agentMetadata(next[0]!, "replies")
    const agreed = paste.indexOf("Agreed.")
    const thanks = paste.indexOf("Thanks.")
    expect(agreed).toBeGreaterThan(-1)
    expect(thanks).toBeGreaterThan(agreed)
  })

  it("pastes only the new face comment on Comments on my PRs", () => {
    const cards = activeCommentsOnMyPrs(
      [pr({ threads: [thread({ comments: [comment({ authorId: other, text: "Please fix this." })] })] })],
      me,
    )
    const next = applyReply(cards, cards[0]!.key, added("Landed."), me, "active")
    expect(next).toHaveLength(1)
    expect(next[0]?.comment.text).toBe("Landed.")
    const paste = agentMetadata(next[0]!, "comments")
    expect(paste).toContain("Landed.")
    expect(paste).not.toContain("Please fix this.")
    expect(applyReply(cards, cards[0]!.key, added("Landed."), me, "unanswered")).toHaveLength(0)
  })

  it("drops a resolved thread from both Comments lists and from replies", () => {
    const own = activeCommentsOnMyPrs(
      [pr({ threads: [thread({ comments: [comment({ authorId: other, text: "Please fix this." })] })] })],
      me,
    )
    const replies = commentReplies(
      [
        pr({
          creatorId: other,
          threads: [
            thread({
              id: 9,
              comments: [
                comment({ authorId: me, text: "Please keep returnUrl." }),
                comment({ id: 2, authorId: other, text: "Agreed.", publishedAt: "2026-07-15T21:00:00Z" }),
              ],
            }),
          ],
        }),
      ],
      me,
    )
    const unanswered = unansweredComments(
      [pr({ threads: [thread({ comments: [comment({ authorId: other, text: "Please fix this." })] })] })],
      me,
    )
    expect(dropResolved(own, own[0]!.key)).toEqual([])
    expect(dropResolved(unanswered, unanswered[0]!.key)).toEqual([])
    expect(dropResolved(replies, replies[0]!.key)).toEqual([])
  })

  it("leaves neighboring cards in place when a reply updates the middle card", () => {
    const cards = activeCommentsOnMyPrs(
      [
        pr({
          id: 1,
          threads: [
            thread({
              id: 1,
              comments: [comment({ authorId: other, text: "early", publishedAt: "2026-07-01T12:00:00Z" })],
            }),
          ],
        }),
        pr({
          id: 2,
          threads: [
            thread({
              id: 2,
              comments: [comment({ authorId: other, text: "middle", publishedAt: "2026-07-02T12:00:00Z" })],
            }),
          ],
        }),
        pr({
          id: 3,
          threads: [
            thread({
              id: 3,
              comments: [comment({ authorId: other, text: "late", publishedAt: "2026-07-03T12:00:00Z" })],
            }),
          ],
        }),
      ],
      me,
    )
    expect(cards.map((card) => card.comment.text)).toEqual(["early", "middle", "late"])
    const next = applyReply(cards, cards[1]!.key, added("Landed."), me, "active")
    expect(next.map((card) => card.key)).toEqual(cards.map((card) => card.key))
    expect(next.map((card) => card.comment.text)).toEqual(["early", "Landed.", "late"])
    expect(applyReply(cards, cards[1]!.key, added("Landed."), me, "unanswered").map((card) => card.comment.text)).toEqual([
      "early",
      "late",
    ])
  })

  it("leaves neighboring cards in place when the middle thread is resolved", () => {
    const cards = unansweredComments(
      [
        pr({
          threads: [
            thread({
              id: 1,
              comments: [comment({ authorId: other, text: "early", publishedAt: "2026-07-01T12:00:00Z" })],
            }),
            thread({
              id: 3,
              comments: [comment({ authorId: other, text: "late", publishedAt: "2026-07-03T12:00:00Z" })],
            }),
            thread({
              id: 2,
              comments: [comment({ authorId: other, text: "middle", publishedAt: "2026-07-02T12:00:00Z" })],
            }),
          ],
        }),
      ],
      me,
    )
    expect(cards.map((card) => card.comment.text)).toEqual(["early", "middle", "late"])
    expect(dropResolved(cards, cards[1]!.key).map((card) => card.comment.text)).toEqual(["early", "late"])
  })
})

describe("approved pull requests", () => {
  const requiredApproved = [reviewer({ id: "rev-1", vote: 10, isRequired: true })]

  it("shows an active pull request when required reviewers approved", () => {
    expect(approvedPullRequests([pr({ reviewers: requiredApproved })], me)).toHaveLength(1)
  })

  it("copies the pull request description onto the card", () => {
    const cards = approvedPullRequests(
      [pr({ description: "## Summary\n\nShips the fix", reviewers: requiredApproved })],
      me,
    )
    expect(cards[0]?.description).toBe("## Summary\n\nShips the fix")
  })

  it("includes a draft with the same votes", () => {
    expect(approvedPullRequests([pr({ isDraft: true, reviewers: requiredApproved })], me)).toHaveLength(1)
  })

  it("shows a pull request with no required reviewers and one approval", () => {
    expect(approvedPullRequests([pr({ reviewers: [reviewer({ id: "rev-1", vote: 10 })] })], me)).toHaveLength(1)
  })

  it("does not treat an optional suggestion as blocking", () => {
    const reviewers = [
      reviewer({ id: "rev-1", vote: 10, isRequired: true }),
      reviewer({ id: "rev-2", vote: 5, isRequired: false }),
    ]
    expect(approvedPullRequests([pr({ reviewers })], me)).toHaveLength(1)
  })

  it("does not remove a pull request because a build failed", () => {
    expect(approvedPullRequests([pr({ reviewers: requiredApproved })], me)).toHaveLength(1)
  })

  it("omits waiting for author", () => {
    const reviewers = [reviewer({ id: "rev-1", vote: 10, isRequired: true }), reviewer({ id: "rev-2", vote: -5 })]
    expect(approvedPullRequests([pr({ reviewers })], me)).toHaveLength(0)
  })

  it("omits rejected", () => {
    const reviewers = [reviewer({ id: "rev-1", vote: 10, isRequired: true }), reviewer({ id: "rev-2", vote: -10 })]
    expect(approvedPullRequests([pr({ reviewers })], me)).toHaveLength(0)
  })

  it("omits a required reviewer who only suggested", () => {
    const reviewers = [
      reviewer({ id: "rev-1", vote: 10, isRequired: true }),
      reviewer({ id: "rev-2", vote: 5, isRequired: true }),
    ]
    expect(approvedPullRequests([pr({ reviewers })], me)).toHaveLength(0)
  })

  it("omits a required reviewer who has not voted", () => {
    const reviewers = [
      reviewer({ id: "rev-1", vote: 10, isRequired: true }),
      reviewer({ id: "rev-2", vote: 0, isRequired: true }),
    ]
    expect(approvedPullRequests([pr({ reviewers })], me)).toHaveLength(0)
  })

  it("omits someone else's pull request", () => {
    expect(approvedPullRequests([pr({ creatorId: other, reviewers: requiredApproved })], me)).toHaveLength(0)
  })

  it("includes a teammate while Only mine is off", () => {
    const teammate = "user-teammate"
    const cards = approvedPullRequests(
      [pr({ creatorId: teammate, reviewers: requiredApproved })],
      me,
      [teammate],
    )
    expect(cards).toHaveLength(1)
    expect(cards[0]?.createdByCurrentUser).toBe(false)
  })

  it("omits a teammate while Only mine is on", () => {
    const teammate = "user-teammate"
    const cards = approvedPullRequests(
      [pr({ creatorId: teammate, reviewers: requiredApproved })],
      me,
      [teammate],
    )
    expect(filterOnlyMine(cards)).toHaveLength(0)
  })

  it("omits an outside creator even while Only mine is off", () => {
    const teammate = "user-teammate"
    expect(
      approvedPullRequests([pr({ creatorId: other, reviewers: requiredApproved })], me, [teammate]),
    ).toHaveLength(0)
  })

  it("omits completed pull requests", () => {
    expect(approvedPullRequests([pr({ status: "completed", reviewers: requiredApproved })], me)).toHaveLength(0)
  })

  it("omits a declined required reviewer", () => {
    const reviewers = [reviewer({ id: "rev-1", vote: 10, isRequired: true, hasDeclined: true })]
    expect(approvedPullRequests([pr({ reviewers })], me)).toHaveLength(0)
  })

  it("does not count votedFor as extra reviewers", () => {
    expect(approvedPullRequests([pr({ reviewers: requiredApproved })], me)).toHaveLength(1)
  })

  it("orders newest pull request first", () => {
    const cards = approvedPullRequests(
      [
        pr({ id: 1, createdAt: "2026-07-01T12:00:00Z", reviewers: requiredApproved }),
        pr({ id: 2, createdAt: "2026-07-02T12:00:00Z", reviewers: requiredApproved }),
      ],
      me,
    )
    expect(cards.map((card) => card.pullRequestId)).toEqual([1, 2])
    expect(cards.map((card) => card.createdAt)).toEqual(["2026-07-01T12:00:00Z", "2026-07-02T12:00:00Z"])
  })

  it("does not put a creator on a Ready to merge card", () => {
    const cards = approvedPullRequests(
      [pr({ creatorName: "Casey Nguyen", creatorImageUrl: "https://example.test/casey.png", reviewers: requiredApproved })],
      me,
    )
    expect(cards[0]?.author).toBeUndefined()
    expect(cards[0]?.creatorName).toBe("Casey Nguyen")
  })

  it("does not put a creator on a teammate Ready to merge card", () => {
    const teammate = "user-teammate"
    const cards = approvedPullRequests(
      [
        pr({
          creatorId: teammate,
          creatorName: "Pat Lee",
          creatorImageUrl: "https://example.test/pat.png",
          reviewers: requiredApproved,
        }),
      ],
      me,
      [teammate],
    )
    expect(cards[0]?.author).toBeUndefined()
    expect(cards[0]?.creatorName).toBe("Pat Lee")
  })

  it("sets hasMergeConflicts from the pull request", () => {
    const conflicted = approvedPullRequests(
      [pr({ hasMergeConflicts: true, reviewers: requiredApproved })],
      me,
    )
    const clear = approvedPullRequests([pr({ reviewers: requiredApproved })], me)
    expect(conflicted[0]?.hasMergeConflicts).toBe(true)
    expect(conflicted[0]?.author).toBeUndefined()
    expect(clear[0]?.hasMergeConflicts).toBe(false)
  })
})

describe("pending reviews", () => {
  it("does not put a vote-0 review on its own tab list", () => {
    const tabs = buildBoard([pr({ creatorId: other, reviewers: [reviewer({ id: me, vote: 0 })] })], me)
    expect("pending" in tabs).toBe(false)
    expect(tabs.team).toHaveLength(0)
    expect(tabs.approved).toHaveLength(0)
  })
})

describe("team pull requests", () => {
  const teammate = "user-teammate"
  const outsider = "user-outside"

  it("shows a teammate's active pull request", () => {
    const cards = teamPullRequests(
      [
        pr({
          id: 1910,
          creatorId: teammate,
          creatorName: "Pat Lee",
          creatorImageUrl: "https://example.test/pat.png",
        }),
      ],
      me,
      [teammate],
    )
    expect(cards).toHaveLength(1)
    expect(cards[0]?.pullRequestId).toBe(1910)
    expect(cards[0]?.author).toEqual({
      name: "Pat Lee",
      initials: "PL",
      imageUrl: "https://example.test/pat.png",
    })
    expect(cards[0]?.hasMergeConflicts).toBe(false)
  })

  it("includes a draft", () => {
    expect(
      teamPullRequests([pr({ creatorId: teammate, isDraft: true })], me, [teammate]),
    ).toHaveLength(1)
  })

  it("shows the current user's pull request when the roster is empty", () => {
    const cards = teamPullRequests(
      [pr({ creatorName: "Casey Nguyen", creatorImageUrl: "https://example.test/casey.png" })],
      me,
      [],
    )
    expect(cards).toHaveLength(1)
    expect(cards[0]?.author).toEqual({
      name: "Casey Nguyen",
      initials: "CN",
      imageUrl: "https://example.test/casey.png",
    })
    expect(cards[0]?.createdByCurrentUser).toBe(true)
  })

  it("records that a teammate created the pull request", () => {
    const cards = teamPullRequests([pr({ creatorId: teammate, creatorName: "Pat Lee" })], me, [teammate])
    expect(cards[0]?.createdByCurrentUser).toBe(false)
  })

  it("sets hasMergeConflicts on the open pull request card", () => {
    const cards = teamPullRequests(
      [pr({ creatorId: teammate, hasMergeConflicts: true })],
      me,
      [teammate],
    )
    expect(cards[0]?.hasMergeConflicts).toBe(true)
    expect(cards[0]?.author).toBeTruthy()
  })

  it("sets hasWaitingForAuthor when one mapped reviewer voted -5", () => {
    const cards = teamPullRequests(
      [pr({ creatorId: teammate, reviewers: [reviewer({ id: "rev-1", vote: -5 })] })],
      me,
      [teammate],
    )
    expect(cards[0]?.hasWaitingForAuthor).toBe(true)
    expect(cards[0]).not.toHaveProperty("reviewers")
  })

  it("sets hasWaitingForAuthor once when two mapped reviewers voted -5", () => {
    const cards = teamPullRequests(
      [
        pr({
          creatorId: teammate,
          reviewers: [reviewer({ id: "rev-1", vote: -5 }), reviewer({ id: "rev-2", vote: -5 })],
        }),
      ],
      me,
      [teammate],
    )
    expect(cards).toHaveLength(1)
    expect(cards[0]?.hasWaitingForAuthor).toBe(true)
    expect(cards[0]).not.toHaveProperty("reviewers")
  })

  it.each([0, 5, 10, -10])("does not set hasWaitingForAuthor for mapped vote %s", (vote) => {
    const cards = teamPullRequests(
      [
        pr({
          creatorId: teammate,
          reviewers: [
            reviewer({ id: "rev-1", vote, isRequired: vote === 10 }),
            reviewer({ id: "rev-2", vote: 0, isRequired: true }),
          ],
        }),
      ],
      me,
      [teammate],
    )
    expect(cards).toHaveLength(1)
    expect(cards[0]?.hasWaitingForAuthor).toBe(false)
  })

  it("does not set hasWaitingForAuthor when there are no reviewers", () => {
    const cards = teamPullRequests([pr({ creatorId: teammate, reviewers: [] })], me, [teammate])
    expect(cards[0]?.hasWaitingForAuthor).toBe(false)
  })

  it("sets hasWaitingForAuthor when a mapped -5 sits next to other votes", () => {
    const cards = teamPullRequests(
      [
        pr({
          creatorId: teammate,
          reviewers: [reviewer({ id: "rev-1", vote: 10, isRequired: true }), reviewer({ id: "rev-2", vote: -5 })],
        }),
      ],
      me,
      [teammate],
    )
    expect(cards).toHaveLength(1)
    expect(cards[0]?.hasWaitingForAuthor).toBe(true)
  })

  it("does not set hasWaitingForAuthor from nested votedFor -5", () => {
    const cards = teamPullRequests(
      [
        pr({
          creatorId: teammate,
          reviewers: [
            {
              ...reviewer({ id: "group-1", vote: 0 }),
              votedFor: [{ id: "nested", vote: -5 }],
            } as Reviewer,
          ],
        }),
      ],
      me,
      [teammate],
    )
    expect(cards[0]?.hasWaitingForAuthor).toBe(false)
  })

  it("sets hasWaitingForAuthor from a group reviewer's own -5 even when nested members voted 10", () => {
    const cards = teamPullRequests(
      [
        pr({
          creatorId: teammate,
          reviewers: [
            {
              ...reviewer({ id: "group-1", vote: -5 }),
              votedFor: [{ id: "nested", vote: 10 }],
            } as Reviewer,
          ],
        }),
      ],
      me,
      [teammate],
    )
    expect(cards[0]?.hasWaitingForAuthor).toBe(true)
  })

  it("sets hasWaitingForAuthor when a declined mapped reviewer still voted -5", () => {
    const cards = teamPullRequests(
      [
        pr({
          creatorId: teammate,
          reviewers: [reviewer({ id: "rev-1", vote: -5, hasDeclined: true })],
        }),
      ],
      me,
      [teammate],
    )
    expect(cards[0]?.hasWaitingForAuthor).toBe(true)
  })

  it("does not set hasWaitingForAuthor when a declined reviewer voted 0", () => {
    const cards = teamPullRequests(
      [
        pr({
          creatorId: teammate,
          reviewers: [reviewer({ id: "rev-1", vote: 0, hasDeclined: true })],
        }),
      ],
      me,
      [teammate],
    )
    expect(cards).toHaveLength(1)
    expect(cards[0]?.hasWaitingForAuthor).toBe(false)
  })

  it("omits an outside creator who has a teammate reviewer", () => {
    expect(
      teamPullRequests(
        [pr({ creatorId: outsider, reviewers: [reviewer({ id: teammate, vote: 0 })] })],
        me,
        [teammate],
      ),
    ).toHaveLength(0)
  })

  it("omits an abandoned pull request", () => {
    expect(
      teamPullRequests([pr({ creatorId: teammate, status: "abandoned" })], me, [teammate]),
    ).toHaveLength(0)
  })

  it("omits a completed pull request", () => {
    expect(
      teamPullRequests([pr({ creatorId: teammate, status: "completed" })], me, [teammate]),
    ).toHaveLength(0)
  })

  it("orders equal authored dates by lower pull request id", () => {
    const cards = teamPullRequests(
      [pr({ id: 10, creatorId: me }), pr({ id: 30, creatorId: teammate }), pr({ id: 20, creatorId: me })],
      me,
      [teammate],
    )
    expect(cards.map((card) => card.pullRequestId)).toEqual([10, 20, 30])
  })

  const requiredApproved = [reviewer({ id: "rev-1", vote: 10, isRequired: true })]

  it("keeps an approved teammate on the approved list and off the team list", () => {
    const source = [pr({ creatorId: teammate, reviewers: requiredApproved })]
    expect(approvedPullRequests(source, me, [teammate])).toHaveLength(1)
    expect(teamPullRequests(source, me, [teammate])).toHaveLength(0)
  })

  it("keeps the current user's approved pull request on the approved list and off the team list", () => {
    const source = [pr({ reviewers: requiredApproved })]
    expect(approvedPullRequests(source, me, [teammate])).toHaveLength(1)
    expect(teamPullRequests(source, me, [teammate])).toHaveLength(0)
  })

  it("keeps an approved draft on the approved list and off the team list", () => {
    const source = [pr({ creatorId: teammate, isDraft: true, reviewers: requiredApproved })]
    expect(approvedPullRequests(source, me, [teammate])).toHaveLength(1)
    expect(teamPullRequests(source, me, [teammate])).toHaveLength(0)
  })

  it("keeps an unapproved teammate on the team list", () => {
    const source = [pr({ creatorId: teammate, reviewers: [reviewer({ id: "rev-1", vote: 0 })] })]
    expect(approvedPullRequests(source, me, [teammate])).toHaveLength(0)
    expect(teamPullRequests(source, me, [teammate])).toHaveLength(1)
  })

  it("does not move an approved teammate onto Review code when Only mine hides it on Ready to merge", () => {
    const source = [pr({ creatorId: teammate, reviewers: requiredApproved })]
    const approved = approvedPullRequests(source, me, [teammate])
    expect(filterOnlyMine(approved)).toHaveLength(0)
    expect(teamPullRequests(source, me, [teammate])).toHaveLength(0)
  })

  it("keeps the current user's approved draft on Ready to merge and off Review code", () => {
    const source = [pr({ isDraft: true, reviewers: requiredApproved })]
    expect(approvedPullRequests(source, me, [teammate])).toHaveLength(1)
    expect(teamPullRequests(source, me, [teammate])).toHaveLength(0)
  })

  it("skips team cards with the same isApproved predicate Ready to merge uses", () => {
    const approvedPr = pr({ id: 11, reviewers: requiredApproved })
    const openPr = pr({ id: 12, creatorId: teammate, reviewers: [] })
    expect(isApproved(approvedPr)).toBe(true)
    expect(isApproved(openPr)).toBe(false)
    const source = [approvedPr, openPr]
    expect(approvedPullRequests(source, me, [teammate]).map((card) => card.pullRequestId)).toEqual([11])
    expect(teamPullRequests(source, me, [teammate]).map((card) => card.pullRequestId)).toEqual([12])
  })

  it("keeps empty reviewers on Review code", () => {
    const source = [pr({ creatorId: teammate })]
    expect(isApproved(source[0]!)).toBe(false)
    expect(approvedPullRequests(source, me, [teammate])).toHaveLength(0)
    expect(teamPullRequests(source, me, [teammate])).toHaveLength(1)
  })

  it("keeps blocking and incomplete votes on Review code", () => {
    const waiting = pr({
      id: 1,
      creatorId: teammate,
      reviewers: [reviewer({ id: "rev-1", vote: 10, isRequired: true }), reviewer({ id: "rev-2", vote: -5 })],
    })
    const rejected = pr({
      id: 2,
      creatorId: teammate,
      reviewers: [reviewer({ id: "rev-1", vote: 10, isRequired: true }), reviewer({ id: "rev-2", vote: -10 })],
    })
    const suggested = pr({
      id: 3,
      creatorId: teammate,
      reviewers: [
        reviewer({ id: "rev-1", vote: 10, isRequired: true }),
        reviewer({ id: "rev-2", vote: 5, isRequired: true }),
      ],
    })
    const unvoted = pr({
      id: 4,
      creatorId: teammate,
      reviewers: [
        reviewer({ id: "rev-1", vote: 10, isRequired: true }),
        reviewer({ id: "rev-2", vote: 0, isRequired: true }),
      ],
    })
    const declined = pr({
      id: 5,
      creatorId: teammate,
      reviewers: [reviewer({ id: "rev-1", vote: 10, isRequired: true, hasDeclined: true })],
    })
    const noTen = pr({ id: 6, creatorId: teammate, reviewers: [reviewer({ id: "rev-1", vote: 5 })] })
    const source = [waiting, rejected, suggested, unvoted, declined, noTen]
    expect(approvedPullRequests(source, me, [teammate])).toHaveLength(0)
    expect(teamPullRequests(source, me, [teammate]).map((card) => card.pullRequestId)).toEqual([1, 2, 3, 4, 5, 6])
  })

  it("splits a mixed source so Ready to merge and Review code never share a pull request", () => {
    const source = [
      pr({ id: 1, reviewers: requiredApproved }),
      pr({ id: 2, creatorId: teammate, reviewers: requiredApproved }),
      pr({ id: 3, creatorId: teammate, reviewers: [reviewer({ id: "rev-1", vote: 0 })] }),
      pr({ id: 4, reviewers: [reviewer({ id: "rev-1", vote: 0 })] }),
      pr({
        id: 5,
        creatorId: outsider,
        reviewers: [reviewer({ id: me, vote: 10, isRequired: true })],
      }),
      pr({ id: 6, status: "completed", reviewers: requiredApproved }),
      pr({ id: 7, creatorId: teammate, status: "abandoned", reviewers: [reviewer({ id: "rev-1", vote: 0 })] }),
    ]
    const tabs = buildBoard(source, me, [teammate])
    expect(tabs.approved.map((card) => card.pullRequestId)).toEqual([1, 2])
    expect(tabs.team.map((card) => card.pullRequestId)).toEqual([3, 4])
    const approvedIds = new Set(tabs.approved.map((card) => card.pullRequestId))
    expect(tabs.team.some((card) => approvedIds.has(card.pullRequestId))).toBe(false)
    expect(taggedPullRequests(source, me, [teammate]).map((card) => card.pullRequestId)).toEqual([5])
  })

  it("keeps oldest-first on Review code after skipping approved cards", () => {
    const source = [
      pr({
        id: 3,
        creatorId: teammate,
        createdAt: "2026-07-03T12:00:00Z",
        reviewers: [reviewer({ id: "rev-1", vote: 0 })],
      }),
      pr({ id: 2, creatorId: teammate, createdAt: "2026-07-02T12:00:00Z", reviewers: requiredApproved }),
      pr({ id: 1, createdAt: "2026-07-01T12:00:00Z", reviewers: [reviewer({ id: "rev-1", vote: 0 })] }),
    ]
    expect(approvedPullRequests(source, me, [teammate]).map((card) => card.pullRequestId)).toEqual([2])
    expect(teamPullRequests(source, me, [teammate]).map((card) => card.pullRequestId)).toEqual([1, 3])
  })
})

describe("tagged open pull requests", () => {
  const teammate = "user-teammate"
  const outsider = "user-outside"

  it("keeps an outside creator who would pass isApproved on the tagged list and off the approved list", () => {
    const source = [
      pr({
        creatorId: outsider,
        reviewers: [reviewer({ id: me, vote: 10, isRequired: true })],
      }),
    ]
    expect(isApproved(source[0]!)).toBe(true)
    expect(approvedPullRequests(source, me, [teammate])).toHaveLength(0)
    expect(teamPullRequests(source, me, [teammate])).toHaveLength(0)
    expect(taggedPullRequests(source, me, [teammate])).toHaveLength(1)
  })

  it("sets hasWaitingForAuthor on a tagged card whose mapped reviewer voted -5", () => {
    const cards = taggedPullRequests(
      [
        pr({
          creatorId: outsider,
          reviewers: [reviewer({ id: me, vote: -5 })],
        }),
      ],
      me,
      [teammate],
    )
    expect(cards).toHaveLength(1)
    expect(cards[0]?.hasWaitingForAuthor).toBe(true)
    expect(cards[0]).not.toHaveProperty("reviewers")
  })

  it("does not set hasWaitingForAuthor on a tagged card from nested votedFor -5", () => {
    const cards = taggedPullRequests(
      [
        pr({
          creatorId: outsider,
          reviewers: [
            {
              ...reviewer({ id: me, vote: 0 }),
              votedFor: [{ id: "nested", vote: -5 }],
            } as Reviewer,
          ],
        }),
      ],
      me,
      [teammate],
    )
    expect(cards).toHaveLength(1)
    expect(cards[0]?.hasWaitingForAuthor).toBe(false)
  })

  it("does not skip tagged cards in openCards when votes would pass isApproved", () => {
    const source = [
      pr({ id: 8, creatorId: teammate, reviewers: [reviewer({ id: "rev-1", vote: 10, isRequired: true })] }),
      pr({
        id: 9,
        creatorId: outsider,
        createdAt: "2026-07-02T12:00:00Z",
        reviewers: [reviewer({ id: me, vote: 10, isRequired: true })],
      }),
    ]
    expect(approvedPullRequests(source, me, [teammate]).map((card) => card.pullRequestId)).toEqual([8])
    expect(teamPullRequests(source, me, [teammate])).toHaveLength(0)
    expect(taggedPullRequests(source, me, [teammate]).map((card) => card.pullRequestId)).toEqual([9])
    expect(openPullRequests(source, me, [teammate], { includeTagged: true }).map((card) => card.pullRequestId)).toEqual([
      9,
    ])
  })

  it("keeps a tagged vote-passing outsider off Review code while Only mine is on", () => {
    const source = [
      pr({ id: 1, reviewers: [] }),
      pr({
        id: 9,
        creatorId: outsider,
        reviewers: [reviewer({ id: me, vote: 10, isRequired: true })],
      }),
    ]
    expect(approvedPullRequests(source, me, [teammate])).toHaveLength(0)
    expect(
      openPullRequests(source, me, [teammate], { includeTagged: true, onlyMine: true }).map((card) => card.pullRequestId),
    ).toEqual([1])
  })

  it("includes an outside author's pull request when the user is a direct reviewer", () => {
    const cards = openPullRequests(
      [pr({ creatorId: outsider, creatorName: "Riley Chen", reviewers: [reviewer({ id: me, vote: 10 })] })],
      me,
      [teammate],
      { includeTagged: true },
    )
    expect(cards).toHaveLength(1)
    expect(cards[0]?.creatorId).toBe(outsider)
  })

  it("shows a team pull request that is also tagged only once", () => {
    const cards = openPullRequests(
      [pr({ id: 44, creatorId: me, reviewers: [reviewer({ id: me, vote: 0 })] })],
      me,
      [],
      { includeTagged: true },
    )
    expect(cards).toHaveLength(1)
    expect(cards[0]?.pullRequestId).toBe(44)
  })

  it("does not count a group reviewer as a tag", () => {
    expect(
      openPullRequests(
        [pr({ creatorId: outsider, reviewers: [reviewer({ id: "group-1", vote: 0 })] })],
        me,
        [teammate],
        { includeTagged: true },
      ),
    ).toHaveLength(0)
  })

  it("omits a declined direct review from the tagged set", () => {
    expect(
      openPullRequests(
        [pr({ creatorId: outsider, reviewers: [reviewer({ id: me, vote: 0, hasDeclined: true })] })],
        me,
        [],
        { includeTagged: true },
      ),
    ).toHaveLength(0)
  })

  it("omits tagged pull requests while Only mine is on", () => {
    const cards = openPullRequests(
      [
        pr({ id: 1, creatorId: me }),
        pr({ id: 2, creatorId: outsider, reviewers: [reviewer({ id: me, vote: 0 })] }),
      ],
      me,
      [],
      { includeTagged: true, onlyMine: true },
    )
    expect(cards.map((card) => card.pullRequestId)).toEqual([1])
  })

  it("places an older tagged pull request above a younger team pull request", () => {
    const cards = openPullRequests(
      [
        pr({ id: 30, creatorId: teammate, createdAt: "2026-07-03T12:00:00Z" }),
        pr({
          id: 10,
          creatorId: outsider,
          createdAt: "2026-07-01T12:00:00Z",
          reviewers: [reviewer({ id: me, vote: 0 })],
        }),
      ],
      me,
      [teammate],
      { includeTagged: true },
    )
    expect(cards.map((card) => card.pullRequestId)).toEqual([10, 30])
  })
})

describe("age order", () => {
  const teammate = "user-teammate"
  const outsider = "user-outside"
  const requiredApproved = [reviewer({ id: "rev-1", vote: 10, isRequired: true })]
  const july = "2026-07-15T20:30:00Z"
  const december = "2026-12-01T18:00:00Z"

  it("orders unanswered cards by the displayed comment when the input is youngest first", () => {
    const cards = unansweredComments(
      [
        pr({
          id: 10,
          createdAt: "2026-01-01T00:00:00Z",
          threads: [
            thread({
              id: 2,
              comments: [comment({ authorId: other, text: "younger", publishedAt: "2026-07-08T12:00:00Z" })],
            }),
          ],
        }),
        pr({
          id: 50,
          createdAt: "2026-08-01T00:00:00Z",
          threads: [
            thread({
              id: 90,
              comments: [
                comment({ authorId: other, text: "earlier in the thread", publishedAt: "2026-07-01T12:00:00Z" }),
                comment({ id: 2, authorId: other, text: "older displayed", publishedAt: "2026-07-03T12:00:00Z" }),
              ],
            }),
          ],
        }),
      ],
      me,
    )
    expect(cards.map((card) => card.comment.text)).toEqual(["older displayed", "younger"])
    expect(cards.map((card) => card.pullRequestId)).toEqual([50, 10])
  })

  it("breaks equal unanswered publish times by lower pull request id, then lower thread id", () => {
    const sameTime = "2026-07-04T12:00:00Z"
    const byPullRequest = unansweredComments(
      [
        pr({
          id: 30,
          threads: [thread({ id: 1, comments: [comment({ authorId: other, text: "higher pr", publishedAt: sameTime })] })],
        }),
        pr({
          id: 10,
          threads: [thread({ id: 99, comments: [comment({ authorId: other, text: "lower pr", publishedAt: sameTime })] })],
        }),
      ],
      me,
    )
    expect(byPullRequest.map((card) => card.pullRequestId)).toEqual([10, 30])
    const byThread = unansweredComments(
      [
        pr({
          threads: [
            thread({ id: 40, comments: [comment({ authorId: other, text: "higher thread", publishedAt: sameTime })] }),
            thread({ id: 4, comments: [comment({ authorId: other, text: "lower thread", publishedAt: sameTime })] }),
          ],
        }),
      ],
      me,
    )
    expect(byThread.map((card) => card.threadId)).toEqual([4, 40])
  })

  it("orders unanswered cards by the raw publish instant, not the Central Time label", () => {
    withFrozenClock("2026-12-09T18:00:00Z", () => {
      const cards = unansweredComments(
        [
          pr({
            id: 1,
            threads: [thread({ id: 1, comments: [comment({ authorId: other, text: "december", publishedAt: december })] })],
          }),
          pr({
            id: 2,
            threads: [thread({ id: 2, comments: [comment({ authorId: other, text: "july", publishedAt: july })] })],
          }),
        ],
        me,
      )
      expect(cards.map((card) => card.comment.text)).toEqual(["july", "december"])
      const labels = cards.map((card) => card.comment.publishedAt)
      expect(labels.map((label) => label.slice(0, 3))).toEqual(["Jul", "Dec"])
      expect([...labels].sort((left, right) => left.localeCompare(right))).toEqual([...labels].reverse())
    })
  })

  it("orders the wider comment list by the displayed comment when that is the current user's reply", () => {
    const cards = activeCommentsOnMyPrs(
      [
        pr({
          id: 10,
          threads: [
            thread({
              id: 2,
              comments: [comment({ authorId: other, text: "younger other", publishedAt: "2026-07-08T12:00:00Z" })],
            }),
          ],
        }),
        pr({
          id: 50,
          threads: [
            thread({
              id: 9,
              comments: [
                comment({ authorId: other, text: "old other", publishedAt: "2026-06-01T12:00:00Z" }),
                comment({ id: 2, authorId: me, text: "older reply", publishedAt: "2026-07-02T12:00:00Z" }),
              ],
            }),
          ],
        }),
      ],
      me,
    )
    expect(cards.map((card) => card.comment.text)).toEqual(["older reply", "younger other"])
    expect(cards.map((card) => card.pullRequestId)).toEqual([50, 10])
  })

  it("breaks equal wider-list publish times by lower pull request id, then lower thread id", () => {
    const sameTime = "2026-07-04T12:00:00Z"
    const cards = activeCommentsOnMyPrs(
      [
        pr({
          id: 30,
          threads: [
            thread({
              id: 1,
              comments: [
                comment({ authorId: other, text: "other", publishedAt: "2026-07-01T12:00:00Z" }),
                comment({ id: 2, authorId: me, text: "higher pr", publishedAt: sameTime }),
              ],
            }),
          ],
        }),
        pr({
          id: 10,
          threads: [
            thread({
              id: 8,
              comments: [comment({ authorId: other, text: "lower pr later thread", publishedAt: sameTime })],
            }),
            thread({
              id: 3,
              comments: [comment({ authorId: other, text: "lower pr earlier thread", publishedAt: sameTime })],
            }),
          ],
        }),
      ],
      me,
    )
    expect(cards.map((card) => card.comment.text)).toEqual([
      "lower pr earlier thread",
      "lower pr later thread",
      "higher pr",
    ])
  })

  it("orders replies by the displayed reply when the current user wrote again later", () => {
    const cards = commentReplies(
      [
        pr({
          id: 10,
          creatorId: other,
          threads: [
            thread({
              id: 2,
              comments: [
                comment({ authorId: me, text: "ask", publishedAt: "2026-07-01T12:00:00Z" }),
                comment({ id: 2, authorId: other, text: "younger reply", publishedAt: "2026-07-08T12:00:00Z" }),
              ],
            }),
          ],
        }),
        pr({
          id: 50,
          creatorId: other,
          threads: [
            thread({
              id: 9,
              comments: [
                comment({ authorId: me, text: "ask", publishedAt: "2026-07-01T12:00:00Z" }),
                comment({ id: 2, authorId: other, text: "older reply", publishedAt: "2026-07-03T12:00:00Z" }),
                comment({ id: 3, authorId: me, text: "thanks later", publishedAt: "2026-07-09T12:00:00Z" }),
              ],
            }),
          ],
        }),
      ],
      me,
    )
    expect(cards.map((card) => card.comment.text)).toEqual(["older reply", "younger reply"])
    expect(cards.map((card) => card.pullRequestId)).toEqual([50, 10])
  })

  it("breaks equal reply publish times by lower pull request id, then lower thread id", () => {
    const sameTime = "2026-07-04T12:00:00Z"
    const cards = commentReplies(
      [
        pr({
          id: 30,
          creatorId: other,
          threads: [
            thread({
              id: 1,
              comments: [
                comment({ authorId: me, text: "ask", publishedAt: "2026-07-01T12:00:00Z" }),
                comment({ id: 2, authorId: other, text: "higher pr", publishedAt: sameTime }),
              ],
            }),
          ],
        }),
        pr({
          id: 10,
          creatorId: other,
          threads: [
            thread({
              id: 8,
              comments: [
                comment({ authorId: me, text: "ask", publishedAt: "2026-07-01T12:00:00Z" }),
                comment({ id: 2, authorId: other, text: "lower pr later thread", publishedAt: sameTime }),
              ],
            }),
            thread({
              id: 3,
              comments: [
                comment({ authorId: me, text: "ask", publishedAt: "2026-07-01T12:00:00Z" }),
                comment({ id: 2, authorId: other, text: "lower pr earlier thread", publishedAt: sameTime }),
              ],
            }),
          ],
        }),
      ],
      me,
    )
    expect(cards.map((card) => card.comment.text)).toEqual([
      "lower pr earlier thread",
      "lower pr later thread",
      "higher pr",
    ])
  })

  it("orders approved pull requests by authored date when the older card has the higher id", () => {
    const cards = approvedPullRequests(
      [
        pr({
          id: 10,
          createdAt: "2026-08-01T12:00:00Z",
          reviewers: requiredApproved,
          threads: [thread({ comments: [comment({ authorId: other, text: "old comment", publishedAt: "2026-01-01T12:00:00Z" })] })],
        }),
        pr({
          id: 50,
          createdAt: "2026-06-01T12:00:00Z",
          reviewers: requiredApproved,
          threads: [thread({ comments: [comment({ authorId: other, text: "new comment", publishedAt: "2026-09-01T12:00:00Z" })] })],
        }),
      ],
      me,
    )
    expect(cards.map((card) => card.pullRequestId)).toEqual([50, 10])
    expect(cards.map((card) => card.createdAt)).toEqual(["2026-06-01T12:00:00Z", "2026-08-01T12:00:00Z"])
  })

  it("breaks equal approved authored dates by lower pull request id", () => {
    const cards = approvedPullRequests(
      [
        pr({ id: 30, createdAt: "2026-07-01T12:00:00Z", reviewers: requiredApproved }),
        pr({ id: 10, createdAt: "2026-07-01T12:00:00Z", reviewers: requiredApproved }),
      ],
      me,
    )
    expect(cards.map((card) => card.pullRequestId)).toEqual([10, 30])
  })

  it("keeps relative approved order when Only mine drops a teammate", () => {
    const cards = approvedPullRequests(
      [
        pr({ id: 40, creatorId: me, createdAt: "2026-07-09T12:00:00Z", reviewers: requiredApproved }),
        pr({ id: 20, creatorId: teammate, createdAt: "2026-07-02T12:00:00Z", reviewers: requiredApproved }),
        pr({ id: 10, creatorId: me, createdAt: "2026-07-01T12:00:00Z", reviewers: requiredApproved }),
      ],
      me,
      [teammate],
    )
    expect(cards.map((card) => card.pullRequestId)).toEqual([10, 20, 40])
    expect(filterOnlyMine(cards).map((card) => card.pullRequestId)).toEqual([10, 40])
    expect(filterOnlyMine([...cards].reverse()).map((card) => card.pullRequestId)).toEqual([40, 10])
  })

  it("orders team pull requests by authored date when the older card has the higher id", () => {
    const cards = teamPullRequests(
      [
        pr({
          id: 10,
          creatorId: me,
          createdAt: "2026-08-01T12:00:00Z",
          threads: [thread({ comments: [comment({ authorId: other, text: "old comment", publishedAt: "2026-01-01T12:00:00Z" })] })],
        }),
        pr({
          id: 50,
          creatorId: teammate,
          createdAt: "2026-06-01T12:00:00Z",
          threads: [thread({ comments: [comment({ authorId: other, text: "new comment", publishedAt: "2026-09-01T12:00:00Z" })] })],
        }),
      ],
      me,
      [teammate],
    )
    expect(cards.map((card) => card.pullRequestId)).toEqual([50, 10])
    expect(buildBoard(
      [
        pr({ id: 10, creatorId: me, createdAt: "2026-08-01T12:00:00Z" }),
        pr({ id: 50, creatorId: teammate, createdAt: "2026-06-01T12:00:00Z" }),
      ],
      me,
      [teammate],
    ).team.map((card) => card.pullRequestId)).toEqual([50, 10])
  })

  it("keeps given order when authored dates are empty", () => {
    const cards = teamPullRequests(
      [
        pr({ id: 30, creatorId: teammate, createdAt: "" }),
        pr({ id: 10, creatorId: me, createdAt: "" }),
      ],
      me,
      [teammate],
    )
    expect(cards.map((card) => card.pullRequestId)).toEqual([30, 10])
  })

  it("orders tagged pull requests by authored date", () => {
    const cards = taggedPullRequests(
      [
        pr({
          id: 10,
          creatorId: outsider,
          createdAt: "2026-08-01T12:00:00Z",
          reviewers: [reviewer({ id: me, vote: 0 })],
        }),
        pr({
          id: 50,
          creatorId: outsider,
          createdAt: "2026-06-01T12:00:00Z",
          reviewers: [reviewer({ id: me, vote: 0 })],
        }),
      ],
      me,
      [teammate],
    )
    expect(cards.map((card) => card.pullRequestId)).toEqual([50, 10])
  })

  it("interleaves team and tagged cards into one authored-date list", () => {
    const source = [
      pr({ id: 10, creatorId: me, createdAt: "2026-07-01T12:00:00Z" }),
      pr({ id: 40, creatorId: teammate, createdAt: "2026-07-09T12:00:00Z" }),
      pr({
        id: 25,
        creatorId: outsider,
        createdAt: "2026-07-05T12:00:00Z",
        reviewers: [reviewer({ id: me, vote: 0 })],
      }),
    ]
    const merged = openPullRequests(source, me, [teammate], { includeTagged: true })
    expect(merged.map((card) => card.pullRequestId)).toEqual([10, 25, 40])
    const team = teamPullRequests(source, me, [teammate])
    const tagged = taggedPullRequests(source, me, [teammate])
    expect(orderPullRequestsByAge([...team, ...tagged]).map((card) => card.pullRequestId)).toEqual([10, 25, 40])
  })

  it("puts a younger tagged card below an older team card", () => {
    const cards = openPullRequests(
      [
        pr({
          id: 5,
          creatorId: outsider,
          createdAt: "2026-07-04T12:00:00Z",
          reviewers: [reviewer({ id: me, vote: 0 })],
        }),
        pr({ id: 40, creatorId: teammate, createdAt: "2026-07-01T12:00:00Z" }),
      ],
      me,
      [teammate],
      { includeTagged: true },
    )
    expect(cards.map((card) => card.pullRequestId)).toEqual([40, 5])
  })

  it("breaks equal authored dates across team and tagged cards by lower pull request id", () => {
    const cards = openPullRequests(
      [
        pr({ id: 30, creatorId: teammate, createdAt: "2026-07-01T12:00:00Z" }),
        pr({
          id: 10,
          creatorId: outsider,
          createdAt: "2026-07-01T12:00:00Z",
          reviewers: [reviewer({ id: me, vote: 0 })],
        }),
      ],
      me,
      [teammate],
      { includeTagged: true },
    )
    expect(cards.map((card) => card.pullRequestId)).toEqual([10, 30])
  })

  it("keeps the current user's open pull requests oldest-first when Only mine drops an older tag", () => {
    const cards = openPullRequests(
      [
        pr({ id: 40, creatorId: me, createdAt: "2026-07-08T12:00:00Z" }),
        pr({
          id: 5,
          creatorId: outsider,
          createdAt: "2026-07-01T12:00:00Z",
          reviewers: [reviewer({ id: me, vote: 0 })],
        }),
        pr({ id: 12, creatorId: me, createdAt: "2026-07-02T12:00:00Z" }),
        pr({ id: 20, creatorId: teammate, createdAt: "2026-07-03T12:00:00Z" }),
      ],
      me,
      [teammate],
      { includeTagged: true, onlyMine: true },
    )
    expect(cards.map((card) => card.pullRequestId)).toEqual([12, 40])
  })
})

function withFrozenClock(iso: string, run: () => void): void {
  vi.useFakeTimers({ toFake: ["Date"] })
  vi.setSystemTime(new Date(iso))
  try {
    run()
  } finally {
    vi.useRealTimers()
  }
}

describe("paste fields", () => {
  const requiredApproved = [reviewer({ id: "rev-1", vote: 10, isRequired: true })]

  it("keeps the repository name on a comment card when it matches the project", () => {
    const cards = unansweredComments(
      [pr({ project: "MyBoard", repository: "myboard", threads: [thread()] })],
      me,
    )
    expect(cards[0]?.repository).toBeUndefined()
    expect(cards[0]?.repositoryName).toBe("myboard")
    expect(cards[0]?.description).toBe("")
    expect(cards[0]?.threadStatus).toBe("active")
    expect(cards[0]?.creatorName).toBe("")
    expect(cards[0]).not.toHaveProperty("hasMergeConflicts")
  })

  it("keeps the repository name on a pull request card when it matches the project", () => {
    const cards = approvedPullRequests(
      [pr({ project: "MyBoard", repository: "myboard", reviewers: requiredApproved })],
      me,
    )
    expect(cards[0]?.repository).toBeUndefined()
    expect(cards[0]?.repositoryName).toBe("myboard")
  })
})

describe("agent metadata", () => {
  it("copies a Review code card from someone else", () => {
    const cards = teamPullRequests(
      [
        pr({
          id: 1910,
          title: "Fix login",
          description: "Ships the fix",
          creatorId: other,
          creatorName: "Casey",
          project: "Platform",
          repository: "api",
          reviewers: [reviewer({ id: me, vote: 0 })],
          workItems: [{ id: 10, title: "Login fails", type: "Bug" }],
        }),
      ],
      me,
      [other],
    )
    const paste = agentMetadata(cards[0]!, "team")
    expect(paste).toContain("Mode: review-others")
    expect(paste).toContain("Org: example")
    expect(paste).toContain("Project: Platform")
    expect(paste).toContain("Repository: api")
    expect(paste).toContain("Pull request: 1910")
    expect(paste).toContain("Title: Fix login")
    expect(paste).toContain("Draft: no")
    expect(paste).toContain("URL: https://dev.azure.com/example/Platform/_git/api/pullrequest/1910")
    expect(paste).toContain("Author: Casey")
    expect(paste).toContain("Bug 10")
    expect(paste).toContain("Login fails")
    expect(paste).toContain("Ships the fix")
  })

  it("lists every linked work item in fetch order, including items the card hides", () => {
    const workItems = [
      item(3, "Bug"),
      item(4, "Task"),
      item(5, "Task"),
      item(1, "Feature"),
      item(2, "Feature"),
    ]
    const cards = teamPullRequests(
      [
        pr({
          creatorId: other,
          creatorName: "Casey",
          reviewers: [reviewer({ id: me, vote: 0 })],
          workItems,
        }),
      ],
      me,
      [other],
    )
    const paste = agentMetadata(cards[0]!, "team")
    const listed = workItems.flatMap((entry) => [`${entry.type} ${entry.id}`, entry.title]).join("\n")
    expect(paste).toContain(`Work items:\n${listed}`)
    expect(displayedWorkItems(workItems)).toEqual({
      items: [workItems[3], workItems[4]],
      hiddenCount: 3,
    })
  })

  it("uses none for a blank description and no work items", () => {
    const cards = teamPullRequests(
      [pr({ creatorId: other, creatorName: "Casey", reviewers: [reviewer({ id: me, vote: 0 })] })],
      me,
      [other],
    )
    const paste = agentMetadata(cards[0]!, "team")
    expect(paste).toContain("Work items: none")
    expect(paste).toContain("Description: none")
  })

  it("copies a Comments on my PRs card with the full comment text", () => {
    withFrozenClock("2026-07-17T17:00:00Z", () => {
      const long = `${"Keep this path through login.\n".repeat(4)}And the extra line.`
      const cards = unansweredComments(
        [
          pr({
            threads: [
              thread({
                id: 44,
                status: "active",
                fileRange: { path: "src/a.ts", startLine: 10, endLine: 12 },
                comments: [comment({ authorId: other, authorName: "Riley Chen", text: long })],
              }),
            ],
          }),
        ],
        me,
      )
      const paste = agentMetadata(cards[0]!, "comments")
      expect(paste).toContain("Mode: own-pr")
      expect(paste).toContain("Thread: 44")
      expect(paste).toContain("Thread status: Active")
      expect(paste).toContain("File: src/a.ts 10-12")
      expect(paste).toContain(long)
      expect(paste).toContain("Riley Chen")
      expect(paste).toContain("Jul 15, 2026, 3:30 PM CDT")
      expect(paste.includes("...")).toBe(false)
    })
  })

  it("copies Today when the comment falls on the Chicago day the paste is built", () => {
    withFrozenClock("2026-07-15T21:00:00Z", () => {
      const cards = unansweredComments([pr({ threads: [thread()] })], me)
      expect(agentMetadata(cards[0]!, "comments")).toContain("Today, 3:30 PM CDT")
    })
  })

  it("uses File: none when the thread has no file", () => {
    const cards = unansweredComments([pr({ threads: [thread()] })], me)
    expect(agentMetadata(cards[0]!, "comments")).toContain("File: none")
  })

  it("copies a reply conversation with the user's comment before the later reply", () => {
    withFrozenClock("2026-07-17T17:00:00Z", () => {
      const cards = commentReplies(
        [
          pr({
            creatorId: other,
            threads: [
              thread({
                comments: [
                  comment({
                    authorId: me,
                    authorName: "Casey Nguyen",
                    text: "Please keep returnUrl.",
                    publishedAt: "2026-07-15T20:30:00Z",
                  }),
                  comment({
                    id: 2,
                    authorId: other,
                    authorName: "Riley Chen",
                    text: "Agreed, I will land it.",
                    publishedAt: "2026-07-15T21:00:00Z",
                  }),
                ],
              }),
            ],
          }),
        ],
        me,
      )
      const paste = agentMetadata(cards[0]!, "replies")
      expect(paste).toContain("Mode: resolve-threads")
      const userAt = paste.indexOf("Please keep returnUrl.")
      const replyAt = paste.indexOf("Agreed, I will land it.")
      expect(userAt).toBeGreaterThan(-1)
      expect(replyAt).toBeGreaterThan(userAt)
      expect(paste).toContain("Casey Nguyen")
      expect(paste).toContain("Riley Chen")
      expect(paste).toContain("Jul 15, 2026, 3:30 PM CDT")
      expect(paste).toContain("Jul 15, 2026, 4:00 PM CDT")
    })
  })

  it("uses review-others for a teammate pull request", () => {
    const cards = teamPullRequests([pr({ creatorId: other, creatorName: "Riley Chen" })], me, [other])
    expect(agentMetadata(cards[0]!, "team")).toContain("Mode: review-others")
  })

  it("uses own-pr for a Review code card the current user created", () => {
    const cards = teamPullRequests([pr({ creatorId: me, creatorName: "Casey Nguyen" })], me, [])
    expect(agentMetadata(cards[0]!, "team")).toContain("Mode: own-pr")
  })

  it("copies an approved card with no visible author", () => {
    const cards = approvedPullRequests(
      [pr({ creatorName: "Casey", reviewers: [reviewer({ id: "rev-1", vote: 10, isRequired: true })] })],
      me,
    )
    const paste = agentMetadata(cards[0]!, "approved")
    expect(cards[0]?.author).toBeUndefined()
    expect(paste).toContain("Mode: none")
    expect(paste).toContain("Author: Casey")
    expect(paste).toContain("The user will say what to do with this approved pull request.")
  })

  it("uses Author: ? when the creator name is missing", () => {
    const cards = teamPullRequests([pr({ creatorId: other, reviewers: [reviewer({ id: me, vote: 0 })] })], me, [other])
    expect(agentMetadata(cards[0]!, "team")).toContain("Author: ?")
  })
})

describe("comment replies", () => {
  const replied = [
    comment({ authorId: me, text: "Please keep returnUrl." }),
    comment({ id: 2, authorId: other, text: "Agreed.", publishedAt: "2026-07-15T21:00:00Z" }),
  ]

  it("shows a later human reply on someone else's pull request", () => {
    const cards = commentReplies([pr({ creatorId: other, threads: [thread({ comments: replied })] })], me)
    expect(cards).toHaveLength(1)
    expect(cards[0]?.comment.authorName).toBe("Riley Chen")
  })

  it("includes a pending thread", () => {
    expect(
      commentReplies([pr({ creatorId: other, threads: [thread({ status: "pending", comments: replied })] })], me),
    ).toHaveLength(1)
  })

  it("still shows the thread when the user wrote again after the reply", () => {
    const comments = [
      ...replied,
      comment({ id: 3, authorId: me, text: "Thanks.", publishedAt: "2026-07-15T22:00:00Z" }),
    ]
    const cards = commentReplies([pr({ creatorId: other, threads: [thread({ comments })] })], me)
    expect(cards).toHaveLength(1)
    expect(cards[0]?.comment.text).toBe("Agreed.")
  })

  it("includes a draft created by someone else", () => {
    expect(
      commentReplies([pr({ creatorId: other, isDraft: true, threads: [thread({ comments: replied })] })], me),
    ).toHaveLength(1)
  })

  it("omits a comment with no later reply", () => {
    expect(
      commentReplies(
        [pr({ creatorId: other, threads: [thread({ comments: [comment({ authorId: me, text: "Please look." })] })] })],
        me,
      ),
    ).toHaveLength(0)
  })

  it("omits an earlier comment that is not a reply", () => {
    const comments = [
      comment({ authorId: other, text: "First." }),
      comment({ id: 2, authorId: me, text: "My note.", publishedAt: "2026-07-15T21:00:00Z" }),
    ]
    expect(commentReplies([pr({ creatorId: other, threads: [thread({ comments })] })], me)).toHaveLength(0)
  })

  it("omits resolved threads", () => {
    expect(
      commentReplies([pr({ creatorId: other, threads: [thread({ status: "fixed", comments: replied })] })], me),
    ).toHaveLength(0)
  })

  it("keeps a comment on the user's own pull request off the replies tab", () => {
    expect(commentReplies([pr({ creatorId: me, threads: [thread({ comments: replied })] })], me)).toHaveLength(0)
  })

  it("omits completed pull requests", () => {
    expect(
      commentReplies([pr({ creatorId: other, status: "completed", threads: [thread({ comments: replied })] })], me),
    ).toHaveLength(0)
  })

  it("orders newest reply first", () => {
    const cards = commentReplies(
      [
        pr({
          creatorId: other,
          threads: [
            thread({
              id: 1,
              comments: [
                comment({ authorId: me, text: "a" }),
                comment({ id: 2, authorId: other, text: "old", publishedAt: "2026-07-01T12:00:00Z" }),
              ],
            }),
            thread({
              id: 2,
              comments: [
                comment({ authorId: me, text: "b" }),
                comment({ id: 2, authorId: other, text: "new", publishedAt: "2026-07-02T12:00:00Z" }),
              ],
            }),
          ],
        }),
      ],
      me,
    )
    expect(ids(cards)).toEqual([1, 2])
  })
})

function item(id: number, type: string, title = `${type} ${id}`): WorkItem {
  return { id, title, type }
}

describe("displayed work items", () => {
  it("returns empty with no hidden count", () => {
    expect(displayedWorkItems([])).toEqual({ items: [], hiddenCount: 0 })
  })

  it("returns a single item", () => {
    const items = [item(1, "Task")]
    expect(displayedWorkItems(items)).toEqual({ items, hiddenCount: 0 })
  })

  it("ranks FEATURE before a padded bug type", () => {
    const bug = item(1, " bug ", "Crash")
    const feature = item(2, "FEATURE", "Search")
    expect(displayedWorkItems([bug, feature])).toEqual({
      items: [feature, bug],
      hiddenCount: 0,
    })
  })

  it("ranks a user story above a bug when two items are linked", () => {
    const bug = item(10, "Bug", "Login fails")
    const story = item(12, "User Story", "Save draft")
    expect(displayedWorkItems([bug, story])).toEqual({ items: [story, bug], hiddenCount: 0 })
  })

  it("shows all three after ranking two user stories then a bug", () => {
    const bug = item(3, "Bug")
    const first = item(1, "User Story")
    const second = item(2, "User Story")
    expect(displayedWorkItems([bug, first, second])).toEqual({
      items: [first, second, bug],
      hiddenCount: 0,
    })
  })

  it("keeps the first two ranked items and hides two of four", () => {
    const feature = item(1, "Feature")
    const story = item(2, "Story")
    const bug = item(3, "Bug")
    const task = item(4, "Task")
    expect(displayedWorkItems([task, bug, story, feature])).toEqual({
      items: [feature, story],
      hiddenCount: 2,
    })
  })

  it("shows two features among five and hides three", () => {
    const first = item(1, "Feature")
    const second = item(2, "Feature")
    const extra = [item(3, "Bug"), item(4, "Task"), item(5, "Task")]
    expect(displayedWorkItems([...extra, first, second])).toEqual({
      items: [first, second],
      hiddenCount: 3,
    })
  })

  it("shows a feature then a bug among seven and hides five", () => {
    const feature = item(1, "Feature")
    const bug = item(2, "Bug")
    const tasks = [3, 4, 5, 6, 7].map((id) => item(id, "Task"))
    expect(displayedWorkItems([...tasks, bug, feature])).toEqual({
      items: [feature, bug],
      hiddenCount: 5,
    })
  })

  it("treats User Story and Story as the same rank and keeps fetch order", () => {
    const story = item(1, "Story")
    const userStory = item(2, "User Story")
    expect(displayedWorkItems([story, userStory]).items).toEqual([story, userStory])
  })

  it("ranks Task above Epic when both fit", () => {
    const epic = item(1, "Epic")
    const task = item(2, "Task")
    expect(displayedWorkItems([epic, task]).items).toEqual([task, epic])
  })

  it("does not mutate the input array", () => {
    const items = [item(1, "Task"), item(2, "Feature")]
    displayedWorkItems(items)
    expect(items.map((entry) => entry.id)).toEqual([1, 2])
  })
})

describe("wounded pipelines", () => {
  const now = new Date("2026-07-17T17:00:00Z")

  function definition(overrides: Partial<BuildDefinitionRecord> & Pick<BuildDefinitionRecord, "id">): BuildDefinitionRecord {
    return {
      name: `Pipeline ${overrides.id}`,
      path: "\\",
      project: "Beta",
      latestBuild: {
        id: overrides.id + 100,
        buildNumber: "2024",
        result: "failed",
        finishTime: "2026-07-15T20:30:00Z",
        webUrl: "https://dev.azure.com/example/Beta/_build/results?buildId=88&view=results",
      },
      ...overrides,
    }
  }

  it("keeps only a latest result of failed", () => {
    const cards = woundedPipelines(
      [
        definition({ id: 1, name: "Red" }),
        definition({ id: 2, name: "Green", latestBuild: { id: 2, buildNumber: "1", result: "succeeded", finishTime: "2026-07-15T20:30:00Z" } }),
        definition({ id: 3, name: "Canceled", latestBuild: { id: 3, buildNumber: "1", result: "canceled", finishTime: "2026-07-15T20:30:00Z" } }),
        definition({ id: 4, name: "Partial", latestBuild: { id: 4, buildNumber: "1", result: "partiallySucceeded", finishTime: "2026-07-15T20:30:00Z" } }),
        definition({ id: 5, name: "Running", latestBuild: { id: 5, buildNumber: "1", finishTime: "2026-07-15T20:30:00Z" } }),
        definition({ id: 6, name: "New", latestBuild: undefined }),
        definition({ id: 7, name: "Paused", queueStatus: "paused" }),
      ],
      "example",
      now,
    )
    expect(cards.map((card) => card.name)).toEqual(["Red", "Paused"])
    expect(cards[0]).toMatchObject({
      project: "Beta",
      runNumber: "2024",
      finishTime: "Jul 15, 2026, 3:30 PM CDT",
      adoUrl: "https://dev.azure.com/example/Beta/_build/results?buildId=88&view=results",
    })
    expect(cards[0]?.folder).toBeUndefined()
  })

  it("sorts oldest finish first, then lower definition id", () => {
    const cards = woundedPipelines(
      [
        definition({ id: 9, latestBuild: { id: 9, buildNumber: "9", result: "failed", finishTime: "2026-07-15T21:00:00Z" } }),
        definition({ id: 3, latestBuild: { id: 3, buildNumber: "3", result: "failed", finishTime: "2026-07-15T21:00:00Z" } }),
        definition({ id: 2, latestBuild: { id: 2, buildNumber: "2", result: "failed", finishTime: "2026-07-15T18:00:00Z" } }),
      ],
      "example",
      now,
    )
    expect(cards.map((card) => card.definitionId)).toEqual([2, 3, 9])
  })

  it("shows a folder only when the path is more than the root", () => {
    const cards = woundedPipelines(
      [definition({ id: 1, path: "\\Tools\\CI" }), definition({ id: 2, path: "\\" })],
      "example",
      now,
    )
    expect(cards.map((card) => card.folder)).toEqual(["\\Tools\\CI", undefined])
  })

  it("uses a dev.azure.com web link and otherwise builds the results URL", () => {
    const linked = woundedPipelines(
      [
        definition({
          id: 1,
          latestBuild: {
            id: 88,
            buildNumber: "2024",
            result: "failed",
            finishTime: "2026-07-15T20:30:00Z",
            webUrl: "https://dev.azure.com/example/Beta/_build/results?buildId=88&view=results",
          },
        }),
      ],
      "example",
      now,
    )
    expect(linked[0]?.adoUrl).toBe("https://dev.azure.com/example/Beta/_build/results?buildId=88&view=results")
    const fallback = woundedPipelines(
      [
        definition({
          id: 4,
          project: "Beta",
          latestBuild: {
            id: 88,
            buildNumber: "2024",
            result: "failed",
            finishTime: "2026-07-15T20:30:00Z",
            webUrl: "https://example.test/not-ado",
          },
        }),
      ],
      "example",
      now,
    )
    expect(fallback[0]?.adoUrl).toBe("https://dev.azure.com/example/Beta/_build/results?buildId=88&view=results")
  })

  it("drops a paused pipeline unless the latest run failed", () => {
    const cards = woundedPipelines(
      [
        definition({ id: 1, name: "Paused red", queueStatus: "paused" }),
        definition({
          id: 2,
          name: "Paused green",
          queueStatus: "paused",
          latestBuild: { id: 2, buildNumber: "1", result: "succeeded", finishTime: "2026-07-15T20:30:00Z" },
        }),
        definition({
          id: 3,
          name: "Paused canceled",
          queueStatus: "paused",
          latestBuild: { id: 3, buildNumber: "1", result: "canceled", finishTime: "2026-07-15T20:30:00Z" },
        }),
        definition({
          id: 4,
          name: "Paused running",
          queueStatus: "paused",
          latestBuild: { id: 4, buildNumber: "1", finishTime: "2026-07-15T20:30:00Z" },
        }),
      ],
      "example",
      now,
    )
    expect(cards.map((card) => card.name)).toEqual(["Paused red"])
  })

  it("keeps a result only when it is exactly failed", () => {
    const cards = woundedPipelines(
      [
        definition({ id: 1, name: "Exact" }),
        definition({
          id: 2,
          name: "Capitalized",
          latestBuild: { id: 2, buildNumber: "1", result: "Failed", finishTime: "2026-07-15T20:30:00Z" },
        }),
      ],
      "example",
      now,
    )
    expect(cards.map((card) => card.name)).toEqual(["Exact"])
  })

  it("labels a winter finish in CST", () => {
    const cards = woundedPipelines(
      [
        definition({
          id: 1,
          latestBuild: {
            id: 88,
            buildNumber: "2024",
            result: "failed",
            finishTime: "2026-01-15T20:30:00Z",
          },
        }),
      ],
      "example",
      new Date("2026-01-17T17:00:00Z"),
    )
    expect(cards[0]?.finishTime).toBe("Jan 15, 2026, 2:30 PM CST")
  })

  it("orders by the finish instant when one label is Yesterday", () => {
    const cards = woundedPipelines(
      [
        definition({
          id: 2,
          name: "Yesterday",
          latestBuild: { id: 2, buildNumber: "2", result: "failed", finishTime: "2026-07-16T18:00:00Z" },
        }),
        definition({
          id: 1,
          name: "Earlier week",
          latestBuild: { id: 1, buildNumber: "1", result: "failed", finishTime: "2026-07-14T18:00:00Z" },
        }),
      ],
      "example",
      now,
    )
    expect(cards.map((card) => card.finishTime)).toEqual(["Jul 14, 2026, 1:00 PM CDT", "Yesterday, 1:00 PM CDT"])
    expect(cards.map((card) => card.name)).toEqual(["Earlier week", "Yesterday"])
  })

  it("rejects a lookalike host and builds an encoded results URL", () => {
    const cards = woundedPipelines(
      [
        definition({
          id: 4,
          project: "Beta Tools",
          latestBuild: {
            id: 88,
            buildNumber: "2024",
            result: "failed",
            finishTime: "2026-07-15T20:30:00Z",
            webUrl: "https://dev.azure.com.evil.example/phish",
          },
        }),
        definition({
          id: 5,
          project: "Beta",
          latestBuild: {
            id: 90,
            buildNumber: "2025",
            result: "failed",
            finishTime: "2026-07-15T21:00:00Z",
            webUrl: "not a url",
          },
        }),
        definition({
          id: 6,
          project: "Beta",
          latestBuild: {
            id: 91,
            buildNumber: "2026",
            result: "failed",
            finishTime: "2026-07-15T22:00:00Z",
          },
        }),
      ],
      "my org",
      now,
    )
    expect(cards.map((card) => card.adoUrl)).toEqual([
      "https://dev.azure.com/my%20org/Beta%20Tools/_build/results?buildId=88&view=results",
      "https://dev.azure.com/my%20org/Beta/_build/results?buildId=90&view=results",
      "https://dev.azure.com/my%20org/Beta/_build/results?buildId=91&view=results",
    ])
  })
})
