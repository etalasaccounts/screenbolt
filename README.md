# Screenbolt

Screen recording SaaS. Record in your browser or via the Chrome extension, edit, and share.

## Quick Start

**Web app:**
```bash
cd apps/web
pnpm install
pnpm dev
```

**Extension:**
```bash
cd apps/extension
npm install
npm run build
# Load dist/ in Chrome as unpacked extension
```

## Setup

- Copy `.env.example` to `.env.local` in `apps/web`
- Run `pnpm db:migrate` in `apps/web` to create the tables. Production runs its migrations during the deployment.
- Run `pnpm test` to verify everything works

## Project Layout

```
apps/web/           TanStack Start app (auth, dashboard, API)
apps/extension/     Chrome extension (capture, edit, upload)
packages/editor/    Shared video editor UI (both apps use this)
docs/               Design docs and specs
```

## Development

```bash
pnpm dev          # Start web server
pnpm check        # Lint, types and tests
pnpm db:studio    # Inspect database
```

## Learn More

- **How to work here:** See `CLAUDE.md` and `apps/web/AGENTS.md`
- **System design:** See `docs/architecture.md`
- **Features:** See `docs/specs/`
- **Plans:** See `docs/superpowers/plans/`

## Project Structure

Two independent apps communicating over HTTP only:

- `apps/web` — TanStack Start backend + frontend
- `apps/extension` — Chrome extension

Do not share code between them.
