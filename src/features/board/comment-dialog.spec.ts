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
