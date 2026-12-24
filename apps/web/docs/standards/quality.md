# Quality

## Automated checks

One command runs every fast check locally, and CI runs the same command. A rule that no tool enforces will be broken.

Order checks from fastest to slowest: format and lint, types, unit tests, build, browser tests. Keep the full pipeline under 10 minutes. When it gets slower, find the slow step before you add machines.

The main branch must always be releasable. Fix or revert a broken main branch before other work.

## What to test

Test behavior that would hurt someone if it broke. Coverage percentage is not a goal.

| Kind            | Use for                                                     | Amount                    |
| --------------- | ----------------------------------------------------------- | ------------------------- |
| Static analysis | Types, forbidden imports, unused code                       | Everything                |
| Unit            | Rules, calculations, parsing, permission logic              | Every branch that matters |
| Integration     | Queries and server functions, against a real database       | Each data operation       |
| Browser         | The paths that earn money or that users cannot work without | A few per feature         |

- Test through the public interface. A test that breaks when you rename an internal function tests the wrong thing.
- Find elements the way users do: by role, label and text.
- Replace only systems you do not control. Use the real database.
- Tests do not depend on order, on the real time or on fixed delays.
- Fix every bug together with a test that fails without the fix.
- Fix or delete a test that fails at random on the day you notice it. People stop trusting the whole suite otherwise.

Do not test the framework, constant text or styling details.

## Performance

Set budgets when the project starts, and let CI fail when they are exceeded.

| Measure                   | Target for 75% of visits |
| ------------------------- | ------------------------ |
| Largest Contentful Paint  | 2.5 s or less            |
| Interaction to Next Paint | 200 ms or less           |
| Cumulative Layout Shift   | 0.1 or less              |

These are the [Core Web Vitals](https://web.dev/articles/vitals) limits. Also set a limit for the JavaScript per page.

- Measure first, change one thing, and measure again. Keep the numbers with the change.
- Test on a mid-range phone and a slow connection, not only on your computer.
- Images: correct size for each screen, modern format, width and height set. Load the main image first and everything below the screen later.
- Fonts: host them yourself, include only the characters you need, and preload at most one or two.
- Animate only `transform` and `opacity`. Prefer CSS over JavaScript.
- On the server, look for repeated queries and missing indexes before anything else.

## Accessibility

The minimum is WCAG 2.2 level AA. Automated tools find only part of the problems, so also check by hand:

- Everything works with the keyboard alone, and focus is always visible.
- Use native elements before custom ones: `button`, `a`, `dialog`, `select`.
- Every input has a label, and every meaningful image has a description.
- Touch targets are at least 24 by 24 pixels. Aim for 44.
- Users can stop anything that moves by itself for more than 5 seconds.
- Respect the reduced motion setting.
- The page works at 200% zoom and at 320 pixels wide.

## Search engines

- Each page has one address, one `h1`, its own title and description, and a canonical link.
- Content is in the HTML that the server sends.
- Unknown addresses return status 404, and moved pages return 301.
- Keep pages out of search results with `noindex`. Do not block them in `robots.txt`, because the crawler [must read the page](https://developers.google.com/search/docs/crawling-indexing/block-indexing) to see the instruction.
- Write for the visitor. Lists of keywords or cities [count as spam](https://developers.google.com/search/docs/essentials/spam-policies).

## Review

Review in this order: is it the right change, is it correct, is it safe, can it be simpler, is it tested? Style is the job of tools. Keep changes small enough to review in one sitting.
