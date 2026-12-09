import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

function modalRule(css: string): string {
  const match = css.match(/\.modal\s*\{[^}]*\}/)
  expect(match).toBeTruthy()
  return match![0]
}

describe("comment dialog placement", () => {
  it("centers the modal with a raised vertical origin", () => {
    const css = readFileSync(join(process.cwd(), "src/styles/app.css"), "utf8")
    const modal = modalRule(css)
    expect(modal).toContain("position: fixed")
    expect(modal).toContain("margin: 0")
    expect(modal).toContain("left: 50%")
    expect(modal).toContain("top: 42%")
    expect(modal).toContain("transform: translate(-50%, -50%)")
    expect(modal).toContain("max-height: calc(84vh - 48px)")
    expect(modal).toContain("overflow: auto")
    expect(modal).toContain("width: min(720px, calc(100vw - 48px))")
  })
})

describe("reply composer", () => {
  it("shows a thin mauve border at rest and keeps the thick purple focus outline", () => {
    const css = readFileSync(join(process.cwd(), "src/styles/app.css"), "utf8")
    const rest = css.match(/\.reply\s*\{[^}]*\}/)
    const focus = css.match(/\.reply:focus-visible\s*\{[^}]*\}/)
    expect(rest).toBeTruthy()
    expect(focus).toBeTruthy()
    expect(rest![0]).toContain("border: 1px solid var(--line)")
    expect(rest![0]).not.toContain("border: 0")
    expect(focus![0]).toContain("outline: var(--focus)")
    expect(css).toMatch(/--focus:\s*3px solid #563373/)
    const hint = css.match(/\.reply::placeholder\s*\{[^}]*\}/)
    expect(hint).toBeTruthy()
    expect(hint![0]).toContain("color: color-mix(in srgb, var(--ink) 45%, #ffffff)")
  })
})
