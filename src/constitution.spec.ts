import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const productSentence =
  "A local personal Azure DevOps board. One page, Ready to merge, Review code, Comments on my PRs, Replies to my reviews, Wounded pipelines. Settings stay a header control. The refresh icon reloads the active tab. Opening the page reloads every tab. The process environment holds the token. The browser never sees it. The server reads Azure DevOps and may write the roster file plus one text reply on an existing pull-request thread or mark that thread Resolved (`fixed`)."

describe("constitution product sentence", () => {
  it("names the five tabs in section 1 with Wounded pipelines last", () => {
    const text = readFileSync(join(process.cwd(), "constitution.md"), "utf8")
    const product = text.match(/## 1\. Product\n\n([^\n]+)/)?.[1]
    expect(product).toBe(productSentence)
    expect(product).not.toMatch(/Approved PRs|Open PRs|Team PRs|Needs my review/)
    const trust = text.match(/## 5\. Trust\n\n([\s\S]*?)\n\n## 6\./)?.[1]
    expect(trust).toContain("selected projects")
    expect(text).toContain("Use `node:sqlite` only for the roster file `data/team.sqlite`")
  })
})

describe("GETTING_STARTED PAT scopes", () => {
  it("lists Graph (Read) for Settings teammate search", () => {
    const text = readFileSync(join(process.cwd(), "GETTING_STARTED.md"), "utf8")
    expect(text).toContain("Also needed for Settings teammate search: **Identity (Read)** and **Graph (Read)**")
  })

  it("names Pull Request Threads (Read & Write) and keeps the read scopes", () => {
    const text = readFileSync(join(process.cwd(), "GETTING_STARTED.md"), "utf8")
    expect(text).toContain("**Pull Request Threads (Read & Write)**")
    expect(text).toContain("**Code (Read)**")
    expect(text).toContain("**Work Items (Read)**")
    expect(text).toContain("**Build (Read)** — Wounded pipelines")
    expect(text).toContain("**Identity (Read)**")
    expect(text).toContain("**Graph (Read)**")
    expect(text).toContain("If Azure DevOps rejects the token, the board says it needs Code (Read) and Work Items (Read) on that organization.")
    expect(text).not.toContain("does not write to Azure DevOps")
    expect(text).toContain("| Node | 26 (developed on 26.15.0) |")
  })

  it("tells the user to confirm Me in Settings and add a local board team", () => {
    const text = readFileSync(join(process.cwd(), "GETTING_STARTED.md"), "utf8")
    expect(text).toContain("labeled **Me**")
    expect(text).toContain("local store for your user and this app")
    expect(text).toContain("not your Azure DevOps team")
    expect(text).toContain("Ready to merge and Review code use it")
    expect(text).not.toContain("Approved PRs and Open PRs use it")
    expect(text).not.toContain("Team PRs use it")
  })
})
