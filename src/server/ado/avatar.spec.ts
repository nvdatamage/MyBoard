import { describe, expect, it } from "vitest"
import { handleAvatarRequest } from "./avatar"

const fakeToken = "fake-ado-token-DO-NOT-LEAK"

describe("avatar proxy", () => {
  it("returns image bytes without the token", async () => {
    const response = await handleAvatarRequest(new Request("http://localhost/api/avatar?url=https://dev.azure.com/example/_apis/GraphProfile/MemberAvatars/riley"), {
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      fetch: async () => new Response(new Uint8Array([1, 2, 3]), { headers: { "content-type": "image/png" } }),
    })
    expect(response.status).toBe(200)
    expect(response.headers.get("content-type")).toBe("image/png")
    const body = await response.text()
    expect(body.includes(fakeToken)).toBe(false)
    expect(JSON.stringify([...response.headers.entries()]).includes(fakeToken)).toBe(false)
  })

  it("keeps a fake token out of a 401 response", async () => {
    const response = await handleAvatarRequest(new Request("http://localhost/api/avatar?url=https://dev.azure.com/example/_apis/GraphProfile/MemberAvatars/riley"), {
      env: { CLAUDE_ADO_PAT: fakeToken, ADO_ORGANIZATION: "example" },
      fetch: async () => new Response(JSON.stringify({ token: fakeToken }), { status: 401 }),
    })
    expect(response.status).toBe(401)
    const body = await response.text()
    expect(body).toBe("")
    expect(body.includes(fakeToken)).toBe(false)
    expect(JSON.stringify([...response.headers.entries()]).includes(fakeToken)).toBe(false)
  })
})
