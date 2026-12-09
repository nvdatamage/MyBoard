import { HeadContent, Outlet, Scripts, createRootRoute } from "@tanstack/solid-router"
import { HydrationScript } from "solid-js/web"
import type { JSX } from "solid-js"
import "~/styles/app.css"

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "MyBoard" },
    ],
    links: [{ rel: "icon", href: "/favicon.svg", type: "image/svg+xml" }],
  }),
  headers: () => ({ "cache-control": "private, no-store" }),
  component: () => <Outlet />,
  shellComponent: RootDocument,
})

function RootDocument(props: { children: JSX.Element }): JSX.Element {
  return (
    <html lang="en">
      <head>
        <HydrationScript />
        <HeadContent />
      </head>
      <body>
        {props.children}
        <Scripts />
      </body>
    </html>
  )
}
