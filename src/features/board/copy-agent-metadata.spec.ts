import { afterEach, describe, expect, it, vi } from "vitest"
import { applyCopyMetaOwnRow } from "./copy-agent-metadata"

function stubTop(element: HTMLElement, top: number, height = 20) {
  vi.spyOn(element, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: top,
    top,
    bottom: top + height,
    left: 0,
    right: 100,
    width: 100,
    height,
    toJSON() {
      return {}
    },
  })
}

function factlineButton() {
  const factline = document.createElement("p")
  factline.className = "factline"
  const first = document.createElement("span")
  first.className = "pair"
  const button = document.createElement("button")
  button.className = "copy-meta"
  factline.append(first, button)
  document.body.append(factline)
  return { factline, first, button }
}

describe("copy agent context fit check", () => {
  afterEach(() => {
    document.body.replaceChildren()
    vi.restoreAllMocks()
  })

  it("gives a button below the fact line's first row the own-row class", () => {
    const { first, button } = factlineButton()
    stubTop(first, 0)
    stubTop(button, 24)
    applyCopyMetaOwnRow(button)
    expect(button.classList.contains("own-row")).toBe(true)
  })

  it("does not give a button on that row the own-row class", () => {
    const { first, button } = factlineButton()
    stubTop(first, 0)
    stubTop(button, 0)
    applyCopyMetaOwnRow(button)
    expect(button.classList.contains("own-row")).toBe(false)
  })

  it("does not treat a shorter copy control aligned on the same row as wrap", () => {
    const { first, button } = factlineButton()
    stubTop(first, 0, 20)
    stubTop(button, 4, 12)
    applyCopyMetaOwnRow(button)
    expect(button.classList.contains("own-row")).toBe(false)
  })
})
