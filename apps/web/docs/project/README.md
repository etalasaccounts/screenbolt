# Project notes

Facts about this product that the code does not show.

## Business

Screenbolt records the screen and camera, in the browser or with a Chrome extension, and shares the video with a link. Plans are Free and Premium. Premium costs Rp99.000 for each person for a month, or Rp990.000 for a year, paid through Midtrans. It does not renew by itself.

Open question for the owner: which visitor action counts as success?

## Where to change content

| Content           | File                            |
| ----------------- | ------------------------------- |
| Landing page      | `src/features/landing`          |
| Blog posts        | `src/features/blog/posts.json`  |
| Terms and privacy | `src/features/legal`            |
| Plan limits       | `src/features/billing/plans.ts` |
| Colors and fonts  | `src/styles/app.css`            |

## Website feedback

A team adds a website and pastes one line of code. Clients then click the page and type, and the comments land in `/d/feedback`. The code is in `src/features/website-feedback`:

- `script` runs on the client's website. It has no framework and imports nothing from the app. See [0007](../decisions/0007-screenshots-of-client-websites.md).
- `team` holds the screens for the team.
- The endpoints for clients are under `/api/feedback` and need no login. The code of the website and a random token of the browser identify them. The endpoints for the team are `/api/websites` and `/api/feedback-comments`.

A comment goes to GitHub, Linear or email through an address that opens a filled-in issue or message. The person sends it from their own account, so we hold no access to those services. Nothing is sent on its own.

A removed website keeps its comments. A blocked visitor can still see the website, but sends nothing.

## Design

The owner approved the design of every page in December 2026. Its colors and fonts are in `src/styles/app.css`, and its buttons, fields, messages and drawings in `src/shared/ui`.

How things move and answer is in `src/styles/app.css` too. Give `pressable` to anything that someone clicks, `field` to an input or the box around it, and `pop-up` to a popover. Every focus ring comes from one rule, so a component sets no outline of its own. On something dark, set `--focus-ring` to white.

The photos in `src/features/landing/images` and `src/shared/ui/images` are temporary.

## Below the standards

The move to features kept behavior the same, so these gaps remain. Remove a line when it is fixed.

- Someone who forgets their password cannot set a new one. That needs a service that sends email.
- The browser tests record with a pretend camera, microphone and tab. They do not cover uploads in parts, Google login or payments. Check those by hand.
- `style` attributes set icon sizes, and the `Content-Security-Policy` for scripts only reports. See [0006](../decisions/0006-content-security-policy.md).
- `nitro` is a release candidate, because version 3 has no stable release. See [0002](../decisions/0002-tanstack-start.md).
