# 0002: TanStack Start on Vercel

Status: accepted. Date: 2026-12-24.

## Context

The app ran on Next.js 16. The [Niposcript standards](0001-niposcript-standards.md) describe TanStack Start as their framework, and the owner chose it for this app. Addresses, the API that the published extension calls, the database and logins must stay the same. The app runs on Vercel, with a daily job and uploads that take up to 5 minutes.

## Decision

- TanStack Start with Vite. Public pages are rendered during the build, and the rest runs on the server.
- Nitro as the server adapter. [Vercel](https://vercel.com/docs/frameworks/full-stack/tanstack-start) and [TanStack](https://tanstack.com/start/latest/docs/framework/react/guide/hosting) both document this combination. Its version is fixed.
- Hosting stays on Vercel.
- `vite-imagetools` makes the image sizes during the build. Font files come from Fontsource packages, so no visitor asks Google for a font.

We tested the riskiest assumptions first: the shared editor builds and runs under Vite, an existing login cookie keeps working, and Vercel's output contains the time limits and headers. We also compared 230 responses of the old and the new version.

## Rejected options

- **Stay on Next.js.** It works, but the standards and their examples do not apply to it, and every later project would differ from this one.
- **Move to a VPS with Caddy, as the template does.** The template serves static files. This app needs a server, a daily job and rollbacks, which Vercel already provides. Changing the framework and the host together also makes a fault harder to find.
- **Move one page at a time.** Two frameworks would share one domain and one login, with more temporary code than the move itself.

## Consequences

- The landing page sends less JavaScript: 195 kB instead of 228 kB, compressed.
- The build stops when browser code imports server code.
- Images from users are no longer resized by the framework.
- Nitro 3 has no stable release yet. An upgrade needs a check on a Vercel preview.

## Reconsider when

Nitro 3 is still a release candidate at the end of 2027, or Vercel stops supporting it.
