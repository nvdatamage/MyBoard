import { readFileSync } from "node:fs"
import { join } from "node:path"
import { fireEvent, render, screen, waitFor } from "@solidjs/testing-library"
import { describe, expect, it } from "vitest"
import { SettingsPanel, alwaysIncludedNote, type RosterPerson, type TeamListValue } from "./settings-panel"
import type { Result } from "~/modules/board-policy/board-policy"

const paul: RosterPerson = {
  id: "person-paul",
  displayName: "Paul",
  imageUrl: "/api/avatar?url=https%3A%2F%2Fdev.azure.com%2Fexample%2F_api%2F_common%2FidentityImage%3Fid%3Dperson-paul",
}

const casey: RosterPerson = { id: "user-me", displayName: "Casey" }

function roster(options: {
  currentUserId?: string
  me?: RosterPerson | null
  search?: (query: string) => Promise<Result<RosterPerson[]>>
  initial?: RosterPerson[]
  listTeam?: () => Promise<Result<TeamListValue>>
  addTeammate?: (person: RosterPerson) => Promise<Result<RosterPerson[]>>
  removeTeammate?: (id: string) => Promise<Result<RosterPerson[]>>
}) {
  const currentUserId = options.currentUserId ?? "user-me"
  const me = options.me === undefined ? casey : options.me
  let saved = [...(options.initial ?? [])]
  return {
    listTeam:
      options.listTeam ??
      (async () => ({
        ok: true as const,
        value: { teammates: [...saved], me },
      })),
    searchPeople:
      options.search ??
      (async () => ({
        ok: true as const,
        value: [paul, casey],
      })),
    addTeammate:
      options.addTeammate ??
      (async (person: RosterPerson) => {
        if (person.id === currentUserId) return { ok: true as const, value: [...saved] }
        if (!saved.some((row) => row.id === person.id)) saved = [...saved, person]
        return { ok: true as const, value: [...saved] }
      }),
    removeTeammate:
      options.removeTeammate ??
      (async (id: string) => {
        saved = saved.filter((row) => row.id !== id)
        return { ok: true as const, value: [...saved] }
      }),
  }
}

function follows(earlier: Node, later: Node): boolean {
  return !!(earlier.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING)
}

describe("settings panel", () => {
  it("leads with a bold Manage your team heading and drops the old always-included sentence", async () => {
    render(() => SettingsPanel(roster({})))
    const heading = await screen.findByRole("heading", { name: "Manage your team" })
    expect(document.querySelector(".settings")?.firstElementChild).toBe(heading)
    expect(heading.classList.contains("settings-heading")).toBe(true)
    const css = readFileSync(join(process.cwd(), "src/styles/app.css"), "utf8")
    expect(css).toMatch(/\.settings-heading\s*\{[^}]*font-weight:\s*bold/)
    expect(screen.queryByText("Your pull requests are always included.")).toBeNull()
    expect(screen.queryByText("Search people")).toBeNull()
    expect(screen.getByRole("searchbox", { name: "Search people" })).toBeTruthy()
    expect(document.querySelector(".settings-search-field svg")).toBeTruthy()
  })

  it("adds a person from search and removes that person", async () => {
    render(() => SettingsPanel(roster({})))
    fireEvent.input(await screen.findByRole("searchbox", { name: "Search people" }), { target: { value: "pa" } })
    const result = await screen.findByRole("button", { name: /Paul/ })
    expect(result.querySelector("img")?.getAttribute("src")?.startsWith("/api/avatar?url=")).toBe(true)
    fireEvent.click(result)
    await screen.findByRole("button", { name: "Remove Paul" })
    expect(screen.queryByRole("button", { name: "Paul" })).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "Remove Paul" }))
    await waitFor(() => expect(screen.queryByRole("button", { name: "Remove Paul" })).toBeNull())
    expect(screen.getByRole("button", { name: "Paul" })).toBeTruthy()
  })

  it("hides a saved person from search results", async () => {
    let calls = 0
    render(() =>
      SettingsPanel(
        roster({
          initial: [paul],
          search: async () => {
            calls += 1
            return { ok: true, value: [paul] }
          },
        }),
      ),
    )
    expect(await screen.findByRole("button", { name: "Remove Paul" })).toBeTruthy()
    fireEvent.input(screen.getByRole("searchbox", { name: "Search people" }), { target: { value: "pa" } })
    await waitFor(() => expect(calls).toBe(1))
    expect(screen.queryByRole("button", { name: "Paul" })).toBeNull()
  })

  it("does not list a search hit for the token owner", async () => {
    let calls = 0
    render(() =>
      SettingsPanel(
        roster({
          search: async () => {
            calls += 1
            return { ok: true, value: [casey] }
          },
        }),
      ),
    )
    fireEvent.input(await screen.findByRole("searchbox", { name: "Search people" }), { target: { value: "ca" } })
    await waitFor(() => expect(calls).toBe(1))
    expect(screen.queryByRole("button", { name: "Casey" })).toBeNull()
  })

  it("orders the search section then Your team", async () => {
    render(() => SettingsPanel(roster({})))
    fireEvent.input(await screen.findByRole("searchbox", { name: "Search people" }), { target: { value: "pa" } })
    const heading = await screen.findByRole("heading", { name: "Manage your team" })
    const search = screen.getByRole("searchbox", { name: "Search people" })
    const results = await screen.findByRole("button", { name: "Paul" })
    const rule = document.querySelector("hr")
    const team = screen.getByRole("heading", { name: "Your team" })
    expect(rule).toBeTruthy()
    expect(follows(heading, search)).toBe(true)
    expect(follows(search, results)).toBe(true)
    expect(follows(results, rule!)).toBe(true)
    expect(follows(rule!, team)).toBe(true)
  })

  it("lists a saved teammate before the token owner with a disabled Me control", async () => {
    render(() => SettingsPanel(roster({ initial: [paul] })))
    const remove = await screen.findByRole("button", { name: "Remove Paul" })
    const meButton = screen.getByRole("button", { name: "Me" })
    expect(meButton).toHaveProperty("disabled", true)
    const row = meButton.closest("li")
    expect(row?.textContent).toContain(alwaysIncludedNote)
    expect(row?.contains(screen.getByText("Casey"))).toBe(true)
    expect(follows(remove, meButton)).toBe(true)
    fireEvent.click(meButton)
    expect(screen.getByRole("button", { name: "Me" })).toBeTruthy()
    expect(screen.getByRole("button", { name: "Remove Paul" })).toBeTruthy()
  })

  it("shows only the known token owner as the last Your team row when nothing is saved", async () => {
    render(() => SettingsPanel(roster({})))
    const meButton = await screen.findByRole("button", { name: "Me" })
    const rows = document.querySelectorAll(".settings-team li")
    const row = meButton.closest("li")
    expect(rows).toHaveLength(1)
    expect(row?.textContent).toContain("Casey")
    expect(row).toBe(document.querySelector(".settings-team li:last-child"))
  })

  it("shows Me as the row name when the display name is empty", async () => {
    render(() => SettingsPanel(roster({ me: { id: "user-me", displayName: "" } })))
    const meButton = await screen.findByRole("button", { name: "Me" })
    expect(meButton.closest("li")?.querySelector(".name")?.textContent).toBe("Me")
  })

  it("keeps saved rows when search fails", async () => {
    render(() =>
      SettingsPanel(
        roster({
          initial: [paul],
          search: async () => ({ ok: false, message: "Could not read identities." }),
        }),
      ),
    )
    expect(await screen.findByText("Paul")).toBeTruthy()
    fireEvent.input(screen.getByRole("searchbox", { name: "Search people" }), { target: { value: "zz" } })
    expect((await screen.findByRole("alert")).textContent).toBe("Could not read identities.")
    expect(screen.getByText("Paul")).toBeTruthy()
    expect(screen.getByRole("button", { name: "Remove Paul" })).toBeTruthy()
  })

  it("shows an error when the saved roster cannot be read", async () => {
    render(() =>
      SettingsPanel(
        roster({
          listTeam: async () => ({
            ok: true,
            value: { teammates: [], me: casey, rosterError: "Could not read the team roster." },
          }),
        }),
      ),
    )
    const alert = await screen.findByRole("alert")
    expect(alert.textContent).toBe("Could not read the team roster.")
    expect(alert.classList.contains("banner")).toBe(true)
    expect(alert.closest(".settings")).toBeTruthy()
    expect(screen.getByRole("button", { name: "Me" })).toBeTruthy()
  })

  it("shows an identity error and no Me button when connectionData fails", async () => {
    render(() =>
      SettingsPanel(
        roster({
          listTeam: async () => ({
            ok: true,
            value: { teammates: [], me: null, identityError: "Azure DevOps request failed (500)." },
          }),
        }),
      ),
    )
    expect((await screen.findByRole("alert")).textContent).toBe("Azure DevOps request failed (500).")
    expect(screen.queryByRole("button", { name: "Me" })).toBeNull()
  })

  it("shows an error when a teammate cannot be saved", async () => {
    render(() =>
      SettingsPanel(
        roster({
          addTeammate: async () => ({ ok: false, message: "Could not save that teammate." }),
        }),
      ),
    )
    fireEvent.input(await screen.findByRole("searchbox", { name: "Search people" }), { target: { value: "pa" } })
    fireEvent.click(await screen.findByRole("button", { name: "Paul" }))
    expect((await screen.findByRole("alert")).textContent).toBe("Could not save that teammate.")
    expect(screen.queryByRole("button", { name: "Remove Paul" })).toBeNull()
  })

  it("shows an error when a teammate cannot be removed", async () => {
    render(() =>
      SettingsPanel(
        roster({
          initial: [paul],
          removeTeammate: async () => ({ ok: false, message: "Could not remove that teammate." }),
        }),
      ),
    )
    fireEvent.click(await screen.findByRole("button", { name: "Remove Paul" }))
    expect((await screen.findByRole("alert")).textContent).toBe("Could not remove that teammate.")
    expect(screen.getByRole("button", { name: "Remove Paul" })).toBeTruthy()
  })

  it("ignores a search that finishes after the query is too short", async () => {
    let release: ((result: Result<RosterPerson[]>) => void) | undefined
    render(() =>
      SettingsPanel(
        roster({
          search: (query) => {
            if (query !== "pa") return Promise.resolve({ ok: true, value: [] })
            return new Promise((resolve) => {
              release = resolve
            })
          },
        }),
      ),
    )
    const box = await screen.findByRole("searchbox", { name: "Search people" })
    fireEvent.input(box, { target: { value: "pa" } })
    fireEvent.input(box, { target: { value: "p" } })
    release?.({ ok: true, value: [paul] })
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(screen.queryByRole("button", { name: "Paul" })).toBeNull()
    expect(screen.queryByRole("alert")).toBeNull()
  })

  it("shows prefix hits from searchPeople without client-side filtering", async () => {
    const madison: RosterPerson = { id: "person-madison", displayName: "Smith, Madison" }
    const calvin: RosterPerson = { id: "person-calvin", displayName: "Calvin Hart" }
    const caleb: RosterPerson = { id: "person-caleb", displayName: "Caleb Ortiz" }
    const queries: string[] = []
    render(() =>
      SettingsPanel(
        roster({
          search: async (query) => {
            queries.push(query)
            if (query === "mad") return { ok: true, value: [madison] }
            if (query === "Cal") return { ok: true, value: [calvin, caleb] }
            return { ok: true, value: [] }
          },
        }),
      ),
    )
    const box = await screen.findByRole("searchbox", { name: "Search people" })
    fireEvent.input(box, { target: { value: "mad" } })
    expect(await screen.findByRole("button", { name: "Smith, Madison" })).toBeTruthy()
    fireEvent.input(box, { target: { value: "Cal" } })
    expect(await screen.findByRole("button", { name: "Calvin Hart" })).toBeTruthy()
    expect(screen.getByRole("button", { name: "Caleb Ortiz" })).toBeTruthy()
    expect(screen.queryByRole("button", { name: "Smith, Madison" })).toBeNull()
    expect(queries).toEqual(["mad", "Cal"])
  })

  it("does not search for one character", async () => {
    let calls = 0
    render(() =>
      SettingsPanel(
        roster({
          search: async () => {
            calls += 1
            return { ok: true, value: [paul] }
          },
        }),
      ),
    )
    fireEvent.input(await screen.findByRole("searchbox", { name: "Search people" }), { target: { value: "p" } })
    expect(calls).toBe(0)
    expect(screen.queryByRole("button", { name: /Paul/ })).toBeNull()
  })
})
