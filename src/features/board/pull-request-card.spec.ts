import { fireEvent, render, screen, waitFor } from "@solidjs/testing-library"
import { afterEach, describe, expect, it, vi } from "vitest"
import { PullRequestCard } from "./pull-request-card"
import type { PullRequestCard as PullRequestCardModel } from "~/modules/board-policy/board-policy"

const card: PullRequestCardModel = {
  key: "pr-1915",
  pullRequestId: 1915,
  title: "Redirect back after login",
  description: "",
  project: "Platform",
  repository: "api",
  repositoryName: "api",
  isDraft: true,
  workItems: [{ id: 1042, title: "Login redirect drops the return URL", type: "Bug" }],
  adoUrl: "https://dev.azure.com/example/Platform/_git/api/pullrequest/1915",
  creatorId: "user-other",
  creatorName: "",
}

function stubClipboard(writeText: ReturnType<typeof vi.fn>) {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  })
}

describe("pull request card", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it("shows number, title, project, repository when it differs, and work items", () => {
    render(() => PullRequestCard({ tab: "team", card }))
    expect(screen.getByText("1915")).toBeTruthy()
    expect(screen.getByText("Redirect back after login")).toBeTruthy()
    expect(screen.getByText("Platform")).toBeTruthy()
    expect(screen.getByText("api")).toBeTruthy()
    expect(screen.getByText("Bug 1042")).toBeTruthy()
    expect(screen.getByText("Login redirect drops the return URL")).toBeTruthy()
    expect(screen.getByText("Draft")).toBeTruthy()
    expect(screen.queryByText("Riley Chen")).toBeNull()
    expect(document.querySelector("article.card .avatar")).toBeNull()
  })

  it("does not show a separate repository when names differ only by case", () => {
    render(() => PullRequestCard({ tab: "team", card: { ...card, project: "MyBoard", repository: undefined } }))
    expect(screen.getByText("MyBoard")).toBeTruthy()
    expect(screen.queryByText("Repository")).toBeNull()
  })

  it("opens the pull request from the article and from Enter with no text link", () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null)
    render(() => PullRequestCard({ tab: "team", card }))
    expect(screen.queryByRole("link", { name: "Open this pull request in Azure DevOps" })).toBeNull()
    expect(screen.queryByText("Open this pull request in Azure DevOps")).toBeNull()
    expect(document.querySelector("dialog")).toBeNull()
    fireEvent.click(screen.getByRole("article"))
    expect(open).toHaveBeenCalledWith(card.adoUrl, "_blank", "noopener")
    open.mockClear()
    fireEvent.keyDown(screen.getByRole("article"), { key: "Enter" })
    expect(open).toHaveBeenCalledWith(card.adoUrl, "_blank", "noopener")
    open.mockRestore()
  })

  it("shows the creator name and icon when an author is present", () => {
    render(() =>
      PullRequestCard({ tab: "team",
        card: {
          ...card,
          author: {
            name: "Riley Chen",
            initials: "RC",
            imageUrl: "https://example.test/riley.png",
          },
        },
      }),
    )
    expect(screen.getByText("Riley Chen")).toBeTruthy()
    expect(document.querySelector("article.card .avatar img")?.getAttribute("src")).toBe(
      "https://example.test/riley.png",
    )
    expect(document.querySelector("article.card .time")).toBeNull()
  })

  it("shows the name and initials when the author has no image", () => {
    render(() =>
      PullRequestCard({ tab: "team",
        card: {
          ...card,
          author: {
            name: "Riley Chen",
            initials: "RC",
          },
        },
      }),
    )
    expect(screen.getByText("Riley Chen")).toBeTruthy()
    expect(document.querySelector("article.card .avatar")?.textContent).toBe("RC")
    expect(document.querySelector("article.card .avatar img")).toBeNull()
  })

  it("shows a question mark in the avatar when the author name is empty", () => {
    render(() =>
      PullRequestCard({ tab: "team",
        card: {
          ...card,
          author: {
            name: "",
            initials: "?",
          },
        },
      }),
    )
    expect(document.querySelector("article.card .avatar")?.textContent).toBe("?")
    expect(document.querySelector("article.card .avatar img")).toBeNull()
  })

  it("shows a formatted description under the title", () => {
    render(() =>
      PullRequestCard({ tab: "team",
        card: { ...card, description: "## Summary\n\nShips the fix" },
      }),
    )
    const preview = document.querySelector("article.card .rich-preview")
    expect(preview?.classList.contains("rich-preview-clamp")).toBe(true)
    expect(preview?.querySelector("h1, h2, h3")?.textContent).toBe("Summary")
    expect(preview?.textContent).toContain("Ships the fix")
    expect(preview?.textContent).not.toContain("##")
  })

  it("adds no description preview when the description is empty", () => {
    render(() => PullRequestCard({ tab: "team", card: { ...card, description: "   " } }))
    expect(document.querySelector("article.card .rich-preview")).toBeNull()
  })

  it("keeps markdown characters in the title", () => {
    render(() => PullRequestCard({ tab: "team", card: { ...card, title: "Fix **login**" } }))
    expect(screen.getByRole("heading", { name: "Fix **login**" })).toBeTruthy()
  })

  it("does not open the pull request when a preview link is activated", () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null)
    render(() =>
      PullRequestCard({ tab: "team",
        card: { ...card, description: "See [docs](https://dev.azure.com/example)" },
      }),
    )
    fireEvent.click(screen.getByRole("link", { name: "docs" }))
    expect(open).not.toHaveBeenCalled()
    open.mockRestore()
  })

  it("copies agent metadata without opening a browser tab", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    stubClipboard(writeText)
    const open = vi.spyOn(window, "open").mockReturnValue(null)
    render(() => PullRequestCard({ tab: "team", card }))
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
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("Mode: review-others"))
    expect(open).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(2000)
    const idle = screen.getByRole("button", { name: "Copy Agent Context" })
    expect(idle.getAttribute("title")).toBe("Copy Agent Context")
    expect(idle.textContent).toContain("Copy Agent Context")
    expect(idle.querySelector("svg.copy-check")).toBeNull()
    expect(idle.querySelector("svg rect")).toBeTruthy()
    vi.useRealTimers()
    open.mockRestore()
  })

  it("says Could not copy when the clipboard rejects, without the title", async () => {
    stubClipboard(vi.fn().mockRejectedValue(new Error("denied")))
    const open = vi.spyOn(window, "open").mockReturnValue(null)
    render(() => PullRequestCard({ tab: "team", card }))
    fireEvent.click(screen.getByRole("button", { name: "Copy Agent Context" }))
    const status = await screen.findByRole("status")
    expect(status.textContent).toBe("Could not copy.")
    expect(status.textContent).not.toContain(card.title)
    const copy = screen.getByRole("button", { name: "Copy Agent Context" })
    expect(copy.textContent).toContain("Copy Agent Context")
    expect(copy.querySelector("svg.copy-check")).toBeNull()
    expect(copy.querySelector("svg rect")).toBeTruthy()
    expect(open).not.toHaveBeenCalled()
    open.mockRestore()
  })

  it("keeps the approved creator off the card and in the paste", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    stubClipboard(writeText)
    render(() =>
      PullRequestCard({
        tab: "approved",
        card: { ...card, isDraft: false, creatorName: "Casey", author: undefined },
      }),
    )
    expect(screen.queryByText("Casey")).toBeNull()
    expect(document.querySelector("article.card .avatar")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "Copy Agent Context" }))
    await waitFor(() => expect(writeText).toHaveBeenCalled())
    const paste = String(writeText.mock.calls[0]?.[0])
    expect(paste).toContain("Author: Casey")
    expect(paste).toContain("Mode: none")
    expect(document.querySelector("article.card")?.textContent).not.toContain("Casey")
  })
})
