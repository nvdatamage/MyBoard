import { render, screen } from "@solidjs/testing-library"
import { describe, expect, it } from "vitest"
import { WorkItems } from "./work-items"
import type { WorkItem } from "~/modules/board-policy/board-policy"

function item(id: number, type: string, title = `${type} ${id}`): WorkItem {
  return { id, title, type }
}

describe("work items", () => {
  it("says no linked work items when the list is empty", () => {
    render(() => WorkItems({ workItems: [] }))
    expect(screen.getByText("No linked work items")).toBeTruthy()
    expect(screen.queryByText(/more$/)).toBeNull()
  })

  it("shows exactly three ranked rows with no overflow", () => {
    render(() =>
      WorkItems({
        workItems: [item(3, "Bug", "Login fails"), item(1, "User Story", "Save draft"), item(2, "User Story", "Keep URL")],
      }),
    )
    expect(screen.getByText("User Story 1")).toBeTruthy()
    expect(screen.getByText("Save draft")).toBeTruthy()
    expect(screen.getByText("User Story 2")).toBeTruthy()
    expect(screen.getByText("Keep URL")).toBeTruthy()
    expect(screen.getByText("Bug 3")).toBeTruthy()
    expect(screen.getByText("Login fails")).toBeTruthy()
    expect(screen.queryByText(/^\.\.\.\d+ more$/)).toBeNull()
    expect(document.querySelectorAll(".work-label")).toHaveLength(3)
    expect([...document.querySelectorAll(".work-id")].map((node) => node.textContent)).toEqual([
      "User Story 1",
      "User Story 2",
      "Bug 3",
    ])
  })

  it("shows two features among five and a third line ...3 more", () => {
    render(() =>
      WorkItems({
        workItems: [
          item(10, "Task", "Tidy"),
          item(11, "Bug", "Crash"),
          item(1, "Feature", "Search"),
          item(2, "Feature", "Export"),
          item(12, "Task", "Docs"),
        ],
      }),
    )
    expect(screen.getByText("Feature 1")).toBeTruthy()
    expect(screen.getByText("Search")).toBeTruthy()
    expect(screen.getByText("Feature 2")).toBeTruthy()
    expect(screen.getByText("Export")).toBeTruthy()
    expect(screen.getByText("...3 more")).toBeTruthy()
    expect(screen.queryByText("Task 10")).toBeNull()
    expect(document.querySelectorAll(".work-label")).toHaveLength(2)
    expect(document.querySelector(".work-more")?.textContent).toBe("...3 more")
  })
})
