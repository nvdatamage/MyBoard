import DOMPurify from "dompurify"
import { marked } from "marked"

const knownTags = new Set([
  "p",
  "div",
  "span",
  "br",
  "ul",
  "ol",
  "li",
  "a",
  "table",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "pre",
  "code",
  "blockquote",
  "img",
  "strong",
  "em",
  "b",
  "i",
])

const startTag = /^<([a-zA-Z][a-zA-Z0-9]*)\b/
const httpUrl = /^(?:https?:)\/\//i

const allowedTags = [
  "p",
  "br",
  "div",
  "span",
  "ul",
  "ol",
  "li",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "a",
  "img",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  "strong",
  "em",
  "b",
  "i",
  "code",
  "pre",
  "blockquote",
  "hr",
]

marked.use({
  gfm: true,
  breaks: false,
  renderer: {
    html({ text }) {
      return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    },
  },
})

let hooked = false
let purifier: typeof DOMPurify | undefined

function clientPurifier(): typeof DOMPurify | null {
  if (typeof window === "undefined") return null
  if (DOMPurify.isSupported && typeof DOMPurify.sanitize === "function") return DOMPurify
  if (typeof DOMPurify !== "function") return null
  const candidate = DOMPurify(window)
  if (!candidate.isSupported || typeof candidate.sanitize !== "function") return null
  return candidate
}

function activePurifier(): typeof DOMPurify | null {
  if (purifier) return purifier
  const candidate = clientPurifier()
  if (!candidate) return null
  purifier = candidate
  return purifier
}

function isHtmlBody(trimmed: string): boolean {
  const start = startTag.exec(trimmed)
  if (!start) return false
  const tag = start[1]
  if (!tag || !knownTags.has(tag.toLowerCase())) return false
  if (trimmed.includes("/>")) return true
  if (/<\/[a-zA-Z][a-zA-Z0-9]*>/.test(trimmed)) return true
  const tags = trimmed.match(/<[a-zA-Z][a-zA-Z0-9]*\b/g) ?? []
  return tags.length >= 2
}

function sanitize(html: string): string {
  const active = activePurifier()
  if (!active) return ""

  if (!hooked) {
    active.addHook("afterSanitizeAttributes", (node) => {
      if (!(node instanceof Element)) return
      if (node.tagName === "A") {
        node.setAttribute("target", "_blank")
        node.setAttribute("rel", "noopener noreferrer")
      }
      if (node.tagName === "IMG") {
        const src = node.getAttribute("src") ?? ""
        if (!httpUrl.test(src)) node.remove()
      }
    })
    hooked = true
  }

  return active.sanitize(html, {
    ALLOWED_TAGS: allowedTags,
    ALLOWED_ATTR: ["href", "src", "alt", "colspan", "rowspan", "target", "rel"],
    ALLOWED_URI_REGEXP: /^(?:https?:)\/\//i,
    ALLOW_DATA_ATTR: false,
  })
}

export function renderRichText(body: string): string {
  const trimmed = body.trim()
  if (!trimmed) return ""
  const html = isHtmlBody(trimmed) ? trimmed : marked.parse(trimmed, { async: false })
  return sanitize(html)
}
