# 0003: Login with Auth.js core

Status: accepted. Date: 2026-12-24.

## Context

Login used `next-auth`, which works only with Next.js. Users log in with a password or with Google. Existing accounts, password hashes and open sessions must keep working.

Auth.js is [maintained by the Better Auth team](https://better-auth.com/blog/authjs-joins-better-auth). They still fix security problems in it, and recommend Better Auth for new projects.

## Decision

Use `@auth/core`, the library inside `next-auth`, directly. `src/features/accounts/auth.ts` holds the configuration. The tables, the cookies, the secret and the callback address for Google stay the same, so nobody has to log in again.

The version is fixed at 0.41.3, which contains the [security fixes of July 2026](https://better-auth.com/blog/security-update-july-2026).

## Rejected options

- **Better Auth.** It is the better choice for a new project. Here it needs other tables, a migration of accounts and passwords, and a new login for every user. That is a separate change with its own risk.
- **Our own login code.** The [standards](../standards/decisions.md) require a proven library for authentication.

## Consequences

- We maintain a small layer that reads the session from a request.
- Sessions are signed cookies without a record in the database, so we cannot end one session from the server.
- Auth.js gets fixes and no new features. Follow its [security advisories](https://github.com/nextauthjs/next-auth/security/advisories).

## Reconsider when

We need two-factor login, passkeys or a list of active sessions, or Auth.js stops receiving security fixes. Then move to Better Auth.
