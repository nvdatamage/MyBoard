import { For, Show, createEffect, createSignal, type JSX } from "solid-js"
import { AuthorAvatar } from "./author-avatar"
import { RichPreview } from "./rich-preview"
import {
  codeSelectionFailedMessage,
  type CodeWindow,
  type CommentCard,
  type DisplayComment,
} from "~/modules/board-policy/board-policy"

export function CommentDialog(props: {
  card: CommentCard | null
  code?: CodeWindow
  codeFailed: boolean
  codeFirst: boolean
  writing: boolean
  onClose: () => void
  onReply: (content: string) => void
  onResolve: () => void
}): JSX.Element {
  let dialog: HTMLDialogElement | undefined
  const [draft, setDraft] = createSignal("")

  createEffect(() => {
    const open = props.card
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  })

  createEffect(() => {
    const card = props.card
    if (!card) return
    void card.key
    void card.conversation.length
    setDraft("")
  })

  function onDialogClick(event: MouseEvent) {
    if (event.target === dialog) props.onClose()
  }

  return (
    <dialog
      class="modal"
      ref={(element) => {
        dialog = element
      }}
      aria-labelledby="comment-dialog-title"
      onClose={() => props.onClose()}
      onClick={onDialogClick}
    >
      <Show when={props.card}>
        {(card) => (
          <div class="modal-body od-stack">
            <div class="od-row">
              <h2 class="title od-fill" id="comment-dialog-title" tabindex="-1">
                Thread {card().threadId} on PR {card().pullRequestId}
              </h2>
              <button
                type="button"
                class="close od-touch od-fixed"
                disabled={props.writing}
                onClick={() => props.onResolve()}
              >
                Resolve
              </button>
              <button type="button" class="close od-touch od-fixed" onClick={() => props.onClose()}>
                Close
              </button>
            </div>
            <Show when={props.codeFirst}>
              <CodeBlock card={card()} code={props.code} codeFailed={props.codeFailed} />
            </Show>
            <Conversation comments={card().conversation} />
            <textarea
              class="reply"
              aria-label="Reply"
              placeholder="Start typing..."
              value={draft()}
              onInput={(event) => setDraft(event.currentTarget.value)}
            />
            <button
              type="button"
              class="close od-touch od-fixed"
              disabled={props.writing}
              onClick={() => {
                if (props.writing) return
                const text = draft().trim()
                if (!text) return
                props.onReply(text)
              }}
            >
              Reply
            </button>
            <Show when={!props.codeFirst}>
              <CodeBlock card={card()} code={props.code} codeFailed={props.codeFailed} />
            </Show>
            <a href={card().adoUrl} target="_blank" rel="noopener">
              Open this comment in Azure DevOps
            </a>
          </div>
        )}
      </Show>
    </dialog>
  )
}

function Conversation(props: { comments: DisplayComment[] }): JSX.Element {
  return (
    <For each={props.comments}>
      {(comment) => (
        <>
          <div class="od-row-top person">
            <AuthorAvatar name={comment.authorName} initials={comment.initials} imageUrl={comment.imageUrl} />
            <div class="od-field tight od-fill">
              <p class="name">{comment.authorName}</p>
              <p class="time od-nowrap">{comment.publishedAt}</p>
            </div>
          </div>
          <RichPreview body={comment.text} />
        </>
      )}
    </For>
  )
}

function CodeBlock(props: { card: CommentCard; code?: CodeWindow; codeFailed: boolean }): JSX.Element {
  return (
    <Show when={props.card.fileRange}>
      <Show
        when={props.code}
        fallback={
          <Show when={props.codeFailed}>
            <p class="note">{codeSelectionFailedMessage}</p>
          </Show>
        }
      >
        {(code) => (
          <>
            <p class="path">{code().path}</p>
            <p class="note">Commented lines are highlighted.</p>
            <pre class="code">
              <code>
                <For each={code().lines}>
                  {(line) => <span class={line.highlighted ? "hit" : undefined}>{line.text}</span>}
                </For>
              </code>
            </pre>
            <Show when={code().truncated}>
              <p class="note">The rest was cut.</p>
            </Show>
          </>
        )}
      </Show>
    </Show>
  )
}
