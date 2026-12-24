# Screenbolt

- `apps/web`: web app and API. Read [its instructions](apps/web/AGENTS.md) before you change it.
- `apps/extension`: Chrome extension, GPLv3. Read [its instructions](apps/extension/CLAUDE.md) before you change it.
- `packages/editor`: the video editor that both apps use.

The apps share no other code and talk over HTTP. [docs/architecture.md](docs/architecture.md) describes the system, and [docs/api-contract.md](docs/api-contract.md) the endpoints that the published extension depends on.

`apps/web` follows the [engineering standards](apps/web/docs/standards/README.md). The other two do not yet.

## Conventions

- Git worktrees for isolation (`git worktree add .worktrees/feature-name -b feature-name`)
- Commit messages start with a type: "feat:", "fix:", "refactor:", "docs:"
