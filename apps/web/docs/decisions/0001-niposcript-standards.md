# 0001: Niposcript standards

Status: accepted. Date: 2026-12-24.

## Context

The web app grouped code by technical type: seven layers, each in its own folder. One change to a capability touched up to six folders. A route could call only one service, so services reached into the data of other capabilities.

## Decision

Follow the [Niposcript standards](../standards/README.md). Code is grouped by capability in `src/features`, and dependencies point from `src/routes` to features to `src/shared`.

- `docs/standards`, `tests/architecture.test.ts` and `tests/docs.test.ts` are copies of the template, without changes.
- Queries, services and browser code stay separate inside a feature. File names mark the role, and ESLint enforces it.
- A route may combine services of several features. This replaces the rule that a route calls exactly one service.
- Queries that two features need live in `src/shared/db`, together with the schema.

## Rejected options

- **Keep the seven layers and add the standards beside them.** The two contradict each other on where code goes.
- **Move one feature at a time.** Both structures would exist at once, and the import test could not run until the end.

## Consequences

- A capability can be read, changed and removed in one folder.
- Open branches that touch moved files need a merge. Git follows the renames.
- Code that is still below the standards is listed in the [project notes](../project/README.md).

## Reconsider when

A second application needs one of the features. Then move that feature to a package.
