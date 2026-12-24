# Agent instructions

Screenbolt web app: accounts, workspaces, video library, public sharing, browser recording and billing. Next.js, Drizzle and PostgreSQL.

These instructions apply to people and AI agents equally.

## Commands

| Command                 | Use it to                                                    |
| ----------------------- | ------------------------------------------------------------ |
| `npm install`           | Install dependencies and the pre-commit hook                 |
| `npm run dev`           | Start the development server                                 |
| `npm run check`         | Lint, check import and route rules, check types, run tests   |
| `npm run build`         | Create the production build. It reads the database           |
| `npm run db:generate`   | Create a migration after a change to the schema              |

## Where code goes

| Path           | Contains                                                               | May import             |
| -------------- | ---------------------------------------------------------------------- | ---------------------- |
| `src/app`      | One file per URL or endpoint: input, session, metadata, composition    | features, shared       |
| `src/features` | One folder per business capability, with its UI, data, logic and tests | own feature, shared    |
| `src/shared`   | Code that two or more features use                                     | shared                 |
| `../../packages/editor` | The video editor that this app shares with the extension      | nothing from `src`     |

Features never import each other. A route combines them and passes data between them, as `src/app/api/videos/[id]/export/route.ts` does.

File names inside a feature say what the file may do. `eslint.config.mjs` enforces this:

| File                | Does                                             | Never                                       |
| ------------------- | ------------------------------------------------ | ------------------------------------------- |
| `*.queries.ts`      | Database queries                                 | Business rules, vendors                     |
| `*.service.ts`      | Business rules, permission checks                | Building queries, HTTP responses, calling another service |
| `use-*.ts`, `*.tsx` | Browser code. Reads the server through the API   | Importing a service, a query or a vendor    |
| `bunny.ts`, `google-drive.ts`, `dropbox.ts`, `midtrans.ts` | One vendor each | Database access                             |

## Rules

1. Read the nearest existing example before you write new code, and follow its pattern.
2. Change only what the task needs. Report other problems instead of fixing them silently.
3. Do not add a dependency, service or architectural layer without a decision record. See [decisions](docs/standards/decisions.md).
4. Do not weaken a type, test, lint rule or budget to make a check pass. Fix the cause.
5. Never invent facts about the business, such as clients, testimonials, prices or promises. See [the project notes](docs/project/README.md).
6. Interface text, code, comments and documentation are English.
7. Never change the response of the three endpoints that the published extension reads. See [the contract](../../docs/api-contract.md).
8. The extension is GPLv3 and this app is not. Never copy code between them.
9. Verify claims about a library in its official documentation or its installed types, not from memory.

## A change is done when

- `npm run check` and `npm run build` pass.
- You looked at visual changes at 390 px and 1440 px wide.
- New behavior that could break has a test.
- Documentation that the change made wrong is corrected in the same change.

State what you could not verify.

## Read before you work on

| Task                                                 | Document                                         |
| ---------------------------------------------------- | ------------------------------------------------ |
| Adding a dependency, abstraction or service          | [Decisions](docs/standards/decisions.md)         |
| Adding, changing or removing a feature               | [Architecture](docs/standards/architecture.md)   |
| Naming, types, errors, comments                      | [Code](docs/standards/code.md)                   |
| Databases, APIs, caching, background jobs, real-time | [Data](docs/standards/data.md)                   |
| Forms, login, secrets, permissions, headers          | [Security](docs/standards/security.md)           |
| Tests, performance, accessibility, CI                | [Quality](docs/standards/quality.md)             |
| Deployment, monitoring, scaling                      | [Operations](docs/standards/operations.md)       |
| Any document                                         | [Documentation](docs/standards/documentation.md) |
| Endpoints, pages, metadata, images                   | [Next.js](docs/stack/nextjs.md)                  |
| What is still below the standards                    | [Project notes](docs/project/README.md)          |
| Why something is the way it is                       | [Decision records](docs/decisions/README.md)     |

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
