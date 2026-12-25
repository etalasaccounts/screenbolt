# 0007: Screenshots of client websites with html2canvas-pro

Status: accepted. Date: 2026-12-25.

## Context

Website feedback shows a button on a client's website. When the client clicks something and types, the team gets the comment with a screenshot. The code runs on a page that we do not own: it must stay small, must not change the page, and must work under a strict `Content-Security-Policy`.

A browser has no way to photograph a page without asking the visitor to share the screen. So a library must draw the page again on a canvas.

We tried four libraries on four pages: a plain page, one with a strict policy, one with modern colors and one with shadow DOM.

| Library           | Result                           | Size, compressed |
| ----------------- | -------------------------------- | ---------------- |
| html2canvas-pro   | Right on all four, 330 to 733 ms | About 75 kB      |
| @zumer/snapdom    | Nothing under a strict policy    | About 130 kB     |
| modern-screenshot | Stopped or gave a black picture  | Not measured     |
| html-to-image     | Failed                           | Not measured     |

## Decision

`/feedback.js` is one script without a framework. It loads `/feedback-capture.js`, which holds html2canvas-pro, when the client places the first comment. `scripts/build-feedback.mjs` builds both into `public`, which git ignores.

A comment is saved without its screenshot when the screenshot fails.

## Rejected options

- **The other libraries.** See the table.
- **Ask to share the screen.** Clients would see a permission window for every comment, and phones do not have it.
- **A browser on our server.** It cannot open pages behind a login or show what the client sees, and it costs money for each picture.
- **React in the script.** It is larger than all of `feedback.js`.

## Consequences

- Images from another website without CORS headers are blank in the screenshot.
- Fixed backgrounds and `backdrop-filter` look different.
- The website's policy must allow our address in `script-src`, `connect-src` and `font-src`. The setup page has the text to copy.
- `feedback.js` has no version in its name, because it stands in the code of our customers. Its endpoints under `/api/feedback` must keep working for a browser that still has the previous file.

## Reconsider when

Teams report wrong screenshots often, or browsers offer a way to photograph a page without a permission window.
