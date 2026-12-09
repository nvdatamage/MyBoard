import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const productSentence =
  "A local, read-only personal Azure DevOps board. One page, Approved PRs, Open PRs, Comments on my PRs, Replies to my reviews. Settings stay a header control. The refresh icon reloads the active tab. Opening the page reloads every tab. The process environment holds the token. The browser never sees it. The server reads Azure DevOps and may write only the roster file."

describe("constitution product sentence", () => {
  it("names the four tabs in section 1", () => {
    const text = readFileSync(join(process.cwd(), "constitution.md"), "utf8")
    const product = text.match(/## 1\. Product\n\n([^\n]+)/)?.[1]
    expect(product).toBe(productSentence)
  })
})

describe("GETTING_STARTED PAT scopes", () => {
  it("lists Graph (Read) for Settings teammate search", () => {
    const text = readFileSync(join(process.cwd(), "GETTING_STARTED.md"), "utf8")
    expect(text).toContain("Also needed for Settings teammate search: **Identity (Read)** and **Graph (Read)**")
  })
})
