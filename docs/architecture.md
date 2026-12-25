# Architecture

## Overview

Screenbolt is a screen-recording SaaS with two independent components:

- **`apps/extension`** — Chrome extension for screen/camera capture, editing, and encoding.
- **`apps/web`** — TanStack Start SaaS backend and frontend: auth, workspaces, video dashboard, public sharing, cloud storage integration.

The apps use independent build systems and only communicate over HTTP. They do not share code (see "Separation" below).

## Repo layout

```
screenbolt-new/
├── apps/
│  ├── web/     TanStack Start app — own package.json, own node_modules
│  └── extension/   Chrome extension — own package.json, own node_modules, own webpack build
├── packages/
│  └── editor/    Editor of the extension: UI + video-processing ops
├── docs/
│  ├── architecture.md  (this file)
│  └── roadmap.md
└── CLAUDE.md     repo-wide house rules
```

Still no Turborepo/Nx/npm-workspaces-for-installing — `packages/editor` is
plain source with no build step or `package.json` of its own. The extension
resolves it via a path alias in `webpack.config.js`, not an npm dependency.
Both apps' installs and `node_modules` are fully independent.

## Separation

The two apps never share source code except through the HTTP API contract.
This keeps them independent and allows independent deployment, scaling, and updates.

`packages/editor` is shared UI code used by both apps.

## Data Flow

1. User records via the extension (screen/tab/camera/desktop + audio). Capture and encoding happen locally in the extension.
2. User edits the recording in the extension's built-in editor (trim, crop, annotations, effects, camera bubble, etc.).
3. On export/save, the extension uploads the finished video to `apps/web`'s upload API using an auth token obtained via login handoff.
4. `apps/web` stores the video, creates a dashboard entry, and serves the public watch/share page.

The exact upload API contract is defined in the integration spec.

## Structure of apps/web

Code is grouped by capability, and dependencies point one way: `src/routes` → `src/features` → `src/shared`. See [its instructions](../apps/web/AGENTS.md) for the rules and the checks that enforce them.

## Tech Stack

**apps/web:** TanStack Start (Vite, Nitro), React 19, TypeScript, Tailwind v4, Auth.js, Drizzle ORM + PostgreSQL (Neon), Bunny CDN for storage, Google Drive/Dropbox SDKs.

**apps/extension:** Chrome Manifest V3, webpack, React 18, fabric.js (canvas), mediabunny (encoding), Radix UI.

## Shared Code: `packages/editor`

**Since December 2026 only the extension uses this folder.** The web app has [its own editor](../apps/web/docs/decisions/0008-own-video-editor.md), so what this section says about the web app is history.

The video editor (trim, cut, crop, mute, add audio) is shared between both apps. Each app provides its own I/O adapter:

- **Video source:** `apps/extension` reads from IndexedDB; `apps/web` reads from blob URL
- **Export destination:** `apps/extension` uses chrome messaging; `apps/web` calls `/api/upload`

The shared code takes these as injected callbacks, so it runs unmodified in both webpack and Vite. `host.ts` lists what else an app may answer differently, such as where "Go Premium" leads.

`apps/web` checks its types and runs its tests. The extension's build only compiles it.

## Sub-projects

See `docs/roadmap.md` for the full breakdown, sequencing, and which
sub-projects can run in parallel Herdr panes.
