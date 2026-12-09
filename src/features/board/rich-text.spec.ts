import { describe, expect, it, vi } from "vitest"
import { renderRichText } from "./rich-text"

function preview(body: string) {
  const html = renderRichText(body)
  const root = document.createElement("div")
  root.innerHTML = html
  return { html, root, text: root.textContent ?? "" }
}

describe("renderRichText", () => {
  it("renders HTML that starts with a known tag without showing its tags", () => {
    const { text, html } = preview("<p>Keep returnUrl.</p>")
    expect(text).toContain("Keep returnUrl.")
    expect(text).not.toContain("<p>")
    expect(text).not.toContain("</p>")
    expect(html).toContain("Keep returnUrl.")
  })

  it("keeps prose that only mentions a tag as text", () => {
    const { text } = preview("See <div> in the note")
    expect(text).toContain("See")
    expect(text).toContain("<div>")
    expect(text).toContain("in the note")
  })

  it("emphasizes markdown without showing the asterisks", () => {
    const { root, text } = preview("**Keep** returnUrl.")
    expect(root.querySelector("strong, b")?.textContent).toBe("Keep")
    expect(text).toContain("Keep")
    expect(text).toContain("returnUrl.")
    expect(text).not.toContain("**")
  })

  it("leaves a plain sentence as that sentence", () => {
    const { text } = preview("Please keep returnUrl.")
    expect(text.trim()).toBe("Please keep returnUrl.")
  })

  it("shows fenced code as code text instead of a paragraph", () => {
    const { root, text } = preview("```\n<p>hi</p>\n```")
    expect(root.querySelector("code")?.textContent).toContain("<p>hi</p>")
    expect(root.querySelector("p")?.textContent).not.toBe("hi")
    expect(text).toContain("<p>hi</p>")
  })

  it("omits script elements and keeps surrounding text", () => {
    const { root, html, text } = preview("<script>alert(1)</script><p>Keep</p>")
    expect(root.querySelector("script")).toBeNull()
    expect(html.toLowerCase()).not.toContain("<script")
    expect(text).toContain("Keep")
  })

  it("omits event handlers", () => {
    const { html, root } = preview('<p onclick="alert(1)" onmouseover="alert(1)">Keep</p>')
    expect(html.toLowerCase()).not.toContain("onclick")
    expect(html.toLowerCase()).not.toContain("onmouseover")
    expect(root.querySelector("[onclick], [onmouseover]")).toBeNull()
    expect(root.textContent).toContain("Keep")
  })

  it("omits javascript URLs", () => {
    const { html, root } = preview('<a href="javascript:alert(1)">x</a>')
    expect(html.toLowerCase()).not.toContain("javascript:")
    expect(root.querySelector('a[href^="javascript:" i]')).toBeNull()
  })

  it("omits image URLs that are not http or https", () => {
    const { root } = preview('<p><img src="javascript:alert(1)" alt="bad" /><img src="data:image/png;base64,xxxx" alt="data" /></p>')
    expect(root.querySelector("img")).toBeNull()
  })

  it("keeps http and https links for a new tab", () => {
    const { root } = preview("See [docs](https://dev.azure.com/example)")
    const link = root.querySelector("a")
    expect(link?.getAttribute("href")).toBe("https://dev.azure.com/example")
    expect(link?.getAttribute("target")).toBe("_blank")
    expect(link?.getAttribute("rel")).toContain("noopener")
    expect(link?.textContent).toBe("docs")
  })

  it("renders an https image", () => {
    const { root } = preview("![chart](https://example.com/chart.png)")
    const image = root.querySelector("img")
    expect(image?.getAttribute("src")).toBe("https://example.com/chart.png")
    expect(image?.getAttribute("alt")).toBe("chart")
  })

  it("does not throw when DOMPurify cannot sanitize", async () => {
    vi.resetModules()
    vi.doMock("dompurify", () => ({
      default: {
        isSupported: false,
      },
    }))
    try {
      const { renderRichText: render } = await import("./rich-text")
      const html = render("<script>alert(1)</script><p>Keep</p>")
      expect(html.toLowerCase()).not.toContain("<script")
      expect(html).not.toContain("alert(1)")
    } finally {
      vi.doUnmock("dompurify")
      vi.resetModules()
    }
  })

  it("uses a client DOMPurify instance when the default import is a stub", async () => {
    vi.resetModules()
    vi.doMock("dompurify", () => {
      const stub = (root?: Window) => {
        if (!root?.document) return stub
        return {
          isSupported: true,
          addHook: () => {},
          sanitize: (value: string) => value.replaceAll(/<script\b[^>]*>.*?<\/script>/gi, ""),
        }
      }
      stub.isSupported = false
      return { default: stub }
    })
    try {
      const { renderRichText: render } = await import("./rich-text")
      const html = render("<script>alert(1)</script><p>Keep</p>")
      expect(html.toLowerCase()).not.toContain("<script")
      expect(html).toContain("Keep")
    } finally {
      vi.doUnmock("dompurify")
      vi.resetModules()
    }
  })
})
