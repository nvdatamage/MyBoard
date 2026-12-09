import { fileURLToPath } from "node:url"
import { defineConfig } from "vite"
import { tanstackStart } from "@tanstack/solid-start/plugin/vite"
import viteSolid from "vite-plugin-solid"
import tailwindcss from "@tailwindcss/vite"
import { nitro } from "nitro/vite"

export default defineConfig({
  server: { port: 3000 },
  ssr: {
    external: ["node:sqlite"],
  },
  resolve: {
    alias: {
      "~": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  plugins: [tanstackStart(), nitro(), viteSolid({ ssr: true }), tailwindcss()],
})
