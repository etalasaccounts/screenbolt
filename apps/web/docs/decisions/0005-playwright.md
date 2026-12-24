# 0005: Playwright for browser tests

Status: accepted. Date: 2026-12-24.

## Context

The [quality standards](../standards/quality.md) ask for browser tests of the paths that users cannot work without. The repository had none, so sign-up, login and video links were checked by hand.

## Decision

`@playwright/test` runs a few tests in Chromium against the production build and a real PostgreSQL database, also in CI. The tests cover login, video links, the video PIN and workspace membership.

## Rejected options

- **Cypress.** It runs inside the page, which makes a test with two people at once harder. Two of our tests need that.
- **Vitest browser mode.** It tests components, not the built app with its server.

## Consequences

- CI downloads Chromium in every run.
- Nothing here tests recording, uploads, Google login or payments. They need vendors, and still need a check by hand.

## Reconsider when

The browser tests take more than two minutes or fail at random.
