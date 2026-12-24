# Decisions

## Default order

Choose the first option that meets the need:

1. Do nothing. Confirm that the problem exists now.
2. Use the platform: the language, the browser, the operating system, the database.
3. Use what the project already has.
4. Write a small amount of code that you fully understand.
5. Add a dependency.
6. Add a service that must be operated.

Each step costs more to maintain than the one before it.

## Dependencies

Add a dependency only when all of these are true:

- It solves a problem the project has today.
- Writing it yourself would take more than about a day, or would be unsafe. Always use proven libraries for cryptography, authentication, date and time zones, and parsing of untrusted formats.
- It is maintained: recent releases, security issues handled, more than one maintainer for critical parts.
- Its license allows your use.
- You measured what it adds to the browser download, the memory use or the install time.
- You know how you would remove it.

Prefer a library that you call over a framework that calls your code. Runtime dependencies need a stronger reason than development tools, because users pay for them.

Remove a dependency when its last strong use is gone.

## Abstractions

Repeat code until the third use. Two similar pieces often change for different reasons, and a wrong abstraction is harder to undo than repetition.

Create an abstraction when one of these is true:

- Three places need the same behavior, and they change together.
- A business rule must be applied the same way everywhere. Extract this one at the second use.
- You need to separate your logic from an external system, so you can test or replace it.

Remove an abstraction when callers need flags or special cases to use it. Copy the code back to the callers, then look for a better boundary.

Never add options, layers or interfaces for a future need that nobody has asked for.

## Infrastructure

Add infrastructure when a measurement shows that the current setup fails a stated requirement. "It will not scale" is not a measurement.

| Need                                     | Start with                         | Move on when                                              |
| ---------------------------------------- | ---------------------------------- | --------------------------------------------------------- |
| Pages with the same content for everyone | Static files                       | Content changes too often for a rebuild                   |
| Storage                                  | One relational database            | A measured query stays too slow after indexing            |
| Search                                   | Database text search               | Users need typo tolerance or ranking it cannot provide    |
| Cache                                    | HTTP caching                       | The database is the measured bottleneck                   |
| Background jobs                          | A table in the same database       | Job volume measurably slows down other queries            |
| Several servers                          | One larger server                  | One server cannot meet the load or the uptime requirement |
| Several services                         | One application with clear modules | Teams block each other, or a part needs different scaling |

## Reversible and irreversible choices

- **Easy to reverse** (file layout, a small library, a component design): decide quickly, and correct it later.
- **Hard to reverse** (data model, public URLs, public APIs, login method, framework, vendor with your data): compare at least two options, build a small test of the riskiest assumption, and write a decision record.

## Decision records

Write a record in `docs/decisions` when you:

- choose or replace a framework, database, vendor or hosting model,
- add a runtime dependency or a service,
- change a security model, a public contract or a quality budget,
- accept an exception to these standards.

Include the options you rejected and the condition that would make you change your mind. A record is one page at most.

Never rewrite an accepted record. Write a new one that replaces it, and link both.

## Evidence

Rank evidence in this order: a measurement in this project, official documentation, source code, a benchmark by others, an opinion. State which one you used. Mark assumptions as assumptions.
