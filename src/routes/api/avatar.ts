import { createFileRoute } from "@tanstack/solid-router"
import { handleAvatarRequest } from "~/server/ado/avatar"

export const Route = createFileRoute("/api/avatar")({
  server: {
    handlers: {
      GET: async ({ request }) => handleAvatarRequest(request),
    },
  },
})
