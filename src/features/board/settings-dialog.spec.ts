import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

function settingsTeamRule(css: string): string {
  const match = css.match(/\.settings-team\s*\{[^}]*\}/)
  expect(match).toBeTruthy()
  return match![0]
}

describe("settings dialog team section", () => {
  it("draws the team block with a line border and a mixed background", () => {
    const css = readFileSync(join(process.cwd(), "src/styles/app.css"), "utf8")
    const team = settingsTeamRule(css)
    expect(team).toContain("border: 1px solid var(--line)")
    expect(team).toContain("background: color-mix(in srgb, #A491B3 28%, #ffffff)")
  })
})
