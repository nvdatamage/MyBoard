import { fireEvent, render, screen } from "@solidjs/testing-library"
import { createSignal } from "solid-js"
import { afterEach, describe, expect, it, vi } from "vitest"
import { CommentCard } from "./comment-card"
import { CommentDialog } from "./comment-dialog"
import type { CommentCard as CommentCardModel } from "~/modules/board-policy/board-policy"

const card: CommentCardModel = {
  key: "1",
  pullRequestId: 1842,
  threadId: 12,
  title: "Keep the return URL through the login redirect",
  description: "",
  project: "Platform",
  repository: "api",
  repositoryName: "api",
  isDraft: false,
  workItems: [{ id: 1042, title: "Login fails", type: "Bug" }],
  adoUrl: "https://dev.azure.com/example/Platform/_git/api/pullrequest/1842?_a=files&discussionId=12",
  repositoryId: "repo-api",
  threadStatus: "active",
  creatorName: "Casey Nguyen",
  comment: {
    authorId: "riley",
    authorName: "Riley Chen",
    initials: "RC",
    publishedAt: "3:30 PM CDT",
    text: "Please keep returnUrl.",
    snippet: "Please keep returnUrl.",
  },
  conversation: [
    {
      authorId: "casey",
      authorName: "Casey Nguyen",
      initials: "CN",
      publishedAt: "2:51 PM CST",
      text: "Can we keep returnUrl on the query string?",
      snippet: "Can we keep returnUrl on the query string?",
    },
    {
      authorId: "riley",
      authorName: "Riley Chen",
      initials: "RC",
      publishedAt: "3:30 PM CDT",
      text: "Please keep returnUrl.",
      snippet: "Please keep returnUrl.",
    },
  ],
}

function withBody(text: string, title = card.title): CommentCardModel {
  const comment = { ...card.comment, text, snippet: text }
  return {
    ...card,
    title,
    comment,
    conversation: card.conversation.map((entry, index) => (index === card.conversation.length - 1 ? comment : entry)),
  }
}

function Harness(model: CommentCardModel = card) {
  const [open, setOpen] = createSignal<CommentCardModel | null>(null)
  return [
    CommentCard({ card: model, tab: "comments", onOpen: () => setOpen(model) }),
    CommentDialog({
      get card() {
        return open()
      },
      codeFailed: false,
      codeFirst: true,
      writing: false,
      onClose: () => setOpen(null),
      onReply: () => {},
      onResolve: () => {},
    }),
  ]
}

function stubClipboard(writeText: ReturnType<typeof vi.fn>) {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  })
}

describe("comment card", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it("opens the dialog from the card", () => {
    render(() => Harness())
    fireEvent.click(screen.getByText("Keep the return URL through the login redirect"))
    expect(screen.getByText("Can we keep returnUrl on the query string?")).toBeTruthy()
    expect(document.querySelector("dialog[open]")).toBeTruthy()
  })

  it("shows both authors on a reply thread", () => {
    render(() => Harness())
    fireEvent.click(screen.getByText("Keep the return URL through the login redirect"))
    expect(screen.getAllByText("Casey Nguyen").length).toBeGreaterThan(0)
    expect(screen.getAllByText("Riley Chen").length).toBeGreaterThan(0)
  })

  it("uses a new tab for the Azure DevOps link without opening the dialog", () => {
    render(() =>
      CommentCard({
        card,
        tab: "comments",
        onOpen: () => {
          throw new Error("dialog should not open from the Azure DevOps link")
        },
      }),
    )
    const link = screen.getByRole("link", { name: "Open this comment in Azure DevOps" })
    expect(link.getAttribute("target")).toBe("_blank")
    expect(link.getAttribute("rel")).toContain("noopener")
    fireEvent.click(link)
    expect(document.querySelector("dialog[open]")).toBeNull()
  })

  it("opens a formatted comment with emphasis and no asterisks", () => {
    render(() => Harness(withBody("**Keep** returnUrl.")))
    const preview = document.querySelector("article.card .rich-preview")
    expect(preview?.querySelector("strong, b")?.textContent).toBe("Keep")
    expect(preview?.textContent).toContain("returnUrl.")
    expect(preview?.textContent).not.toContain("**")
    fireEvent.click(screen.getByText("Keep the return URL through the login redirect"))
    const modalPreview = document.querySelector("dialog .rich-preview strong, dialog .rich-preview b")
    expect(modalPreview?.textContent).toBe("Keep")
    expect(document.querySelector("dialog")?.textContent).not.toContain("**")
    expect(document.querySelector("dialog[open]")).toBeTruthy()
  })

  it("clamps the card preview to three lines and shows the full preview in the modal", () => {
    const text = "One\n\nTwo\n\nThree\n\nFour more lines of the comment"
    render(() => Harness(withBody(text)))
    const cardPreview = document.querySelector("article.card .rich-preview")
    expect(cardPreview?.classList.contains("rich-preview-clamp")).toBe(true)
    fireEvent.click(screen.getByText("Keep the return URL through the login redirect"))
    const modalPreview = document.querySelector("dialog .rich-preview:last-of-type")
    expect(modalPreview?.classList.contains("rich-preview-clamp")).toBe(false)
    expect(modalPreview?.textContent).toContain("Four more lines of the comment")
    expect(document.querySelector("dialog[open]")).toBeTruthy()
  })

  it("does not open the modal when a preview link is activated", () => {
    render(() =>
      CommentCard({
        card: withBody("See [docs](https://dev.azure.com/example)"),
        tab: "comments",
        onOpen: () => {
          throw new Error("dialog should not open from a preview link")
        },
      }),
    )
    const link = screen.getByRole("link", { name: "docs" })
    expect(link.getAttribute("href")).toBe("https://dev.azure.com/example")
    expect(link.getAttribute("target")).toBe("_blank")
    fireEvent.click(link)
    expect(document.querySelector("dialog[open]")).toBeNull()
  })

  it("keeps markdown characters in the title", () => {
    render(() => Harness(withBody(card.comment.text, "Fix **login**")))
    expect(screen.getByRole("heading", { name: "Fix **login**" })).toBeTruthy()
  })

  it("keeps markdown characters in the code selection", () => {
    render(() =>
      CommentDialog({
        card: { ...card, fileRange: { path: "src/auth.ts", startLine: 1, endLine: 1 } },
        code: { path: "src/auth.ts", truncated: false, lines: [{ number: 1, text: "# heading", highlighted: true }] },
        codeFailed: false,
        codeFirst: true,
        writing: false,
        onClose: () => {},
        onReply: () => {},
        onResolve: () => {},
      }),
    )
    const line = document.querySelector("pre.code span")
    expect(line?.textContent).toBe("# heading")
    expect(document.querySelector("pre.code h1")).toBeNull()
  })

  it("copies agent metadata without opening the modal", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    stubClipboard(writeText)
    render(() =>
      CommentCard({
        card,
        tab: "comments",
        onOpen: () => {
          throw new Error("dialog should not open from the copy control")
        },
      }),
    )
    const copy = screen.getByRole("button", { name: "Copy Agent Context" })
    expect(copy.getAttribute("title")).toBe("Copy Agent Context")
    expect(copy.textContent).toContain("Copy Agent Context")
    const icon = copy.querySelector("svg[aria-hidden='true']")
    expect(icon).toBeTruthy()
    expect(icon?.getAttribute("width")).toBe("12")
    expect(icon?.getAttribute("height")).toBe("12")
    expect(copy.querySelector("svg rect")).toBeTruthy()
    vi.useFakeTimers()
    fireEvent.keyDown(copy, { key: "Enter" })
    fireEvent.click(copy)
    const copied = await screen.findByRole("button", { name: "Copied" })
    expect(copied.textContent).toContain("Copied")
    expect(copied.getAttribute("title")).toBe("Copied")
    expect(copied.querySelector("svg.copy-check")).toBeTruthy()
    expect(copied.querySelector("svg.copy-check path")?.getAttribute("stroke")).toBe("#188038")
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("Mode: own-pr"))
    expect(document.querySelector("dialog[open]")).toBeNull()
    await vi.advanceTimersByTimeAsync(2000)
    const idle = screen.getByRole("button", { name: "Copy Agent Context" })
    expect(idle.getAttribute("title")).toBe("Copy Agent Context")
    expect(idle.textContent).toContain("Copy Agent Context")
    expect(idle.querySelector("svg.copy-check")).toBeNull()
    expect(idle.querySelector("svg rect")).toBeTruthy()
    vi.useRealTimers()
  })

  it("says Could not copy when the clipboard rejects, without the title", async () => {
    stubClipboard(vi.fn().mockRejectedValue(new Error("denied")))
    render(() => Harness())
    fireEvent.click(screen.getByRole("button", { name: "Copy Agent Context" }))
    const status = await screen.findByRole("status")
    expect(status.textContent).toBe("Could not copy.")
    expect(status.textContent).not.toContain(card.title)
    const copy = screen.getByRole("button", { name: "Copy Agent Context" })
    expect(copy.textContent).toContain("Copy Agent Context")
    expect(copy.querySelector("svg.copy-check")).toBeNull()
    expect(copy.querySelector("svg rect")).toBeTruthy()
    expect(document.querySelector("dialog[open]")).toBeNull()
  })

  it("does not show a merge conflict mark", () => {
    render(() => Harness())
    expect(screen.queryByText("*Has merge conflicts")).toBeNull()
    expect(document.querySelector("article.card .merge-conflicts")).toBeNull()
  })
})
