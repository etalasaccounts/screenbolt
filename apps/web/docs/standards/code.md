# Code

Write code that a new reader understands without asking. Clear code beats short code, and simple code beats flexible code.

## Naming

- Name things after the business concept, and use the same word everywhere. Do not call one thing "order", "purchase" and "transaction".
- Functions start with a verb: `calculateTotal`. Booleans read as a statement: `isVisible`, `hasStock`.
- Include the unit: `timeoutMs`, `priceInCents`.
- Avoid names that say nothing: `utils`, `helpers`, `manager`, `data`, `handle`.
- Files use `kebab-case` and are named after what they export.

## Functions and files

- One function does one job at one level of detail.
- Return early for special cases, so the main path has no nesting.
- Pass an object when a function needs more than three values or any boolean.
- Export only what others use. Use named exports, so a rename is visible at every import.
- Do not create files that only re-export other files. They hide dependencies and slow down tools.

## Types

- Turn on the strictest compiler settings when the project starts. They are hard to add later.
- Make invalid states impossible to express. Prefer `{ status: 'sent', sentAt }` or `{ status: 'draft' }` over optional fields that depend on each other.
- Check data at the boundary (forms, requests, files, environment, external APIs), and convert it to a precise type. Trust that type inside.
- Never silence the type checker with `any`, a cast or a non-null assertion. If a library forces it, isolate it in one function and explain why.
- Derive types from one source, such as a schema, instead of writing the same shape twice.

## Errors

- **Expected failures** (invalid input, out of stock, not found) are normal results. Return them as values that the caller must handle.
- **Unexpected failures** (bugs, broken connections) are exceptions. Let them reach one central handler that logs them and shows a general message.
- Never catch an error only to ignore it or log it and continue.
- An error message says what happened and what the reader can do. Users never see internal details.
- Set a time limit on every network call. Retry only operations that are safe to repeat, with growing delays and a maximum.

## Comments

Explain why, not what. Good reasons for a comment: a constraint from outside the code, a surprising choice, a link to a specification or bug.

Delete comments that repeat the code. Do not leave a TODO without the event that makes it necessary.

## Consistency

A formatter and a linter decide style. Do not discuss style in reviews. If you want a rule, automate it.

Follow the existing pattern even if you prefer another one. To change a pattern, change it everywhere in one separate change.
