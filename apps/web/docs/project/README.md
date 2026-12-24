# Project notes

Facts about this product that the code does not show.

## Business

Screenbolt records the screen and camera, in the browser or with a Chrome extension, and shares the video with a link. Plans are Free, Pro and Business, paid through Midtrans.

Open question for the owner: which visitor action counts as success?

## Where to change content

| Content               | File                                      |
| --------------------- | ----------------------------------------- |
| Landing page          | `src/features/landing`                    |
| Blog posts            | `src/features/blog/posts.json`            |
| Terms and privacy     | `src/features/legal`                      |
| Plan limits           | `src/features/billing/plans.ts`           |
| Colors and fonts      | `src/styles/app.css`                      |

## Design

The landing page follows a design that the owner approved in December 2026. Its colors and fonts are in `src/styles/app.css`. The other pages still have the older design.

The photos in `src/features/landing/images` are temporary.

## Below the standards

The move to features kept behavior the same, so these gaps remain. Remove a line when it is fixed.

- Five code files are longer than 300 lines: `use-screen-recorder.ts`, `billing-view.tsx`, `sidebar.tsx`, `share-dialog.tsx` and `chunked-upload.ts`.
- The lists of videos, comments and workspaces have no limit.
- `/home` and `/account` repeat the pages under `/d`.
- The browser tests do not cover recording, uploads, Google login or payments. Check those by hand.
- `style` attributes set icon sizes, and the `Content-Security-Policy` for scripts only reports. See [0006](../decisions/0006-content-security-policy.md).
- The tools are ESLint and TypeScript 5. The template uses Biome and TypeScript 7, and file extensions in imports.
- `nitro` is a release candidate, because version 3 has no stable release. See [0002](../decisions/0002-tanstack-start.md).
