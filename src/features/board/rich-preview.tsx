import type { JSX } from "solid-js"
import { renderRichText } from "./rich-text"

export function RichPreview(props: { body: string; clamp?: boolean }): JSX.Element {
  return (
    <div
      class={props.clamp ? "rich-preview rich-preview-clamp" : "rich-preview"}
      innerHTML={renderRichText(props.body)}
    />
  )
}
