# 0004: 215 kB of JavaScript per page

Status: accepted. Date: 2026-12-24.

## Context

The [quality standards](../standards/quality.md) ask for a limit on the JavaScript of each page, checked in CI. Measured on this date, compressed with gzip:

| Page                        | Size          |
| --------------------------- | ------------- |
| Library (`/d`)              | 203 kB        |
| Landing page                | 194 kB        |
| Shared video (`/watch/$id`) | 188 kB        |
| Every other page            | 182 to 187 kB |

About 180 kB is the same on every page: React, the router, the query library and the recording panel.

## Decision

A page may load at most 215 kB. `scripts/check-bundle.mjs` counts the scripts of a page and everything they import, and CI fails above the limit. Code that loads later, such as the video editor, does not count.

## Rejected options

- **A budget for each page.** The pages differ by 21 kB, so one number is enough.
- **A lower budget now.** It would fail today. The shared part has to shrink first.

## Consequences

- A new library in the shared part shows up in the pull request that adds it.
- The limit leaves 12 kB, so a larger feature must load later or replace something.

## Reconsider when

The shared part gets smaller. Lower the limit in the same change.
