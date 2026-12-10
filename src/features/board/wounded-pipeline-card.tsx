import type { JSX } from "solid-js"
import { Show } from "solid-js"
import type { WoundedPipelineCard as WoundedPipelineCardModel } from "~/modules/board-policy/board-policy"

export function WoundedPipelineCard(props: { card: WoundedPipelineCardModel }): JSX.Element {
  function openRun(event: MouseEvent | KeyboardEvent) {
    if ("key" in event && event.key !== "Enter" && event.key !== " ") return
    if ("key" in event) event.preventDefault()
    window.open(props.card.adoUrl, "_blank", "noopener")
  }

  return (
    <article class="card" tabindex="0" onClick={openRun} onKeyDown={openRun}>
      <h2 class="title">{props.card.name}</h2>
      <div class="facts">
        <p class="factline">
          <span class="pair">
            <strong>Project</strong> {props.card.project}
          </span>
        </p>
        <p class="factline">
          <span class="pair">
            <strong>Run</strong> {props.card.runNumber}
          </span>
        </p>
        <p class="factline">
          <span class="pair">
            <strong>Finished</strong> {props.card.finishTime}
          </span>
        </p>
        <Show when={props.card.folder}>
          {(folder) => (
            <p class="factline">
              <span class="pair">
                <strong>Folder</strong> {folder()}
              </span>
            </p>
          )}
        </Show>
      </div>
    </article>
  )
}
