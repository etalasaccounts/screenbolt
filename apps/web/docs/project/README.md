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
| Colors and fonts      | `src/app/globals.css`                     |

## Design

The landing page follows `docs/design.html`.

## Below the standards

The move to features kept behavior the same, so these gaps remain. Remove a line when it is fixed.

- Two strict compiler settings are off: `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`.
- Five code files are longer than 300 lines: `use-screen-recorder.ts`, `billing-view.tsx`, `sidebar.tsx`, `share-dialog.tsx` and `chunked-upload.ts`.
- Calls to vendors have no time limit.
- The lists of videos, comments and workspaces have no limit.
- `/home` and `/account` repeat the pages under `/d`.
- `upgrade-modal.tsx` and `record-button.tsx` are not used, and no tool looks for unused code.
- Query tests use a mocked database, and no test runs in a browser.
- `style` attributes set icon sizes, and scripts have no `Content-Security-Policy`.
