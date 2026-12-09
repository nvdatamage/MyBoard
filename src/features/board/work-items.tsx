import { For, Show, type JSX } from "solid-js"
import { displayedWorkItems, type WorkItem } from "~/modules/board-policy/board-policy"

export function WorkItems(props: { workItems: WorkItem[] }): JSX.Element {
  const shown = () => displayedWorkItems(props.workItems)
  return (
    <Show
      when={props.workItems.length > 0}
      fallback={
        <div class="work work-empty">
          <p class="work-label">Work</p>
          <p class="work-name">No linked work items</p>
        </div>
      }
    >
      <div class="work">
        <For each={shown().items}>
          {(item) => (
            <>
              <p class="work-label">Work</p>
              <p class="work-id od-nowrap">
                {item.type} {item.id}
              </p>
              <p class="work-name">{item.title}</p>
            </>
          )}
        </For>
        <Show when={shown().hiddenCount > 0}>
          <p class="work-more">...{shown().hiddenCount} more</p>
        </Show>
      </div>
    </Show>
  )
}
