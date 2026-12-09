import type { JSX } from "solid-js"
import { Show } from "solid-js"
import { AuthorAvatar } from "./author-avatar"
import { CopyAgentMetadata } from "./copy-agent-metadata"
import { RichPreview } from "./rich-preview"
import { WorkItems } from "./work-items"
import {
  agentMetadata,
  type AgentMetadataTab,
  type PullRequestCard as PullRequestCardModel,
} from "~/modules/board-policy/board-policy"

export function PullRequestCard(props: { card: PullRequestCardModel; tab: AgentMetadataTab }): JSX.Element {
  function openUnlessLink(event: MouseEvent | KeyboardEvent) {
    const target = event.target
    if (target instanceof Element && target.closest("a, .copy-meta, .merge-conflicts")) return
    if ("key" in event && event.key !== "Enter" && event.key !== " ") return
    if ("key" in event) event.preventDefault()
    window.open(props.card.adoUrl, "_blank", "noopener")
  }

  return (
    <article class="card" tabindex="0" onClick={openUnlessLink} onKeyDown={openUnlessLink}>
      <div class="facts">
        <p class="factline">
          <span class="pair">
            <strong>PR</strong> {props.card.pullRequestId}
          </span>
          <Show when={props.card.isDraft}>
            <span class="draft">Draft</span>
          </Show>
          <CopyAgentMetadata text={agentMetadata(props.card, props.tab)} />
        </p>
        <p class="factline">
          <span class="pair">
            <strong>Project</strong> {props.card.project}
          </span>
          <Show when={props.card.repository}>
            {(repository) => (
              <span class="pair">
                <strong>Repository</strong> {repository()}
              </span>
            )}
          </Show>
        </p>
      </div>
      <h2 class="title">{props.card.title}</h2>
      <Show when={props.card.description.trim()}>
        {(description) => <RichPreview body={description()} clamp />}
      </Show>
      <WorkItems workItems={props.card.workItems} />
      <Show when={props.card.author || props.card.hasMergeConflicts}>
        <div class="who who-footer">
          <Show when={props.card.author}>
            {(author) => (
              <>
                <AuthorAvatar name={author().name} initials={author().initials} imageUrl={author().imageUrl} />
                <div class="who-meta">
                  <p class="name">{author().name}</p>
                </div>
              </>
            )}
          </Show>
          <Show when={props.card.hasMergeConflicts}>
            <p class="merge-conflicts">
              <span class="merge-conflicts-mark">!</span> *Has merge conflicts
            </p>
          </Show>
        </div>
      </Show>
    </article>
  )
}
