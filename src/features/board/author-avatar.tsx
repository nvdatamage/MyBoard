import { Show, createSignal, type JSX } from "solid-js"

export function AuthorAvatar(props: { name: string; initials: string; imageUrl?: string }): JSX.Element {
  const [failed, setFailed] = createSignal(false)
  return (
    <div class="avatar" aria-hidden="true">
      <Show when={props.imageUrl && !failed()} fallback={props.initials}>
        <img
          src={props.imageUrl}
          alt=""
          onError={() => setFailed(true)}
        />
      </Show>
    </div>
  )
}
