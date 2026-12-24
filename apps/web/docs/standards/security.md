# Security

Use [OWASP ASVS 5](https://asvs.owasp.org/) as the checklist for any system with accounts or personal data, and the [OWASP Cheat Sheets](https://cheatsheetseries.owasp.org/) for implementation details. This page contains the rules that always apply.

## Principles

- Deny by default. Grant the smallest permission that works, to people, services and tokens.
- The browser is under the user's control. Every check in the browser is for convenience and must be repeated on the server.
- Collect only the personal data you need. Data you do not store cannot leak.
- Use proven libraries for security features. Never design your own.

## Input and output

- Check type, length, format and range of all input on the server. Reject what does not match, instead of repairing it.
- Use parameterized queries. Never build a query, shell command or file path from input.
- Let the framework escape output. Treat every use of raw HTML as a security review item.
- Allow redirects and server-side requests only to destinations on a list.
- For uploads: limit the size, detect the type from the content, generate the file name, and serve them from a separate origin.

## Login and sessions

- Prefer passkeys or an established identity provider over passwords.
- If you store passwords: hash them with Argon2id, at least 19 MiB memory, 2 iterations and parallelism 1 ([OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)).
- Require at least 15 characters when the password is the only factor, and at least 8 with a second factor. Reject passwords from known leaks. Do not require character types or regular changes ([NIST SP 800-63B](https://pages.nist.gov/800-63-4/sp800-63b.html)).
- Keep the session in a cookie with the `__Host-` prefix, `Secure`, `HttpOnly` and `SameSite=Lax` or `Strict`. Never store session tokens in browser storage.
- Create a new session identifier at login and at every permission change. End the session on the server at logout.
- Limit attempts per account and per address. Give the same answer whether or not an account exists.

## Permissions

- Check permission on the server, in the function that reads or changes the data. Hiding a button or protecting a page is not access control.
- Check the specific record, not only the role: may this user see this order?
- Keep permission rules for a feature in one place, and test that forbidden access fails.
- In systems with several customers, add the customer to every query. Use database row-level rules as a second layer. In PostgreSQL, table owners [bypass them](https://www.postgresql.org/docs/current/ddl-rowsecurity.html) unless you use `FORCE ROW LEVEL SECURITY`.

## Requests from other sites

Protect every request that changes data: `SameSite` cookies, plus a check of `Sec-Fetch-Site` with `Origin` as the fallback ([OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)). Confirm that your framework does this. Do not assume it.

## Browser protection

Send these headers on every response:

- `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`.
- `Content-Security-Policy` that allows scripts only from your origin, plus hashes for static pages or nonces for rendered pages. Never use `unsafe-inline` for scripts.

Every third-party script can read everything on the page. Add one only with a decision record.

## Secrets

- Secrets come from the environment, never from the repository. Commit an example file with explained, empty values.
- Know which variables your build tool copies into browser code. Never give a secret that prefix.
- If a secret was exposed, replace it first and investigate second. Deleting the commit is not enough.

## Supply chain

- Commit the lockfile, and install exactly from it in CI.
- Wait a few days before installing new releases, and block install scripts that you did not approve.
- Pin CI actions to a full commit hash. Give CI tokens read access only, and add more per job.
- Never run code from an unknown pull request with access to secrets.

## Logs

Record login results, denied access and changes to permissions. Never record passwords, tokens, session identifiers or payment data.
