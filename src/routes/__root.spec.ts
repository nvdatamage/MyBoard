import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { Route } from "./__root"

describe("favicon", () => {
  it("is a purple square with a path-drawn M", () => {
    const svg = readFileSync(join(process.cwd(), "public/favicon.svg"), "utf8")
    expect(svg).toContain("#563373")
    expect(svg).not.toContain("#3b5998")
    expect(svg).not.toMatch(/<text\b/i)
    expect(svg).toMatch(/<path\b/i)
    expect(svg).toContain("#ffffff")
  })

  it("links the svg icon from the document head", async () => {
    const head = Route.options.head
    expect(typeof head).toBe("function")
    const result = typeof head === "function" ? await head({} as never) : undefined
    expect(result?.links).toEqual(
      expect.arrayContaining([{ rel: "icon", href: "/favicon.svg", type: "image/svg+xml" }]),
    )
  })
})
