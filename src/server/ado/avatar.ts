import { readAccessToken } from "./client"

export type AvatarHandlerOptions = {
  env?: NodeJS.ProcessEnv
  fetch?: (input: string, init?: RequestInit) => Promise<Response>
}

export function isAllowedAvatarUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== "https:") return false
    const host = parsed.hostname.toLowerCase()
    return host === "dev.azure.com" || host.endsWith(".dev.azure.com") || host.endsWith(".visualstudio.com") || host === "visualstudio.com"
  } catch {
    return false
  }
}

function authorizationHeader(token: string): string {
  return `Basic ${Buffer.from(`:${token}`, "utf8").toString("base64")}`
}

export async function handleAvatarRequest(request: Request, options: AvatarHandlerOptions = {}): Promise<Response> {
  const token = readAccessToken(options.env ?? process.env)
  const imageUrl = new URL(request.url).searchParams.get("url")
  if (!token || !imageUrl || !isAllowedAvatarUrl(imageUrl)) {
    return new Response("", { status: 404 })
  }
  const fetchImpl = options.fetch ?? fetch
  const upstream = await fetchImpl(imageUrl, {
    headers: { Authorization: authorizationHeader(token) },
  })
  if (upstream.status === 401) {
    return new Response("", { status: 401 })
  }
  if (!upstream.ok) {
    return new Response("", { status: upstream.status })
  }
  const bytes = await upstream.arrayBuffer()
  return new Response(bytes, {
    status: 200,
    headers: {
      "content-type": upstream.headers.get("content-type") ?? "image/png",
      "cache-control": "private, max-age=300",
    },
  })
}
