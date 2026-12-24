# 0006: Report the Content-Security-Policy before enforcing it

Status: accepted. Date: 2026-12-24.

## Context

The [security standards](../standards/security.md) ask for a policy that runs only our own scripts. The payment window of Midtrans, the analytics script and the video editor load code and files that we cannot fully test outside production. A rule that is too strict would stop payments.

## Decision

Pages that the server renders send the policy as `Content-Security-Policy-Report-Only`, with a new nonce for each response. Browsers send what it would block to `/api/csp-report`, which logs the rule, the origin and the section of the site. The policy is in `src/shared/http/content-security-policy.ts`.

The other headers of the standards are enforced now. The hosting platform sends `Strict-Transport-Security`.

## Rejected options

- **Enforce it now.** A mistake would break payments or recording for real customers.
- **A paid report service.** The logs of the hosting platform are enough for one policy.

## Consequences

- The policy protects nobody until it is enforced.
- Pages that the build renders (landing page, blog, terms, privacy) have no policy for scripts yet. They need hashes instead of a nonce.
- Browser extensions of visitors also cause reports. Ignore addresses that start with `chrome-extension`.

## Reconsider when

The reports of one week, with at least one payment and one recording, show nothing of ours. Then send the policy as `Content-Security-Policy` and add the hashes.
