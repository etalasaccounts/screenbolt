# Architecture

## Structure by capability

Group code by what it does for the user, not by its technical type. A feature folder contains its interface, data access, logic and tests. One change then touches one folder.

```text
routes    entry points: one per URL or endpoint, with almost no logic
features  one folder per business capability
shared    code used by two or more features
```

Dependencies point in one direction: routes → features → shared.

- Features never import each other. When two features must work together, the route combines them and passes plain data.
- Shared code never knows about a feature.
- An automated test checks these rules, because reviewers miss violations.

## Module responsibilities

You must be able to describe a module in one sentence without "and". If you cannot, split it.

- **Entry points** read input, call a feature, and return output.
- **Logic** consists of functions that take values and return values. It does not read the clock, the network or the environment. Callers pass those in. This makes logic testable without mocks.
- **Adapters** talk to external systems. Each one converts foreign data into the project's own types, so a vendor change affects one file.

## Add a feature

1. Check whether an existing feature already owns this capability.
2. Create one folder with the fewest files that work. One file is a valid start.
3. Keep everything private to the folder until a route needs it.
4. Add tests for logic and for the main user path.
5. Move code to `shared` when a second feature needs it, not before.

## Change a feature

1. Find every caller of what you change.
2. If you must restructure first, do that in a separate change that keeps behavior the same.
3. Replace old code completely. Do not leave two ways to do the same thing.

## Remove a feature

Delete the folder, its routes, its tests, its configuration, its dependencies and its documentation in one change. Redirect public URLs that others may have linked. Keep data until a person confirms that it can be deleted. Version control keeps the old code, so never comment code out.

## State

Store each fact in one place, and calculate everything else from it. Pick the first place that fits:

1. The URL, for anything a user may share, bookmark or reach with the back button: filters, tabs, page numbers.
2. The server, for data that outlives the visit. The browser holds a cached copy, not a second original.
3. The component that uses it.
4. The closest common parent, when two components need it.
5. A shared store, only when many distant components change the same value often.

## Growing without rewrites

Change the structure when a signal appears, not in advance.

| Signal                                                    | Response                                            |
| --------------------------------------------------------- | --------------------------------------------------- |
| A file is hard to read in one pass, often above 300 lines | Split it by responsibility                          |
| A feature folder has more than about 15 files             | Create subfolders by sub-capability                 |
| Two features always change together                       | Merge them                                          |
| `shared` contains code with business rules                | Move it to the feature that owns the rule           |
| Several applications need the same code                   | Move it to a package in the same repository         |
| Teams wait for each other's releases                      | Consider a separate service, with a decision record |

Start with one deployable application. Service boundaries are hard to choose before the domain is understood, and expensive to move ([Fowler, Monolith First](https://martinfowler.com/bliki/MonolithFirst.html)).

Replace a large part step by step: put a boundary around the old part, build the new part behind the same boundary, move callers one at a time, then delete the old part. Keep every step releasable.

## Technical debt

Technical debt is a shortcut that makes later changes slower. Take one only on purpose:

- Write a comment at the place in the code: what is missing, why, and what event makes it a problem.
- Pay it before you build on top of it.

Signs of unplanned debt: the same bug returns, small changes touch many files, people avoid a file, tests fail at random, or documentation contradicts the code. Fix the cause as part of the next change in that area.
