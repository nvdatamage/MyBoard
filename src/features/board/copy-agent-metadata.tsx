import { Show, createSignal, onCleanup, onMount, type JSX } from "solid-js"

const idleLabel = "Copy Agent Context"
const copiedMs = 2000

export function copyMetaNeedsOwnRow(button: HTMLElement): boolean {
  const factline = button.closest(".factline")
  if (!(factline instanceof HTMLElement)) return false
  const first = factline.firstElementChild
  if (!(first instanceof HTMLElement) || first === button) return false
  const firstBox = first.getBoundingClientRect()
  return button.getBoundingClientRect().top >= firstBox.bottom
}

export function applyCopyMetaOwnRow(button: HTMLElement): boolean {
  button.classList.remove("own-row")
  const needs = copyMetaNeedsOwnRow(button)
  button.classList.toggle("own-row", needs)
  return needs
}

function ClipboardIcon(): JSX.Element {
  return (
    <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
      <rect x="5" y="1.5" width="6" height="3" rx="0.5" fill="none" stroke="currentColor" stroke-width="1.25" />
      <path fill="none" stroke="currentColor" stroke-width="1.25" d="M6.5 3.5h-3v11h9v-11h-3" />
    </svg>
  )
}

function CheckIcon(): JSX.Element {
  return (
    <svg class="copy-check" viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
      <path
        fill="none"
        stroke="#188038"
        stroke-width="1.25"
        stroke-linecap="round"
        stroke-linejoin="round"
        d="M3.5 8.5 6.5 11.5 12.5 4.5"
      />
    </svg>
  )
}

export function CopyAgentMetadata(props: { text: string }): JSX.Element {
  const [label, setLabel] = createSignal(idleLabel)
  const [error, setError] = createSignal("")
  const [ownRow, setOwnRow] = createSignal(false)
  let button: HTMLButtonElement | undefined
  let copiedTimer: ReturnType<typeof setTimeout> | undefined

  function measure() {
    if (!button) return
    setOwnRow(applyCopyMetaOwnRow(button))
  }

  onMount(() => {
    measure()
    const factline = button?.closest(".factline")
    if (!factline || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(() => measure())
    observer.observe(factline)
    onCleanup(() => observer.disconnect())
  })

  onCleanup(() => {
    if (copiedTimer !== undefined) clearTimeout(copiedTimer)
  })

  function stop(event: Event) {
    event.stopPropagation()
  }

  async function copy(event: MouseEvent) {
    event.stopPropagation()
    setError("")
    try {
      const clipboard = navigator.clipboard
      if (!clipboard?.writeText) throw new Error("clipboard")
      await clipboard.writeText(props.text)
      setLabel("Copied")
      if (copiedTimer !== undefined) clearTimeout(copiedTimer)
      copiedTimer = setTimeout(() => {
        copiedTimer = undefined
        setLabel(idleLabel)
      }, copiedMs)
    } catch {
      setLabel(idleLabel)
      setError("Could not copy.")
    }
  }

  return (
    <>
      <button
        ref={(el) => {
          button = el
        }}
        type="button"
        class={ownRow() ? "copy-meta own-row" : "copy-meta"}
        title={label()}
        aria-label={label()}
        onClick={copy}
        onKeyDown={stop}
      >
        <Show when={label() === "Copied"} fallback={<ClipboardIcon />}>
          <CheckIcon />
        </Show>
        {label()}
      </button>
      <Show when={error()}>{(message) => <span class="copy-status" role="status">{message()}</span>}</Show>
    </>
  )
}
