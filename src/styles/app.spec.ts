import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

function stylesheet(): string {
  return readFileSync(join(process.cwd(), "src/styles/app.css"), "utf8")
}

function rule(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  const match = css.match(new RegExp(`^${escaped}\\s*\\{[^}]*\\}`, "m"))
  expect(match).not.toBeNull()
  return match![0]
}

function loadingRules(css: string): string[] {
  return [...css.matchAll(/\.tab-count-loading\s*\{[^}]*\}/g)].map((match) => match[0])
}

function selectorNames(css: string): string[] {
  return [...css.matchAll(/(?:^|\n)([^{}@\n][^{]*)\{/g)].flatMap((found) =>
    found[1]
      .split(",")
      .map((selector) => selector.trim())
      .filter(Boolean),
  )
}

describe("brand tokens", () => {
  it("sets purple primary, mauve secondary, and light mauve mixes", () => {
    const css = stylesheet()
    expect(css).toMatch(/--header:\s*#563373/)
    expect(css).toMatch(/--link:\s*#563373/)
    expect(css).toMatch(/--focus:\s*3px solid #563373/)
    expect(css).toMatch(/--line:\s*#A491B3/)
    expect(css).toMatch(/--canvas:\s*color-mix\(in srgb, #A491B3 38%, #ffffff\)/)
    expect(css).toMatch(/--tab:\s*color-mix\(in srgb, #A491B3 18%, #ffffff\)/)
    expect(css).toMatch(/--card:\s*#ffffff/)
    expect(css).toMatch(/--mark:\s*#fff3a0/)
    expect(css).toMatch(/--conflict:\s*#c62828/)
    expect(css).toMatch(/--ink:\s*#3e4654/)
  })

  it("paints the header band, unselected tab edge, labels, and count from the palette", () => {
    const css = stylesheet()
    expect(rule(css, ".bar")).toContain("border-bottom: 4px solid #A491B3")
    expect(rule(css, ".tab")).toContain("border-top: 4px solid #A491B3")
    expect(rule(css, ".tab:hover")).toContain("border-top-color: #A491B3")
    expect(rule(css, '.tab[aria-selected="true"]')).toContain("border-top-color: var(--header)")
    expect(rule(css, ".tab-count")).toContain("background: var(--header)")
    expect(rule(css, ".pair strong")).toContain("color: #563373")
    expect(rule(css, ".work-label")).toContain("color: #563373")
    expect(rule(css, ".work-more")).toContain("grid-column: 3")
    expect(rule(css, ".card a")).toContain("color: var(--link)")
    expect(rule(css, ".rich-preview a")).toContain("color: var(--link)")
    expect(rule(css, ".modal a")).toContain("color: var(--link)")
  })

  it("keeps card white, draft and code highlight yellow, ready check green, and loading arc white", () => {
    const css = stylesheet()
    expect(rule(css, ".card")).toContain("background: var(--card)")
    expect(rule(css, ".draft")).toContain("background: var(--mark)")
    expect(rule(css, ".merge-conflicts")).toContain("color: var(--conflict)")
    expect(rule(css, ".merge-conflicts")).toContain("margin-left: auto")
    expect(rule(css, ".merge-conflicts")).toContain("flex: none")
    expect(rule(css, ".who-footer")).toContain("margin-top: auto")
    expect(rule(css, ".hit")).toContain("background: var(--mark)")
    expect(rule(css, ".tab-count-ready")).toContain("color: #7dff9a")
    expect(rule(css, ".tab-count-loading")).toContain("border-top-color: #ffffff")
  })

  it("does not contain Facebook blue or its greys", () => {
    const css = stylesheet()
    expect(css).not.toContain("#3b5998")
    expect(css).not.toContain("#d8dfea")
    expect(css).not.toContain("#e7ebf2")
    expect(css).not.toContain("#bdc7d8")
  })
})

describe("copy agent context button", () => {
  it("borders the control and drops the 28px box", () => {
    const css = stylesheet()
    const copy = rule(css, ".copy-meta")
    expect(copy).toContain("color: var(--link)")
    expect(copy).toContain("background: var(--card)")
    expect(copy).toContain("border: 1px solid var(--line)")
    expect(copy).toContain("border-bottom-width: 4px")
    expect(copy).toContain("font-size: 12px")
    expect(copy).toContain("padding: 2px 6px")
    expect(copy).toContain("gap: 4px")
    expect(copy).not.toContain("28px")
    expect(copy).not.toContain("48px")
    expect(copy).not.toContain("min-height")
    expect(copy).not.toContain("min-width")
    expect(copy).not.toContain("border: 0")
    const hover = rule(css, ".copy-meta:hover,\n.copy-meta:focus-visible")
    expect(hover).toContain("background: var(--card)")
    expect(hover).not.toContain("color-mix")
    expect(rule(css, ".copy-meta svg")).toContain("width: 12px")
    expect(rule(css, ".copy-meta svg")).toContain("height: 12px")
    expect(rule(css, ".copy-meta.own-row")).toContain("flex-basis: 100%")
  })
})

describe("grouped comment sections", () => {
  it("spans the board width and keeps the card grid inside a section", () => {
    const css = stylesheet()
    const section = rule(css, ".pr-section")
    expect(section).toContain("width: 100%")
    expect(section).toContain("flex-direction: column")
    expect(rule(css, ".board")).toContain(
      "grid-template-columns: repeat(auto-fit, minmax(min(100%, 440px), 1fr))",
    )
    expect(css).toMatch(
      /@media \(max-width:\s*1024px\)\s*\{\s*\.board\s*\{[^}]*grid-template-columns:\s*1fr\s*;/,
    )
  })
})

describe("fetch problems", () => {
  it("paints the exclamation dark yellow", () => {
    const css = stylesheet()
    expect(rule(css, ".fetch-problems")).toContain("color: #b8860b")
  })
})

describe("settings alerts", () => {
  it("keeps dialog alerts on the shared ink rule and omits a page banner selector", () => {
    const css = stylesheet()
    const match = css.match(/([^{}]*\.settings \.banner[^{}]*)\{([^}]*)\}/)
    expect(match).not.toBeNull()
    const selectors = match![1]
      .split(",")
      .map((selector) => selector.trim())
      .filter(Boolean)
    expect(selectors).toEqual([".path", ".note", ".settings .banner", ".empty"])
    expect(match![2]).toContain("color: var(--ink)")
    expect(match![2]).toContain("overflow-wrap: anywhere")
    const names = selectorNames(css)
    expect(names).toContain(".settings .banner")
    expect(names).not.toContain(".banner")
  })
})

describe("tab count loading mark", () => {
  it("uses an open white top arc that spins, and pulses under reduced motion", () => {
    const css = stylesheet()
    const rules = loadingRules(css)
    expect(rules.length).toBeGreaterThanOrEqual(2)
    expect(rules[0]).toContain("border: 2px solid transparent")
    expect(rules[0]).toContain("border-top-color: #ffffff")
    expect(rules[0]).toContain("tab-count-spin")
    expect(css).toContain("@keyframes tab-count-pulse")
    expect(rules.some((rule) => rule.includes("tab-count-pulse"))).toBe(true)
    for (const rule of rules) {
      expect(rule).not.toContain("border-right-color: #ffffff")
    }
  })
})
