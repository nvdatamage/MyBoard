import { readFileSync } from "node:fs"
import { join } from "node:path"
import { fireEvent, render, screen, waitFor } from "@solidjs/testing-library"
import { describe, expect, it } from "vitest"
import { SettingsPanel, alwaysIncludedNote, type ProjectRow, type RosterPerson, type TeamListValue } from "./settings-panel"
import type { Result } from "~/modules/board-policy/board-policy"

const paul: RosterPerson = {
  id: "person-paul",
  displayName: "Paul",
  imageUrl: "/api/avatar?url=https%3A%2F%2Fdev.azure.com%2Fexample%2F_api%2F_common%2FidentityImage%3Fid%3Dperson-paul",
}

const casey: RosterPerson = { id: "user-me", displayName: "Casey" }
const alpha: ProjectRow = { id: "proj-alpha", name: "Alpha" }
const beta: ProjectRow = { id: "proj-beta", name: "Beta" }

function roster(options: {
  currentUserId?: string
  me?: RosterPerson | null
  search?: (query: string) => Promise<Result<RosterPerson[]>>
  initial?: RosterPerson[]
  listTeam?: () => Promise<Result<TeamListValue>>
  addTeammate?: (person: RosterPerson) => Promise<Result<RosterPerson[]>>
  removeTeammate?: (id: string) => Promise<Result<RosterPerson[]>>
  projects?: ProjectRow[]
  searchProjects?: (query: string) => Promise<Result<ProjectRow[]>>
  listProjects?: () => Promise<Result<ProjectRow[]>>
  addProject?: (project: ProjectRow) => Promise<Result<ProjectRow[]>>
  removeProject?: (id: string) => Promise<Result<ProjectRow[]>>
}) {
  const currentUserId = options.currentUserId ?? "user-me"
  const me = options.me === undefined ? casey : options.me
  let saved = [...(options.initial ?? [])]
  let savedProjects = [...(options.projects ?? [])]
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
    listProjects:
      options.listProjects ??
      (async () => ({
        ok: true as const,
        value: [...savedProjects],
      })),
    searchProjects:
      options.searchProjects ??
      (async () => ({
        ok: true as const,
        value: [beta],
      })),
    addProject:
      options.addProject ??
      (async (project: ProjectRow) => {
        savedProjects = savedProjects.some((row) => row.id === project.id)
          ? savedProjects.map((row) => (row.id === project.id ? project : row))
          : [...savedProjects, project]
        return { ok: true as const, value: [...savedProjects] }
      }),
    removeProject:
      options.removeProject ??
      (async (id: string) => {
        savedProjects = savedProjects.filter((row) => row.id !== id)
        return { ok: true as const, value: [...savedProjects] }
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

  it("places Manage my projects after Your team and keeps Manage your team first", async () => {
    render(() =>
      SettingsPanel(
        roster({
          initial: [paul],
          projects: [alpha],
          search: async () => ({ ok: true, value: [{ id: "person-quinn", displayName: "Quinn" }] }),
          searchProjects: async () => ({ ok: true, value: [beta, alpha] }),
        }),
      ),
    )
    const teamHeading = await screen.findByRole("heading", { name: "Manage your team" })
    expect(document.querySelector(".settings")?.firstElementChild).toBe(teamHeading)
    const people = screen.getByRole("searchbox", { name: "Search people" })
    const projectsBox = screen.getByRole("searchbox", { name: "Search projects" })
    expect(projectsBox.closest(".settings-search-field")?.querySelector("svg")).toBeTruthy()
    fireEvent.input(people, { target: { value: "pa" } })
    fireEvent.input(projectsBox, { target: { value: "be" } })
    const personResult = await screen.findByRole("button", { name: "Quinn" })
    const projectResult = await screen.findByRole("button", { name: "Beta" })
    const yourTeam = screen.getByRole("heading", { name: "Your team" })
    const manageProjects = screen.getByRole("heading", { name: "Manage my projects" })
    const yourProjects = screen.getByRole("heading", { name: "Your projects" })
    expect(manageProjects.classList.contains("settings-heading")).toBe(true)
    expect(follows(teamHeading, people)).toBe(true)
    expect(follows(people, personResult)).toBe(true)
    expect(follows(personResult, yourTeam)).toBe(true)
    expect(follows(yourTeam, manageProjects)).toBe(true)
    expect(follows(manageProjects, projectsBox)).toBe(true)
    expect(follows(projectsBox, projectResult)).toBe(true)
    expect(follows(projectResult, yourProjects)).toBe(true)
    const rules = [...document.querySelectorAll(".settings hr")]
    expect(rules.length).toBeGreaterThanOrEqual(3)
    expect(follows(personResult, rules[0]!)).toBe(true)
    expect(follows(rules[0]!, yourTeam)).toBe(true)
    expect(follows(yourTeam, rules[1]!)).toBe(true)
    expect(follows(rules[1]!, manageProjects)).toBe(true)
    expect(follows(projectResult, rules[2]!)).toBe(true)
    expect(follows(rules[2]!, yourProjects)).toBe(true)
    const savedProject = screen.getByRole("button", { name: "Remove Alpha" }).closest("li")
    const savedPerson = screen.getByRole("button", { name: "Remove Paul" }).closest("li")
    expect(savedProject?.className).toBe(savedPerson?.className)
    expect(savedProject?.querySelector(".avatar")?.textContent).toBe("AL")
    expect(savedProject?.querySelector("img")).toBeNull()
    expect(yourProjects.closest("section")?.textContent).not.toMatch(/\bMe\b/)
    expect(screen.getByRole("button", { name: "Me" })).toBeTruthy()
    expect(screen.queryByRole("button", { name: "Alpha" })).toBeNull()
  })

  it("adds a project from search and removes that project", async () => {
    render(() => SettingsPanel(roster({})))
    fireEvent.input(await screen.findByRole("searchbox", { name: "Search projects" }), { target: { value: "be" } })
    fireEvent.click(await screen.findByRole("button", { name: "Beta" }))
    const remove = await screen.findByRole("button", { name: "Remove Beta" })
    expect(remove.closest("li")?.querySelector(".avatar")?.textContent).toBe("BE")
    expect(screen.queryByRole("button", { name: "Beta" })).toBeNull()
    fireEvent.click(remove)
    await waitFor(() => expect(screen.queryByRole("button", { name: "Remove Beta" })).toBeNull())
    expect(screen.getByRole("button", { name: "Beta" })).toBeTruthy()
    expect(screen.getByRole("heading", { name: "Manage your team" })).toBeTruthy()
  })

  it("shows a renamed saved project after search refreshes the roster", async () => {
    let listed = false
    render(() =>
      SettingsPanel(
        roster({
          projects: [alpha],
          listProjects: async () => {
            if (!listed) {
              listed = true
              return { ok: true, value: [alpha] }
            }
            return { ok: true, value: [{ id: alpha.id, name: "Alpha Renamed" }] }
          },
          searchProjects: async () => ({ ok: true, value: [] }),
        }),
      ),
    )
    expect(await screen.findByRole("button", { name: "Remove Alpha" })).toBeTruthy()
    fireEvent.input(screen.getByRole("searchbox", { name: "Search projects" }), { target: { value: "al" } })
    expect(await screen.findByRole("button", { name: "Remove Alpha Renamed" })).toBeTruthy()
    expect(screen.queryByRole("button", { name: "Remove Alpha" })).toBeNull()
  })

  it("does not search projects until two trimmed characters", async () => {
    const queries: string[] = []
    render(() =>
      SettingsPanel(
        roster({
          searchProjects: async (query) => {
            queries.push(query)
            return { ok: true, value: [beta] }
          },
        }),
      ),
    )
    const box = await screen.findByRole("searchbox", { name: "Search projects" })
    fireEvent.input(box, { target: { value: "b" } })
    fireEvent.input(box, { target: { value: "  b " } })
    expect(queries).toEqual([])
    expect(screen.queryByRole("button", { name: "Beta" })).toBeNull()
    fireEvent.input(box, { target: { value: "  be " } })
    expect(await screen.findByRole("button", { name: "Beta" })).toBeTruthy()
    expect(queries).toEqual(["be"])
  })

  it("ignores a project search that finishes after the query is too short", async () => {
    let release: ((result: Result<ProjectRow[]>) => void) | undefined
    render(() =>
      SettingsPanel(
        roster({
          searchProjects: (query) => {
            if (query !== "be") return Promise.resolve({ ok: true, value: [] })
            return new Promise((resolve) => {
              release = resolve
            })
          },
        }),
      ),
    )
    const box = await screen.findByRole("searchbox", { name: "Search projects" })
    fireEvent.input(box, { target: { value: "be" } })
    fireEvent.input(box, { target: { value: "b" } })
    release?.({ ok: true, value: [beta] })
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(screen.queryByRole("button", { name: "Beta" })).toBeNull()
    expect(screen.queryByRole("alert")).toBeNull()
  })

  it("uses the team section classes and initials for a project", async () => {
    render(() =>
      SettingsPanel(
        roster({
          initial: [paul],
          projects: [{ id: "proj-tools", name: "Tools CI" }],
          searchProjects: async () => ({ ok: true, value: [{ id: "proj-ci", name: "CI" }] }),
        }),
      ),
    )
    const people = await screen.findByRole("searchbox", { name: "Search people" })
    const projectsBox = screen.getByRole("searchbox", { name: "Search projects" })
    expect(people.classList.contains("settings-search")).toBe(true)
    expect(projectsBox.classList.contains("settings-search")).toBe(true)
    expect(people.closest("section")?.classList.contains("settings-search-section")).toBe(true)
    expect(projectsBox.closest("section")?.classList.contains("settings-search-section")).toBe(true)
    fireEvent.input(projectsBox, { target: { value: "ci" } })
    const result = await screen.findByRole("button", { name: "CI" })
    expect(result.classList.contains("settings-person")).toBe(true)
    expect(result.querySelector(".avatar")?.textContent).toBe("CI")
    expect(result.querySelector(".avatar img")).toBeNull()
    const saved = screen.getByRole("button", { name: "Remove Tools CI" }).closest("li")
    const savedPerson = screen.getByRole("button", { name: "Remove Paul" }).closest("li")
    expect(saved?.className).toBe(savedPerson?.className)
    expect(saved?.querySelector(".avatar")?.textContent).toBe("TC")
    expect(saved?.closest("section")?.classList.contains("settings-team")).toBe(true)
    expect(savedPerson?.closest("section")?.classList.contains("settings-team")).toBe(true)
    expect(screen.getByRole("heading", { name: "Your projects" }).closest("section")?.textContent).not.toMatch(/\bMe\b/)
  })

  it("shows a project logo and falls back to initials when the image fails", async () => {
    const logo = "/api/avatar?url=https%3A%2F%2Fdev.azure.com%2Fexample%2Flogo.png"
    render(() =>
      SettingsPanel(
        roster({
          projects: [
            { id: "proj-tools", name: "Tools CI", imageUrl: logo },
            { id: "proj-plain", name: "Plain" },
          ],
        }),
      ),
    )
    const saved = await screen.findByRole("button", { name: "Remove Tools CI" })
    expect(saved.closest("li")?.querySelector(".avatar img")?.getAttribute("src")).toBe(logo)
    expect(screen.getByRole("button", { name: "Remove Plain" }).closest("li")?.querySelector(".avatar")?.textContent).toBe("PL")
    fireEvent.error(saved.closest("li")!.querySelector(".avatar img")!)
    expect(saved.closest("li")?.querySelector(".avatar")?.textContent).toBe("TC")
    expect(saved.closest("li")?.querySelector(".avatar img")).toBeNull()
  })

  it("keeps Your projects when project search fails", async () => {
    render(() =>
      SettingsPanel(
        roster({
          projects: [alpha],
          searchProjects: async () => ({ ok: false, message: "Could not list projects." }),
        }),
      ),
    )
    expect(await screen.findByRole("button", { name: "Remove Alpha" })).toBeTruthy()
    fireEvent.input(screen.getByRole("searchbox", { name: "Search projects" }), { target: { value: "zz" } })
    expect((await screen.findByRole("alert")).textContent).toBe("Could not list projects.")
    expect(screen.getByRole("button", { name: "Remove Alpha" })).toBeTruthy()
    expect(screen.getByRole("heading", { name: "Manage your team" })).toBeTruthy()
  })

  it("shows an error when saved projects cannot be read", async () => {
    render(() =>
      SettingsPanel(
        roster({
          listProjects: async () => ({ ok: false, message: "Could not read the team roster." }),
        }),
      ),
    )
    expect((await screen.findByRole("alert")).textContent).toBe("Could not read the team roster.")
    expect(screen.queryByRole("heading", { name: "Your projects" })).toBeTruthy()
    expect(screen.queryByRole("button", { name: /Remove/ })).toBeNull()
    expect(screen.getByRole("button", { name: "Me" })).toBeTruthy()
  })

  it("shows an error when a project cannot be saved or removed", async () => {
    const { unmount } = render(() =>
      SettingsPanel(
        roster({
          addProject: async () => ({ ok: false, message: "Could not save that project." }),
        }),
      ),
    )
    fireEvent.input(await screen.findByRole("searchbox", { name: "Search projects" }), { target: { value: "be" } })
    fireEvent.click(await screen.findByRole("button", { name: "Beta" }))
    expect((await screen.findByRole("alert")).textContent).toBe("Could not save that project.")
    expect(screen.queryByRole("button", { name: "Remove Beta" })).toBeNull()
    unmount()

    render(() =>
      SettingsPanel(
        roster({
          projects: [alpha],
          removeProject: async () => ({ ok: false, message: "Could not remove that project." }),
        }),
      ),
    )
    fireEvent.click(await screen.findByRole("button", { name: "Remove Alpha" }))
    expect((await screen.findByRole("alert")).textContent).toBe("Could not remove that project.")
    expect(screen.getByRole("button", { name: "Remove Alpha" })).toBeTruthy()
  })
})
