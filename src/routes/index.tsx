import { createFileRoute } from "@tanstack/solid-router"
import { useServerFn } from "@tanstack/solid-start"
import { BoardPage } from "~/features/board/board-page"
import {
  addTeammateFn,
  listTeamFn,
  loadCodeFn,
  loadPullRequestsFn,
  loadThreadsFn,
  removeTeammateFn,
  replyThreadFn,
  resolveThreadFn,
  searchPeopleFn,
} from "~/features/board/board-functions"

function IndexPage() {
  const loadPullRequests = useServerFn(loadPullRequestsFn)
  const loadThreads = useServerFn(loadThreadsFn)
  const loadCode = useServerFn(loadCodeFn)
  const listTeam = useServerFn(listTeamFn)
  const searchPeople = useServerFn(searchPeopleFn)
  const addTeammate = useServerFn(addTeammateFn)
  const removeTeammate = useServerFn(removeTeammateFn)
  const replyToThread = useServerFn(replyThreadFn)
  const resolveThread = useServerFn(resolveThreadFn)
  return (
    <BoardPage
      loadPullRequests={(scope, includeTagged) => loadPullRequests({ data: { scope, includeTagged } })}
      loadThreads={(input) => loadThreads({ data: input })}
      loadCode={(input) => loadCode({ data: input })}
      replyToThread={(input) => replyToThread({ data: input })}
      resolveThread={(input) => resolveThread({ data: input })}
      listTeam={() => listTeam()}
      searchPeople={(query) => searchPeople({ data: { query } })}
      addTeammate={(person) => addTeammate({ data: person })}
      removeTeammate={(id) => removeTeammate({ data: { id } })}
    />
  )
}

export const Route = createFileRoute("/")({
  component: IndexPage,
})
