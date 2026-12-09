import type { JSX } from "solid-js"
import { Show } from "solid-js"
import { AuthorAvatar } from "./author-avatar"
import { CopyAgentMetadata } from "./copy-agent-metadata"
import { RichPreview } from "./rich-preview"
import { WorkItems } from "./work-items"
import { agentMetadata, type AgentMetadataTab, type CommentCard as CommentCardModel } from "~/modules/board-policy/board-policy"

export function CommentCard(props: { card: CommentCardModel; tab: AgentMetadataTab; onOpen: () => void }): JSX.Element {
  function openUnlessLink(event: MouseEvent | KeyboardEvent) {
    const target = event.target
    if (target instanceof Element && target.closest("a, .copy-meta")) return
    if ("key" in event && event.key !== "Enter" && event.key !== " ") return
    if ("key" in event) event.preventDefault()
    props.onOpen()
  }

  return (
    <article class="card" tabindex="0" onClick={openUnlessLink} onKeyDown={openUnlessLink}>
      <div class="facts">
        <p class="factline">
          <span class="pair">
            <strong>PR</strong> {props.card.pullRequestId}
          </span>
          <span class="pair">
            <strong>Thread</strong> {props.card.threadId}
          </span>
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
      <WorkItems workItems={props.card.workItems} />
      <div class="who">
        <AuthorAvatar
          name={props.card.comment.authorName}
          initials={props.card.comment.initials}
          imageUrl={props.card.comment.imageUrl}
        />
        <div class="who-meta">
          <p class="name">{props.card.comment.authorName}</p>
          <p class="time od-nowrap">{props.card.comment.publishedAt}</p>
        </div>
      </div>
      <RichPreview body={props.card.comment.text} clamp />
      <a href={props.card.adoUrl} target="_blank" rel="noopener">
        Open this comment in Azure DevOps
      </a>
    </article>
  )
}
