# Data

## Database

- Start with one relational database. Use an embedded one when a single server writes and the load is moderate. SQLite describes [when it fits](https://sqlite.org/whentouse.html). Use a client-server database when several machines write, or when you need roles and row-level rules.
- Put rules in the schema: types, `NOT NULL`, unique, foreign keys, checks. Application code can be bypassed, and constraints cannot.
- Store money as integers in the smallest unit, with the currency. Store time in UTC.
- Use migrations that are committed and run automatically. Never edit a migration that has run.
- Change a live schema in steps: add the new column, write to both, copy old data, read from the new one, then remove the old one. Each step works with the previous release, so you can roll back.
- Add an index for a query that you have, and confirm it with the query plan.
- Limit every list query. Use the last seen key, not an offset, to page through large lists.
- Run writes that belong together in one transaction. Never call an external service inside a transaction.
- Only the data access code of a feature contains its queries. It returns plain objects, and only the fields that the caller needs.

## APIs

- Use the framework's typed calls between your own interface and server. Create a public HTTP API only when someone else must call it.
- Every callable function on the server is a public endpoint. Check input and permission inside it, even if only your interface calls it.
- Reads never change data. Use GET for reads and POST, PUT, PATCH or DELETE for changes.
- A client may repeat a request after a lost connection. Accept an idempotency key for operations that must happen once, such as payments and orders.
- Return errors in one format. For public HTTP APIs, use `application/problem+json` ([RFC 9457](https://www.rfc-editor.org/rfc/rfc9457.html)).
- A public API is a promise. Add fields freely, but never remove or change one without a new version and a notice period.

## Rendering pages

Pick the first option that fits each page:

1. **Static:** the content is the same for everyone and may be minutes old.
2. **Cached on the server:** same content for everyone, but too many pages or changes to rebuild.
3. **Per request:** content depends on the user or must be current.
4. **In the browser:** private, highly interactive screens that search engines do not need.

## Caching

Cache only after you measure a slow path. Before you add a cache, answer: how old may the data be, what removes it, and what happens when it is empty?

| Content                               | `Cache-Control`                                  |
| ------------------------------------- | ------------------------------------------------ |
| Files with a content hash in the name | `public, max-age=31536000, immutable`            |
| Static pages                          | `no-cache` (stored, but checked on every use)    |
| Shared pages that may be slightly old | `public, max-age=60, stale-while-revalidate=600` |
| Anything that depends on the user     | `private, no-store`                              |

- Prefer short lifetimes over complex removal logic.
- Include everything that changes the result in the cache key: language, currency, permissions.
- Never store a response for one user in a shared cache.
- The system must work correctly with an empty cache.

The directives are defined on [MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control).

## Background jobs

Move work out of the request when it is slow, can fail independently, or must run on a schedule.

- Save the job in the same transaction as the change that causes it. Otherwise a crash loses one of them.
- A job can run twice. Make the second run harmless.
- Set a time limit, a maximum number of attempts and growing delays. Keep jobs that failed permanently, and alert someone.
- A database table is enough at first. In PostgreSQL, [`FOR UPDATE SKIP LOCKED`](https://www.postgresql.org/docs/current/sql-select.html) lets several workers take different jobs.

## Real-time updates

Choose the simplest option that meets the required delay:

1. Refresh when the user returns to the page.
2. Ask the server every few seconds. This is enough for most dashboards.
3. Server-sent events, when the server must push updates.
4. WebSockets, when both sides send messages often, such as in chat or shared editing.

Options 3 and 4 keep a connection open for each user. Measure the memory per connection, and handle reconnects and missed messages.
