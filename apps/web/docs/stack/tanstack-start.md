# TanStack Start in this app

The [official documentation](https://tanstack.com/start/latest/docs/framework/react/overview) is the source for API details. Checked against version 1.170 in December 2026.

## How the build works

`pnpm build` writes to `.output`: files for the browser in `public`, and the server. On Vercel, Nitro writes Vercel's own format instead.

Before that, `pnpm build:feedback` writes the script for client websites into `public`, where it becomes `/feedback.js`. `pnpm dev` does this once at the start, so run it again after a change in `src/features/website-feedback/script`.

- `/`, `/blogs`, every blog post, `/privacy` and `/terms` are rendered to HTML during the build. Everything else runs on the server.
- The build follows links to find blog posts. A public page of another kind needs an entry in `prerender` in `vite.config.ts`.
- `src/routeTree.gen.ts` is generated. Commit it, and never edit it.
- `vite.config.ts` sets time limits and the `frame-ancestors` header per path. `vercel.json` sets the daily job and the build command.
- A deployment to production runs the waiting migrations after the build and before the new version is online. The old version still runs at that moment, so a migration must work with it too. See `scripts/build-on-vercel.sh`.
- `packages/editor` has no packages of its own. Add each package that it imports to `EDITOR_PACKAGES` in `vite.config.ts`.

## Pages

- A route file contains the loader, the `head` and a component that puts sections together. Folders that start with `-` hold parts of one route.
- A new public page needs an entry in `src/features/accounts/public-paths.ts`. Without it, `src/start.ts` sends visitors and search engines to `/login`. Add it to `src/routes/sitemap[.]xml.ts` too.
- The redirect to `/login` does not protect data. Every endpoint and server function checks the session itself.
- Search parameters are plain text, because `src/router.tsx` replaces the format of the router. Validate them in the route.
- The server and the browser must render the same result. Read the date, random numbers or `window` only in an effect.

## Server functions and endpoints

Use `createServerFn` to load data for our own pages, with a `.validator()`. Its result reaches the browser, so return only the fields that the page shows. `src/start.ts` rejects calls from other sites.

Use an endpoint in `src/routes/api` for the extension, for vendors and for browser code that changes data. An endpoint checks the session, validates input, calls services and returns an envelope. `scripts/check-pattern.mjs` enforces this for every handler, and lists each exempt route with its reason.

```ts
export const Route = createFileRoute('/api/user/')({
  server: {
    handlers: {
      GET: async () => {
        try {
          const user = await getCurrentUser()
          if (!user) return fail('Unauthorized', 'UNAUTHORIZED', 401)

          return ok(await UserService.getCurrentUser(user.id))
        } catch (error) {
          return handleApiError(error, 'GET /api/user')
        }
      },
      ANY: methodNotAllowed,
    },
  },
})
```

- `ANY: methodNotAllowed` answers 405. Without it, an unsupported method gets a page with status 200.
- `src/shared/http/api-response.ts` holds `ok`, `fail` and `handleApiError`. Success is `{ success: true, data }`. Failure is `{ success: false, error: { message, code } }`.
- Services throw the typed errors in `src/shared/http/errors.ts`, and `handleApiError` maps them to a status. Unknown errors are logged, and the client gets a general message.
- A handler that reads a JSON body validates it with a zod schema and `.safeParse()`.
- Endpoints that the extension calls accept a device token through `getCurrentUserOrToken`.
- Three endpoints keep their own response shape for the published extension. See [the contract](../../../../docs/api-contract.md).

## Server code and settings

- The build fails if browser code imports a `*.server.ts` file, a service or `src/shared/db`.
- Only variables that start with `VITE_` reach the browser. They are fixed during the build.
- On Vercel the server sees `http://` addresses. `src/server.ts` restores the public address, so read `request.url` as usual.

## Data in the browser

- Browser code calls the API with `src/shared/http/api-fetch.ts`. It unwraps the envelope and throws `ApiClientError`. Use `apiFetchRaw` only for the three endpoints above.
- Pages under `/d` read data with TanStack Query. After a change, invalidate every query that shows it. The queries stay in memory between pages.
- A route loader starts the queries of its page with `preloadQueries`, so the data is on its way when someone hovers the link.
- The sidebar reads `shellQuery` in `src/routes/-components/shell-query.ts`. It loads once for all pages.
- After a login or a switch of workspace, empty the memory, because it holds the data of someone or something else.
- `/watch` gets its data from the route loader. After a change, call `router.invalidate()`.

## Metadata and search engines

- Every page returns `pageHead({ title, description, path })` from `head`. It adds the canonical link and the preview card. `src/shared/config/site.ts` holds the domain and the texts of the site.
- `/watch` builds its preview from the video in `src/features/videos/sharing/video-metadata.ts`. A video with a PIN gets a general card.
- The preview image is `public/opengraph-image.png`. `public/robots.txt`, `public/llms.txt` and `public/manifest.webmanifest` are static files.
- To add a blog post, add it to `src/features/blog/posts.json`. The build and the sitemap find it.

## Images

- Import a photo with a query, for example `photo.webp?w=480;800&format=avif;webp&as=picture`, and show it with `src/shared/ui/picture.tsx`. Set `sizes` to the rendered width.
- Show the logo with `src/shared/ui/logo.tsx`.

## Upgrades

Read the release notes, upgrade all `@tanstack` packages together, and run every check. `nitro` has a fixed version, because version 3 is a release candidate. After an upgrade of `nitro`, check login, upload and the daily job on a Vercel preview.
