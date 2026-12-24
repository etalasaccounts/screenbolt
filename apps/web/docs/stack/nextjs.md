# Next.js in this app

## Endpoints

An endpoint in `src/app/api` checks the session, validates input, calls services and returns an envelope. `scripts/check-pattern.mjs` enforces this for every handler, and lists each exempt route with its reason.

```ts
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return fail("Unauthorized", "UNAUTHORIZED", 401);

    return ok(await UserService.getCurrentUser(user.id));
  } catch (error) {
    return handleApiError(error, "GET /api/user");
  }
}
```

- `src/shared/http/api-response.ts` holds `ok`, `fail` and `handleApiError`. Success is `{ success: true, data }`. Failure is `{ success: false, error: { message, code } }`.
- Services throw the typed errors in `src/shared/http/errors.ts`, and `handleApiError` maps them to a status. Unknown errors are logged, and the client gets a general message.
- A handler that reads a JSON body validates it with a zod schema and `.safeParse()`.
- Endpoints that the extension calls accept a device token through `getCurrentUserOrToken`.
- Three endpoints keep their own response shape for the published extension. See [the contract](../../../../docs/api-contract.md).

## Data in the browser

- Browser code calls the API with `src/shared/http/api-fetch.ts`. It unwraps the envelope and throws `ApiClientError`. Use `apiFetchRaw` only for the three endpoints above.
- Pages under `/d`, `/home` and `/account` read data with TanStack Query. After a change, invalidate the query.
- `/watch` is rendered on the server. After a change, call `router.refresh()`.
- Never cancel a response body. Under the framework's `fetch`, that request hangs. ESLint blocks it.

## Metadata and search engines

Production domain is `https://screenbolt.com` — written verbatim in every canonical / OpenGraph / sitemap URL. `metadataBase` in `src/app/layout.tsx` resolves relative asset paths (e.g. `/opengraph-image.png`) to absolute URLs, which social scrapers require.

**Critical — indexable pages must be allowlisted.** The NextAuth middleware (`src/proxy.ts`) guards everything except the `isPublic` list in `src/features/accounts/auth-config.ts`. Static assets (any path containing a dot — `/opengraph-image.png`, `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`) are excluded by the matcher regex and are always reachable. Marketing **pages** are not: a path with no dot runs through `authorized()`, so **any new public page MUST be added to `isPublic` or the middleware 307-redirects it to `/login` — invisible to crawlers even while it sits in the sitemap.** Keep `isPublic` and `src/app/sitemap.ts` in sync. Current public pages: `/`, `/login`, `/signup`, `/terms`, `/privacy`, `/blogs`, `/blogs/*`, `/watch/*`, `/embed/*`, `/invite/*`.

**Where each concern lives:**

| Concern | Where | Notes |
|---|---|---|
| Global metadata | `src/app/layout.tsx` → `metadata` | Title template `%s — Screenbolt`, default title/description, keywords, OG, Twitter, `metadataBase` |
| Per-page metadata | Each page's `export const metadata` or `generateMetadata` | Always set `alternates.canonical` to the absolute URL |
| OG / Twitter image | `public/opengraph-image.png` (static, 1536×1024) | Referenced as `/opengraph-image.png`. Do **not** re-add a code-generated `opengraph-image.tsx` in the app folder — it emits duplicate `og:image` tags |
| Share-link preview (`/watch/[id]`) | `src/features/videos/sharing/video-metadata.ts` → `buildVideoShareMetadata` | Video title + cover frame in both `openGraph` and `twitter` (page must set its own `twitter`, or the layout's generic one wins). PIN-protected videos get a generic card. Missing covers are backfilled by `src/features/videos/upload/thumbnail-backfill.tsx` when the owner opens the video |
| Sitemap | `src/app/sitemap.ts` | `revalidate = 3600`; merges static pages + blog (`listBlogPosts`) + public videos (`VideoService.listPublicVideos`) |
| Robots | `src/app/robots.ts` | Allows AI crawlers (GPTBot, ClaudeBot, PerplexityBot, Google-Extended, …) on public paths; disallows `/d*` and `/api*` |
| PWA manifest | `src/app/manifest.ts` | Served at `/manifest.webmanifest` |
| LLM guide | `public/llms.txt` | Static pointer file for LLM crawlers |
| Structured data | `<script type="application/ld+json">` inside the page component | `SoftwareApplication` on home, `BlogPosting` on blog posts |

**Blog content is file-based, not a DB table.** `src/features/blog/posts.json` is read through `src/features/blog/blog.ts` (`listBlogPosts` / `getBlogPost` / `listBlogSlugs`), and blog pages are statically generated via `generateStaticParams`. Add a post by appending to `posts.json` — the sitemap and static params pick it up automatically.

**`next/image` rules** (enforced only by console warnings, so easy to regress):
- `logo.svg` is intrinsically **613×93** — every `<Image>` of it must pass `width={613} height={93}`; rendered size stays controlled by the `className` (fixed height + `w-auto`).
- Every `fill` image needs a `sizes` prop matching its layout column, and its nearest positioned ancestor must actually be positioned (`relative`/`absolute`) — a `display:contents` wrapper (e.g. `className="contents"`) does not count.
