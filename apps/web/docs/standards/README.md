# Engineering standards

These documents guide decisions in any software project. They name no product and no framework. A test checks the framework names.

| Document                          | Answers                                              |
| --------------------------------- | ---------------------------------------------------- |
| [Decisions](decisions.md)         | Should we add this? Which option do we choose?       |
| [Architecture](architecture.md)   | Where does code go, and how does the structure grow? |
| [Code](code.md)                   | How do we write and name things?                     |
| [Data](data.md)                   | How do we store, expose, cache and process data?     |
| [Security](security.md)           | What must always be protected, and how?              |
| [Quality](quality.md)             | What do we test and measure?                         |
| [Operations](operations.md)       | How do we release, observe and scale?                |
| [Documentation](documentation.md) | What do we write down?                               |

## Which rules apply

Rules apply when their subject exists. A site without login skips the login rules.

"Must" and "never" are requirements. An exception needs a decision record. Everything else is a default: follow it unless you can name a concrete reason not to.

## Keep projects in step

These documents and the two tests that enforce them are identical in every project. Do not edit them for one project. Write a decision record for an exception.

When a project teaches you a better general rule, change it in the template repository first. Then update each project:

```sh
git fetch https://github.com/hanifstudio/niposcript.git main
git restore --source=FETCH_HEAD --staged --worktree docs/standards tests/docs.test.ts tests/architecture.test.ts
```

Read the changes with `git diff --staged` before you commit them.
