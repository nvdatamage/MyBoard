import { For, Show, createEffect, createSignal, onCleanup, onMount, type JSX } from "solid-js"
import { AuthorAvatar } from "./author-avatar"
import { CommentCard } from "./comment-card"
import { CommentDialog } from "./comment-dialog"
import { PullRequestCard } from "./pull-request-card"
import { SettingsPanel, type RosterPerson, type SettingsPanelProps, type TeamListValue } from "./settings-panel"
import type { PullRequestPhasePayload, PullRequestScope, ThreadPhasePayload } from "./load-board"
import {
  applyReply,
  dropResolved,
  emptyTabMessage,
  initials,
  orderPullRequestsByAge,
  type CodeContextInput,
  type CodeContextValue,
  type CodeWindow,
  type CommentCard as CommentCardModel,
  type DisplayComment,
  type PullRequest,
  type PullRequestCard as PullRequestCardModel,
  type Result,
} from "~/modules/board-policy/board-policy"

export const tabReadyHoldMs = 700

export const boardTabs = [
  { id: "approved", label: "Ready to merge" },
  { id: "team", label: "Review code" },
  { id: "comments", label: "Comments on my PRs" },
  { id: "replies", label: "Replies to my reviews" },
] as const

export type BoardTabId = (typeof boardTabs)[number]["id"]

function emptyRoster(): Promise<Result<RosterPerson[]>> {
  return Promise.resolve({ ok: true, value: [] })
}

function emptyTeamList(): Promise<Result<TeamListValue>> {
  return Promise.resolve({ ok: true, value: { teammates: [], me: null } })
}

export type TabProgressStatus = "idle" | "loading" | "ready"

export type ThreadPhaseInput = {
  userId: string
  pullRequests: PullRequest[]
  failedProjects: string[]
  rosterError?: string
}

export type ThreadWriteInput = {
  project: string
  repositoryId: string
  pullRequestId: number
  threadId: number
}

export type BoardPageProps = {
  loadPullRequests: (scope?: PullRequestScope, includeTagged?: boolean) => Promise<Result<PullRequestPhasePayload>>
  loadThreads: (input: ThreadPhaseInput) => Promise<Result<ThreadPhasePayload>>
  loadCode?: (input: CodeContextInput) => Promise<Result<CodeContextValue>>
  replyToThread?: (input: ThreadWriteInput & { content: string }) => Promise<Result<DisplayComment>>
  resolveThread?: (input: ThreadWriteInput) => Promise<Result<true>>
} & Partial<SettingsPanelProps>

type TabLists = {
  unanswered?: CommentCardModel[]
  activeCommentsOnMyPrs?: CommentCardModel[]
  approved?: PullRequestCardModel[]
  replies?: CommentCardModel[]
  team?: PullRequestCardModel[]
  tagged?: PullRequestCardModel[]
}

function allLoading(): Record<BoardTabId, TabProgressStatus> {
  return { comments: "loading", approved: "loading", replies: "loading", team: "loading" }
}

function allIdle(): Record<BoardTabId, TabProgressStatus> {
  return { comments: "idle", approved: "idle", replies: "idle", team: "idle" }
}

function TabCountNotch(props: { count: number; status?: TabProgressStatus }): JSX.Element {
  const showMark = () => props.status === "loading" || props.status === "ready"
  return (
    <span class="tab-count" aria-hidden="true">
      <Show
        when={showMark()}
        // Server Show uses `fallback || ""`, so a numeric 0 is dropped and hydration keeps the blank notch.
        fallback={String(props.count)}
      >
        <Show
          when={props.status === "loading"}
          fallback={
            <svg class="tab-count-ready" viewBox="0 0 16 16" aria-hidden="true">
              <path
                fill="none"
                stroke="currentColor"
                stroke-width="2.5"
                stroke-linecap="square"
                stroke-linejoin="miter"
                d="M3 8.5 6.5 12 13 4"
              />
            </svg>
          }
        >
          <span class="tab-count-loading" />
        </Show>
      </Show>
    </span>
  )
}

type CommentPullRequestSection = {
  key: string
  pullRequestId: number
  title: string
  cards: CommentCardModel[]
}

function groupCommentsByPullRequest(cards: CommentCardModel[]): CommentPullRequestSection[] {
  const sections: CommentPullRequestSection[] = []
  const indexByKey = new Map<string, number>()
  for (const card of cards) {
    const key = `${card.project}:${card.repositoryId}:${card.pullRequestId}`
    const index = indexByKey.get(key)
    if (index === undefined) {
      indexByKey.set(key, sections.length)
      sections.push({
        key,
        pullRequestId: card.pullRequestId,
        title: card.title,
        cards: [card],
      })
      continue
    }
    sections[index]!.cards.push(card)
  }
  return sections
}

type CommentAuthorSection = {
  key: string
  heading: string
  cards: CommentCardModel[]
}

function groupCommentsByAuthor(cards: CommentCardModel[]): CommentAuthorSection[] {
  const sections: CommentAuthorSection[] = []
  const indexByAuthor = new Map<string, number>()
  for (const card of cards) {
    const key = card.comment.authorId
    const index = indexByAuthor.get(key)
    if (index === undefined) {
      indexByAuthor.set(key, sections.length)
      sections.push({
        key,
        heading: card.comment.authorName.trim() ? card.comment.authorName : "?",
        cards: [card],
      })
      continue
    }
    sections[index]!.cards.push(card)
  }
  return sections
}

type AuthorSection = {
  key: string
  heading: string
  cards: PullRequestCardModel[]
}

function groupPullRequestsByAuthor(cards: PullRequestCardModel[]): AuthorSection[] {
  const sections: AuthorSection[] = []
  const indexByCreator = new Map<string, number>()
  for (const card of cards) {
    const index = indexByCreator.get(card.creatorId)
    if (index === undefined) {
      indexByCreator.set(card.creatorId, sections.length)
      sections.push({
        key: card.creatorId,
        heading: card.creatorName.trim() ? card.creatorName : "?",
        cards: [card],
      })
      continue
    }
    sections[index]!.cards.push(card)
  }
  return sections
}

export function BoardPage(props: BoardPageProps): JSX.Element {
  const [selected, setSelected] = createSignal<BoardTabId>("approved")
  const [settingsOpen, setSettingsOpen] = createSignal(false)
  let settingsDialog: HTMLDialogElement | undefined
  const [refreshing, setRefreshing] = createSignal(true)
  const [tabStatus, setTabStatus] = createSignal<Record<BoardTabId, TabProgressStatus>>(allLoading())
  const [errors, setErrors] = createSignal<string[]>([])
  const [noticeOpen, setNoticeOpen] = createSignal(false)
  const [lists, setLists] = createSignal<TabLists>({})
  const [openCard, setOpenCard] = createSignal<CommentCardModel | null>(null)
  const [code, setCode] = createSignal<CodeWindow | undefined>()
  const [codeFailed, setCodeFailed] = createSignal(false)
  const [grouped, setGrouped] = createSignal(false)
  const [commentGroupByAuthor, setCommentGroupByAuthor] = createSignal(false)
  const [approvedOnlyMine, setApprovedOnlyMine] = createSignal(false)
  const [approvedGroupByAuthor, setApprovedGroupByAuthor] = createSignal(false)
  const [openOnlyMine, setOpenOnlyMine] = createSignal(false)
  const [openGroupByAuthor, setOpenGroupByAuthor] = createSignal(false)
  const [openTagged, setOpenTagged] = createSignal(false)
  const [includeAllActive, setIncludeAllActive] = createSignal(false)
  const [currentUserId, setCurrentUserId] = createSignal("")
  const [owner, setOwner] = createSignal<{ displayName: string; imageUrl?: string } | null>(null)
  const [writing, setWriting] = createSignal(false)
  let holdTimer: ReturnType<typeof setTimeout> | undefined
  let listed: TabLists = {}

  function clearHold() {
    if (holdTimer === undefined) return
    clearTimeout(holdTimer)
    holdTimer = undefined
  }

  function fail(message: string, tab?: BoardTabId) {
    clearHold()
    setLists(listed)
    setErrors([message])
    setNoticeOpen(false)
    if (tab) setTabStatus((prev) => ({ ...prev, [tab]: "idle" }))
    else setTabStatus(allIdle())
    setRefreshing(false)
  }

  function finishReady(tab?: BoardTabId) {
    clearHold()
    holdTimer = setTimeout(() => {
      holdTimer = undefined
      if (tab) setTabStatus((prev) => ({ ...prev, [tab]: "idle" }))
      else setTabStatus(allIdle())
      setRefreshing(false)
    }, tabReadyHoldMs)
  }

  function scopeFor(tab: BoardTabId, tagged: boolean): PullRequestScope {
    if (tab === "approved") return "team"
    if (tab === "team") return tagged ? "full" : "team"
    if (tab === "replies") return "replies"
    return "created"
  }

  function publishTab(tab: BoardTabId, next: TabLists, messages: string[]) {
    setLists((prev) => {
      if (tab === "comments") {
        return { ...prev, unanswered: next.unanswered, activeCommentsOnMyPrs: next.activeCommentsOnMyPrs }
      }
      if (tab === "approved") return { ...prev, approved: next.approved }
      if (tab === "team") return { ...prev, team: next.team, tagged: next.tagged }
      return { ...prev, replies: next.replies }
    })
    setErrors(messages)
    if (messages.length === 0) setNoticeOpen(false)
    setTabStatus((prev) => ({ ...prev, [tab]: "ready" }))
  }

  async function reload(target: "full" | BoardTabId) {
    const captured = target
    listed = lists()
    clearHold()
    setRefreshing(true)
    if (captured === "full") setTabStatus(allLoading())
    else setTabStatus((prev) => ({ ...prev, [captured]: "loading" }))
    const tagged = captured === "team" && openTagged()
    const first = await props.loadPullRequests(
      captured === "full" ? "full" : scopeFor(captured, tagged),
      captured === "team" ? tagged : undefined,
    )
    if (!first.ok) {
      fail(first.message, captured === "full" ? undefined : captured)
      return
    }
    setCurrentUserId(first.value.userId)
    setOwner({ displayName: first.value.displayName, imageUrl: first.value.imageUrl })
    const threadInput: ThreadPhaseInput = {
      userId: first.value.userId,
      pullRequests: first.value.pullRequests,
      failedProjects: first.value.failedProjects,
      rosterError: first.value.rosterError,
    }
    if (captured === "full") {
      setLists((prev) => ({
        ...prev,
        approved: first.value.approved,
        team: first.value.team,
        tagged: first.value.tagged,
      }))
      setErrors(first.value.errors)
      if (first.value.errors.length === 0) setNoticeOpen(false)
      setTabStatus((prev) => ({ ...prev, approved: "ready", team: "ready" }))
      const second = await props.loadThreads(threadInput)
      if (!second.ok) {
        fail(second.message)
        return
      }
      setLists((prev) => ({
        ...prev,
        unanswered: second.value.unanswered,
        activeCommentsOnMyPrs: second.value.activeCommentsOnMyPrs,
        replies: second.value.replies,
      }))
      setErrors(second.value.errors)
      if (second.value.errors.length === 0) setNoticeOpen(false)
      setTabStatus((prev) => ({ ...prev, comments: "ready", replies: "ready" }))
      finishReady()
      return
    }
    if (captured === "approved" || captured === "team") {
      publishTab(captured, first.value, first.value.errors)
      finishReady(captured)
      return
    }
    const second = await props.loadThreads(threadInput)
    if (!second.ok) {
      fail(second.message, captured)
      return
    }
    publishTab(captured, second.value, second.value.errors)
    finishReady(captured)
  }

  function changeOpenTagged(next: boolean) {
    if (next && openOnlyMine()) return
    if (next === openTagged()) return
    setOpenTagged(next)
    void reload("team")
  }

  function changeOpenOnlyMine(next: boolean) {
    setOpenOnlyMine(next)
    if (next && openTagged()) {
      setOpenTagged(false)
      void reload("team")
    }
  }

  createEffect(() => {
    const open = settingsOpen()
    if (!settingsDialog) return
    if (open && !settingsDialog.open) settingsDialog.showModal()
    if (!open && settingsDialog.open) settingsDialog.close()
  })

  onMount(() => {
    void reload("full")
  })

  onCleanup(() => {
    clearHold()
  })

  async function openComment(card: CommentCardModel) {
    setOpenCard(card)
    setCode(undefined)
    setCodeFailed(false)
    if (!card.fileRange) return
    const loadCode = props.loadCode
    if (!loadCode) {
      setCodeFailed(true)
      return
    }
    const result = await loadCode({
      project: card.project,
      repositoryId: card.repositoryId,
      pullRequestId: card.pullRequestId,
      threadId: card.threadId,
      lastMergeSourceCommit: card.lastMergeSourceCommit,
    })
    if (!result.ok) {
      setCodeFailed(true)
      return
    }
    setCode(result.value.code)
    setCodeFailed(result.value.codeFailed)
  }

  function showWriteError(message: string) {
    setErrors([message])
    setNoticeOpen(true)
  }

  async function sendReply(content: string) {
    const card = openCard()
    const reply = props.replyToThread
    const text = content.trim()
    if (!card || !reply || writing() || !text) return
    setWriting(true)
    try {
      const result = await reply({
        project: card.project,
        repositoryId: card.repositoryId,
        pullRequestId: card.pullRequestId,
        threadId: card.threadId,
        content: text,
      })
      if (!result.ok) {
        showWriteError(result.message)
        return
      }
      const added = result.value
      const userId = currentUserId()
      const onReplies = selected() === "replies"
      const updated = applyReply([card], card.key, added, userId, onReplies ? "replies" : "active")[0]
      if (updated && openCard()?.key === card.key) setOpenCard(updated)
      setLists((prev) => ({
        ...prev,
        unanswered: applyReply(prev.unanswered ?? [], card.key, added, userId, "unanswered"),
        activeCommentsOnMyPrs: applyReply(prev.activeCommentsOnMyPrs ?? [], card.key, added, userId, "active"),
        replies: applyReply(prev.replies ?? [], card.key, added, userId, "replies"),
      }))
    } finally {
      setWriting(false)
    }
  }

  async function sendResolve() {
    const card = openCard()
    const resolve = props.resolveThread
    if (!card || !resolve || writing()) return
    setWriting(true)
    try {
      const result = await resolve({
        project: card.project,
        repositoryId: card.repositoryId,
        pullRequestId: card.pullRequestId,
        threadId: card.threadId,
      })
      if (!result.ok) {
        showWriteError(result.message)
        return
      }
      const key = card.key
      if (openCard()?.key === key) setOpenCard(null)
      setLists((prev) => ({
        ...prev,
        unanswered: dropResolved(prev.unanswered ?? [], key),
        activeCommentsOnMyPrs: dropResolved(prev.activeCommentsOnMyPrs ?? [], key),
        replies: dropResolved(prev.replies ?? [], key),
      }))
    } finally {
      setWriting(false)
    }
  }

  function commentCards(tab: BoardTabId): CommentCardModel[] {
    const current = lists()
    if (tab === "replies") return current.replies ?? []
    if (includeAllActive()) return current.activeCommentsOnMyPrs ?? []
    return current.unanswered ?? []
  }

  function approvedCards(): PullRequestCardModel[] {
    const cards = lists().approved ?? []
    return approvedOnlyMine() ? cards.filter((card) => card.createdByCurrentUser) : cards
  }

  function openCards(): PullRequestCardModel[] {
    const team = lists().team ?? []
    const tagged = openTagged() && !openOnlyMine() ? (lists().tagged ?? []) : []
    const cards = orderPullRequestsByAge(tagged.length > 0 ? [...team, ...tagged] : team)
    return openOnlyMine() ? cards.filter((card) => card.createdByCurrentUser) : cards
  }

  function pullRequestCards(tab: BoardTabId) {
    if (tab === "approved") return approvedCards()
    return openCards()
  }

  function sourceDefined(tab: BoardTabId): boolean {
    const current = lists()
    if (tab === "comments") return current.unanswered !== undefined
    if (tab === "approved") return current.approved !== undefined
    if (tab === "team") return current.team !== undefined
    return current.replies !== undefined
  }

  function visibleCount(tab: BoardTabId): number {
    if (tab === "comments") return commentCards("comments").length
    if (tab === "approved") return approvedCards().length
    if (tab === "team") return openCards().length
    return lists().replies?.length ?? 0
  }

  function showEmpty(tab: BoardTabId): boolean {
    return tabStatus()[tab] !== "loading" && sourceDefined(tab) && visibleCount(tab) === 0
  }

  return (
    <>
      <header class="bar">
        <div class="bar-inner od-row">
          <div class="od-row od-fill">
            <Show when={owner()}>
              {(me) => (
                <AuthorAvatar
                  name={me().displayName}
                  initials={initials(me().displayName)}
                  imageUrl={me().imageUrl}
                />
              )}
            </Show>
            <h1 class="brand">MyBoard</h1>
          </div>
          <Show when={errors().length > 0}>
            <div class="fetch-notice od-fixed">
              <button
                type="button"
                class="fetch-problems od-touch od-fixed"
                aria-label="Fetch problems"
                aria-expanded={noticeOpen() ? "true" : "false"}
                onClick={() => setNoticeOpen(!noticeOpen())}
              >
                <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M12 2 1 21h22L12 2zm0 3.5 8.2 14H3.8L12 5.5zM11 10v5h2v-5h-2zm0 6v2h2v-2h-2z"
                  />
                </svg>
              </button>
              <Show when={noticeOpen()}>
                <ul class="fetch-problems-list">
                  <For each={errors()}>{(message) => <li>{message}</li>}</For>
                </ul>
              </Show>
            </div>
          </Show>
          <button
            type="button"
            class="settings-gear od-touch od-fixed"
            aria-label="Settings"
            onClick={() => setSettingsOpen(true)}
          >
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.04 7.04 0 0 0-1.63-.94l-.36-2.54A.5.5 0 0 0 13.9 2h-3.8a.5.5 0 0 0-.49.42l-.36 2.54c-.59.24-1.13.55-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.81 8.48a.5.5 0 0 0 .12.64l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94L2.93 14.1a.5.5 0 0 0-.12.64l1.92 3.32c.14.24.43.34.69.22l2.39-.96c.5.39 1.04.7 1.63.94l.36 2.54c.05.24.26.42.49.42h3.8c.24 0 .44-.18.49-.42l.36-2.54c.59-.24 1.13-.55 1.63-.94l2.39.96c.26.12.55.02.69-.22l1.92-3.32a.5.5 0 0 0-.12-.64zM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z"
              />
            </svg>
          </button>
        </div>
      </header>
      <main class="column od-stack">
        <div class="tab-row od-row">
          <div class="tabs" role="tablist" aria-label="My pull requests">
            <For each={boardTabs}>
              {(tab) => (
                <button
                  type="button"
                  class="tab"
                  classList={{ "tab-loading": tabStatus()[tab.id] === "loading" }}
                  role="tab"
                  aria-label={tab.label}
                  aria-selected={selected() === tab.id ? "true" : "false"}
                  tabindex={selected() === tab.id ? 0 : -1}
                  onClick={() => setSelected(tab.id)}
                >
                  {tab.label}
                  <TabCountNotch count={visibleCount(tab.id)} status={tabStatus()[tab.id]} />
                </button>
              )}
            </For>
          </div>
          <button
            type="button"
            class="refresh od-touch od-fixed"
            aria-label={refreshing() ? "Refreshing" : "Refresh"}
            aria-busy={refreshing() ? "true" : undefined}
            disabled={refreshing()}
            onClick={() => void reload(selected())}
          >
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M17.65 6.35A7.96 7.96 0 0 0 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08a5.99 5.99 0 0 1-5.65 4c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4z"
              />
            </svg>
          </button>
        </div>
        <For each={boardTabs}>
          {(tab) => (
            <div class="od-stack" role="tabpanel" hidden={selected() !== tab.id || undefined}>
              <Show when={tab.id === "comments" || tab.id === "replies"}>
                <div class="tab-filters od-cluster">
                  <Show when={tab.id === "comments"}>
                    <label class="group-by-pr">
                      <input
                        type="checkbox"
                        checked={includeAllActive()}
                        onChange={(event) => setIncludeAllActive(event.currentTarget.checked)}
                      />
                      Include all active comments
                    </label>
                  </Show>
                  <label class="group-by-pr">
                    <input
                      type="checkbox"
                      checked={commentGroupByAuthor()}
                      onChange={(event) => setCommentGroupByAuthor(event.currentTarget.checked)}
                    />
                    Group by author
                  </label>
                  <label class="group-by-pr">
                    <input
                      type="checkbox"
                      checked={grouped()}
                      onChange={(event) => setGrouped(event.currentTarget.checked)}
                    />
                    Group by pull request
                  </label>
                </div>
              </Show>
              <Show when={tab.id === "approved"}>
                <div class="tab-filters od-cluster">
                  <label class="group-by-pr">
                    <input
                      type="checkbox"
                      checked={approvedOnlyMine()}
                      onChange={(event) => setApprovedOnlyMine(event.currentTarget.checked)}
                    />
                    Only mine
                  </label>
                  <label class="group-by-pr">
                    <input
                      type="checkbox"
                      checked={approvedGroupByAuthor()}
                      onChange={(event) => setApprovedGroupByAuthor(event.currentTarget.checked)}
                    />
                    Group by author
                  </label>
                </div>
              </Show>
              <Show when={tab.id === "team"}>
                <div class="tab-filters od-cluster">
                  <label class="group-by-pr">
                    <input
                      type="checkbox"
                      checked={openOnlyMine()}
                      onChange={(event) => changeOpenOnlyMine(event.currentTarget.checked)}
                    />
                    Only mine
                  </label>
                  <label class="group-by-pr">
                    <input
                      type="checkbox"
                      checked={openGroupByAuthor()}
                      onChange={(event) => setOpenGroupByAuthor(event.currentTarget.checked)}
                    />
                    Group by author
                  </label>
                  <label class="group-by-pr">
                    <input
                      type="checkbox"
                      checked={openTagged()}
                      onChange={(event) => {
                        const next = event.currentTarget.checked
                        if (next && openOnlyMine()) {
                          event.currentTarget.checked = false
                          return
                        }
                        changeOpenTagged(next)
                      }}
                    />
                    Include all PRs I am tagged in
                  </label>
                </div>
              </Show>
              <Show
                when={
                  (tab.id === "comments" || tab.id === "replies" ? commentCards(tab.id) : pullRequestCards(tab.id))
                    .length > 0
                }
                fallback={
                  <Show when={showEmpty(tab.id)}>
                    <p class="empty">{emptyTabMessage}</p>
                  </Show>
                }
              >
                <Show when={tab.id === "comments" || tab.id === "replies"}>
                  <Show
                    when={commentGroupByAuthor()}
                    fallback={
                      <Show
                        when={grouped()}
                        fallback={
                          <div class="board">
                            <For each={commentCards(tab.id)}>
                              {(card) => (
                                <CommentCard card={card} tab={tab.id} onOpen={() => void openComment(card)} />
                              )}
                            </For>
                          </div>
                        }
                      >
                        <For each={groupCommentsByPullRequest(commentCards(tab.id))}>
                          {(section) => (
                            <section class="pr-section">
                              <h2 class="pr-section-heading">
                                PR {section.pullRequestId} {section.title}
                              </h2>
                              <div class="board">
                                <For each={section.cards}>
                                  {(card) => (
                                    <CommentCard card={card} tab={tab.id} onOpen={() => void openComment(card)} />
                                  )}
                                </For>
                              </div>
                            </section>
                          )}
                        </For>
                      </Show>
                    }
                  >
                    <For each={groupCommentsByAuthor(commentCards(tab.id))}>
                      {(author) => (
                        <section class="pr-section">
                          <h2 class="pr-section-heading">{author.heading}</h2>
                          <Show
                            when={grouped()}
                            fallback={
                              <div class="board">
                                <For each={author.cards}>
                                  {(card) => (
                                    <CommentCard card={card} tab={tab.id} onOpen={() => void openComment(card)} />
                                  )}
                                </For>
                              </div>
                            }
                          >
                            <For each={groupCommentsByPullRequest(author.cards)}>
                              {(section) => (
                                <section class="pr-section">
                                  <h3 class="pr-section-heading">
                                    PR {section.pullRequestId} {section.title}
                                  </h3>
                                  <div class="board">
                                    <For each={section.cards}>
                                      {(card) => (
                                        <CommentCard card={card} tab={tab.id} onOpen={() => void openComment(card)} />
                                      )}
                                    </For>
                                  </div>
                                </section>
                              )}
                            </For>
                          </Show>
                        </section>
                      )}
                    </For>
                  </Show>
                </Show>
                <Show when={tab.id === "approved" || tab.id === "team"}>
                  <Show
                    when={tab.id === "approved" ? approvedGroupByAuthor() : openGroupByAuthor()}
                    fallback={
                      <div class="board">
                        <For each={pullRequestCards(tab.id)}>
                          {(card) => <PullRequestCard card={card} tab={tab.id} />}
                        </For>
                      </div>
                    }
                  >
                    <For each={groupPullRequestsByAuthor(pullRequestCards(tab.id))}>
                      {(section) => (
                        <section class="pr-section">
                          <h2 class="pr-section-heading">{section.heading}</h2>
                          <div class="board">
                            <For each={section.cards}>{(card) => <PullRequestCard card={card} tab={tab.id} />}</For>
                          </div>
                        </section>
                      )}
                    </For>
                  </Show>
                </Show>
              </Show>
            </div>
          )}
        </For>
      </main>
      <CommentDialog
        card={openCard()}
        code={code()}
        codeFailed={codeFailed()}
        codeFirst={selected() === "replies"}
        writing={writing()}
        onClose={() => setOpenCard(null)}
        onReply={(content) => void sendReply(content)}
        onResolve={() => void sendResolve()}
      />
      <dialog
        class="modal"
        ref={(element) => {
          settingsDialog = element
        }}
        aria-labelledby="settings-dialog-title"
        onClose={() => setSettingsOpen(false)}
        onClick={(event) => {
          if (event.target === settingsDialog) setSettingsOpen(false)
        }}
      >
        <div class="modal-body od-stack">
          <div class="od-row">
            <h2 class="title od-fill" id="settings-dialog-title" tabindex="-1">
              Settings
            </h2>
            <button type="button" class="close od-touch od-fixed" onClick={() => setSettingsOpen(false)}>
              Close
            </button>
          </div>
          <SettingsPanel
            listTeam={props.listTeam ?? emptyTeamList}
            searchPeople={props.searchPeople ?? emptyRoster}
            addTeammate={props.addTeammate ?? emptyRoster}
            removeTeammate={props.removeTeammate ?? (async () => ({ ok: true, value: [] }))}
          />
        </div>
      </dialog>
    </>
  )
}
