import { For, Show, createSignal, onMount, type JSX } from "solid-js"
import { AuthorAvatar } from "./author-avatar"
import { initials, type Result } from "~/modules/board-policy/board-policy"

export const alwaysIncludedNote = "You are always included on your own team."

export type RosterPerson = {
  id: string
  displayName: string
  imageUrl?: string
}

export type TeamListValue = {
  teammates: RosterPerson[]
  me: RosterPerson | null
  rosterError?: string
  identityError?: string
}

export type ProjectRow = {
  id: string
  name: string
  imageUrl?: string
}

export type SettingsPanelProps = {
  listTeam: () => Promise<Result<TeamListValue>>
  searchPeople: (query: string) => Promise<Result<RosterPerson[]>>
  addTeammate: (person: RosterPerson) => Promise<Result<RosterPerson[]>>
  removeTeammate: (id: string) => Promise<Result<RosterPerson[]>>
  listProjects: () => Promise<Result<ProjectRow[]>>
  searchProjects: (query: string) => Promise<Result<ProjectRow[]>>
  addProject: (project: ProjectRow) => Promise<Result<ProjectRow[]>>
  removeProject: (id: string) => Promise<Result<ProjectRow[]>>
}

function personName(person: RosterPerson): string {
  return person.displayName.trim() || "Me"
}

function SearchIcon(): JSX.Element {
  return (
    <svg class="settings-search-icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        fill="currentColor"
        d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14"
      />
    </svg>
  )
}

export function SettingsPanel(props: SettingsPanelProps): JSX.Element {
  const [query, setQuery] = createSignal("")
  const [results, setResults] = createSignal<RosterPerson[]>([])
  const [saved, setSaved] = createSignal<RosterPerson[]>([])
  const [me, setMe] = createSignal<RosterPerson | null>(null)
  const [searchError, setSearchError] = createSignal<string | undefined>()
  const [rosterError, setRosterError] = createSignal<string | undefined>()
  const [identityError, setIdentityError] = createSignal<string | undefined>()
  const [projectQuery, setProjectQuery] = createSignal("")
  const [projectResults, setProjectResults] = createSignal<ProjectRow[]>([])
  const [projects, setProjects] = createSignal<ProjectRow[]>([])
  const [projectSearchError, setProjectSearchError] = createSignal<string | undefined>()
  const [projectRosterError, setProjectRosterError] = createSignal<string | undefined>()
  let searchGeneration = 0
  let projectSearchGeneration = 0

  async function loadSaved() {
    const listed = await props.listTeam()
    if (!listed.ok) {
      setRosterError(listed.message)
      setIdentityError(undefined)
      setSaved([])
      setMe(null)
      return
    }
    setRosterError(listed.value.rosterError)
    setIdentityError(listed.value.identityError)
    setSaved(listed.value.teammates)
    setMe(listed.value.me)
  }

  async function loadProjects() {
    const listed = await props.listProjects()
    if (!listed.ok) {
      setProjectRosterError(listed.message)
      setProjects([])
      return
    }
    setProjectRosterError(undefined)
    setProjects(listed.value)
  }

  onMount(() => {
    void loadSaved()
    void loadProjects()
  })

  async function onQueryInput(value: string) {
    setQuery(value)
    const trimmed = value.trim()
    const generation = ++searchGeneration
    if (trimmed.length < 2) {
      setResults([])
      setSearchError(undefined)
      return
    }
    const found = await props.searchPeople(trimmed)
    if (generation !== searchGeneration) return
    if (!found.ok) {
      setSearchError(found.message)
      setResults([])
      return
    }
    setSearchError(undefined)
    setResults(found.value)
  }

  async function applyList(result: Result<RosterPerson[]> | Promise<Result<RosterPerson[]>>) {
    const next = await result
    if (!next.ok) {
      setRosterError(next.message)
      return
    }
    setRosterError(undefined)
    setSaved(next.value)
  }

  function visibleResults(): RosterPerson[] {
    const ids = new Set(saved().map((person) => person.id))
    const self = me()
    if (self) ids.add(self.id)
    return results().filter((person) => !ids.has(person.id))
  }

  async function onProjectQueryInput(value: string) {
    setProjectQuery(value)
    const trimmed = value.trim()
    const generation = ++projectSearchGeneration
    if (trimmed.length < 2) {
      setProjectResults([])
      setProjectSearchError(undefined)
      return
    }
    const found = await props.searchProjects(trimmed)
    if (generation !== projectSearchGeneration) return
    if (!found.ok) {
      setProjectSearchError(found.message)
      setProjectResults([])
      return
    }
    setProjectSearchError(undefined)
    setProjectResults(found.value)
    const saved = await props.listProjects()
    if (generation !== projectSearchGeneration) return
    if (!saved.ok) return
    setProjects(saved.value)
  }

  async function applyProjects(result: Result<ProjectRow[]> | Promise<Result<ProjectRow[]>>) {
    const next = await result
    if (!next.ok) {
      setProjectRosterError(next.message)
      return
    }
    setProjectRosterError(undefined)
    setProjects(next.value)
  }

  function visibleProjectResults(): ProjectRow[] {
    const ids = new Set(projects().map((project) => project.id))
    return projectResults().filter((project) => !ids.has(project.id))
  }

  async function choosePerson(person: RosterPerson) {
    await applyList(props.addTeammate(person))
  }

  async function chooseProject(project: ProjectRow) {
    await applyProjects(props.addProject(project))
  }

  return (
    <div class="settings od-stack">
      <h3 class="settings-heading">Manage your team</h3>
      <section class="settings-search-section od-stack">
        <div class="settings-search-field">
          <SearchIcon />
          <input
            class="settings-search"
            type="search"
            aria-label="Search people"
            value={query()}
            onInput={(event) => void onQueryInput(event.currentTarget.value)}
          />
        </div>
        <Show when={searchError()}>
          {(message) => (
            <p class="banner" role="alert">
              {message()}
            </p>
          )}
        </Show>
        <Show when={rosterError()}>
          {(message) => (
            <p class="banner" role="alert">
              {message()}
            </p>
          )}
        </Show>
        <Show when={identityError()}>
          {(message) => (
            <p class="banner" role="alert">
              {message()}
            </p>
          )}
        </Show>
        <Show when={visibleResults().length > 0}>
          <ul class="settings-list">
            <For each={visibleResults()}>
              {(person) => (
                <li>
                  <button type="button" class="settings-person" onClick={() => void choosePerson(person)}>
                    <AuthorAvatar name={person.displayName} initials={initials(person.displayName)} imageUrl={person.imageUrl} />
                    <span class="name">{person.displayName}</span>
                  </button>
                </li>
              )}
            </For>
          </ul>
        </Show>
      </section>
      <hr />
      <section class="settings-team od-stack">
        <h3>Your team</h3>
        <ul class="settings-list">
          <For each={saved()}>
            {(person) => (
              <li class="settings-person">
                <AuthorAvatar name={person.displayName} initials={initials(person.displayName)} imageUrl={person.imageUrl} />
                <span class="name">{person.displayName}</span>
                <button
                  type="button"
                  class="close"
                  aria-label={`Remove ${person.displayName}`}
                  onClick={() => void applyList(props.removeTeammate(person.id))}
                >
                  Remove
                </button>
              </li>
            )}
          </For>
          <Show when={me()}>
            {(person) => (
              <li class="settings-person">
                <AuthorAvatar name={personName(person())} initials={initials(personName(person()))} imageUrl={person().imageUrl} />
                <div class="settings-me-copy od-stack">
                  <span class="name">{personName(person())}</span>
                  <p class="settings-me-note">{alwaysIncludedNote}</p>
                </div>
                <button type="button" class="settings-me" disabled>
                  Me
                </button>
              </li>
            )}
          </Show>
        </ul>
      </section>
      <hr />
      <h3 class="settings-heading">Manage my projects</h3>
      <section class="settings-search-section od-stack">
        <div class="settings-search-field">
          <SearchIcon />
          <input
            class="settings-search"
            type="search"
            aria-label="Search projects"
            value={projectQuery()}
            onInput={(event) => void onProjectQueryInput(event.currentTarget.value)}
          />
        </div>
        <Show when={projectSearchError()}>
          {(message) => (
            <p class="banner" role="alert">
              {message()}
            </p>
          )}
        </Show>
        <Show when={projectRosterError()}>
          {(message) => (
            <p class="banner" role="alert">
              {message()}
            </p>
          )}
        </Show>
        <Show when={visibleProjectResults().length > 0}>
          <ul class="settings-list">
            <For each={visibleProjectResults()}>
              {(project) => (
                <li>
                  <button type="button" class="settings-person" onClick={() => void chooseProject(project)}>
                    <AuthorAvatar name={project.name} initials={initials(project.name)} imageUrl={project.imageUrl} />
                    <span class="name">{project.name}</span>
                  </button>
                </li>
              )}
            </For>
          </ul>
        </Show>
      </section>
      <hr />
      <section class="settings-team od-stack">
        <h3>Your projects</h3>
        <ul class="settings-list">
          <For each={projects()}>
            {(project) => (
              <li class="settings-person">
                <AuthorAvatar name={project.name} initials={initials(project.name)} imageUrl={project.imageUrl} />
                <span class="name">{project.name}</span>
                <button
                  type="button"
                  class="close"
                  aria-label={`Remove ${project.name}`}
                  onClick={() => void applyProjects(props.removeProject(project.id))}
                >
                  Remove
                </button>
              </li>
            )}
          </For>
        </ul>
      </section>
    </div>
  )
}
