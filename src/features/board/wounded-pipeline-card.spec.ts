import { fireEvent, render, screen } from "@solidjs/testing-library"
import { describe, expect, it, vi } from "vitest"
import { WoundedPipelineCard } from "./wounded-pipeline-card"
import type { WoundedPipelineCard as WoundedPipelineCardModel } from "~/modules/board-policy/board-policy"

const card: WoundedPipelineCardModel = {
  key: "Beta:41",
  definitionId: 41,
  name: "CI",
  project: "Beta",
  runNumber: "2024",
  finishTime: "Jul 15, 2026, 3:30 PM CDT",
  folder: "\\Tools\\CI",
  adoUrl: "https://dev.azure.com/example/Beta/_build/results?buildId=88&view=results",
}

describe("wounded pipeline card", () => {
  it("shows the pipeline name, project, run number, Central Time finish, and folder", () => {
    render(() => WoundedPipelineCard({ card }))
    expect(screen.getByRole("heading", { name: "CI" })).toBeTruthy()
    expect(screen.getByText("Beta")).toBeTruthy()
    expect(screen.getByText("2024")).toBeTruthy()
    expect(screen.getByText("Jul 15, 2026, 3:30 PM CDT")).toBeTruthy()
    expect(screen.getByText("\\Tools\\CI")).toBeTruthy()
    expect(document.querySelector("article.card")).toBeTruthy()
    expect(screen.queryByText("Copy")).toBeNull()
    expect(screen.queryByRole("button", { name: /copy/i })).toBeNull()
    expect(document.querySelector(".avatar")).toBeNull()
    expect(document.querySelector(".work-items")).toBeNull()
  })

  it("hides the folder when the path is only the root", () => {
    render(() => WoundedPipelineCard({ card: { ...card, folder: undefined } }))
    expect(screen.queryByText("Folder")).toBeNull()
    expect(screen.queryByText("\\")).toBeNull()
  })

  it("opens the failed run and leaves this page in place", () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null)
    render(() => WoundedPipelineCard({ card }))
    fireEvent.click(screen.getByRole("article"))
    expect(open).toHaveBeenCalledWith(card.adoUrl, "_blank", "noopener")
    open.mockClear()
    fireEvent.keyDown(screen.getByRole("article"), { key: "Enter" })
    expect(open).toHaveBeenCalledWith(card.adoUrl, "_blank", "noopener")
    expect(screen.getByRole("heading", { name: "CI" })).toBeTruthy()
    open.mockRestore()
  })

  it("opens the run on Space and ignores other keys", () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null)
    render(() => WoundedPipelineCard({ card }))
    fireEvent.keyDown(screen.getByRole("article"), { key: " " })
    expect(open).toHaveBeenCalledWith(card.adoUrl, "_blank", "noopener")
    open.mockClear()
    fireEvent.keyDown(screen.getByRole("article"), { key: "a" })
    expect(open).not.toHaveBeenCalled()
    open.mockRestore()
  })

  it("does not show an author, a description, or work items", () => {
    render(() => WoundedPipelineCard({ card }))
    expect(screen.queryByText("Author")).toBeNull()
    expect(screen.queryByText("Description")).toBeNull()
    expect(screen.queryByText("Work items")).toBeNull()
    expect(document.querySelector("a")).toBeNull()
    expect(screen.getByRole("article").getAttribute("tabindex")).toBe("0")
  })
})
