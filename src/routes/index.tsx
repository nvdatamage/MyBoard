import { createFileRoute } from "@tanstack/solid-router"
import { useServerFn } from "@tanstack/solid-start"
import { BoardPage } from "~/features/board/board-page"
import {
  addProjectFn,
  addTeammateFn,
  listProjectsFn,
  listTeamFn,
  loadCodeFn,
  loadPullRequestsFn,
  loadThreadsFn,
  loadWoundedPipelinesFn,
  removeProjectFn,
  removeTeammateFn,
  replyThreadFn,
  resolveThreadFn,
  searchPeopleFn,
  searchProjectsFn,
} from "~/features/board/board-functions"

function IndexPage() {
  const loadPullRequests = useServerFn(loadPullRequestsFn)
  const loadThreads = useServerFn(loadThreadsFn)
  const loadWoundedPipelines = useServerFn(loadWoundedPipelinesFn)
  const loadCode = useServerFn(loadCodeFn)
  const listTeam = useServerFn(listTeamFn)
  const searchPeople = useServerFn(searchPeopleFn)
  const addTeammate = useServerFn(addTeammateFn)
  const removeTeammate = useServerFn(removeTeammateFn)
  const listProjects = useServerFn(listProjectsFn)
  const searchProjects = useServerFn(searchProjectsFn)
  const addProject = useServerFn(addProjectFn)
  const removeProject = useServerFn(removeProjectFn)
  const replyToThread = useServerFn(replyThreadFn)
  const resolveThread = useServerFn(resolveThreadFn)
  return (
    <BoardPage
      loadPullRequests={(scope, includeTagged) => loadPullRequests({ data: { scope, includeTagged } })}
      loadThreads={(input) => loadThreads({ data: input })}
      loadWoundedPipelines={() => loadWoundedPipelines()}
      loadCode={(input) => loadCode({ data: input })}
      replyToThread={(input) => replyToThread({ data: input })}
      resolveThread={(input) => resolveThread({ data: input })}
      listTeam={() => listTeam()}
      searchPeople={(query) => searchPeople({ data: { query } })}
      addTeammate={(person) => addTeammate({ data: person })}
      removeTeammate={(id) => removeTeammate({ data: { id } })}
      listProjects={() => listProjects()}
      searchProjects={(query) => searchProjects({ data: { query } })}
      addProject={(project) => addProject({ data: project })}
      removeProject={(id) => removeProject({ data: { id } })}
    />
  )
}

export const Route = createFileRoute("/")({
  component: IndexPage,
})
