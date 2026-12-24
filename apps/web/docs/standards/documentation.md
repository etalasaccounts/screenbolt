# Documentation

Write for a reader who is competent and new to the project. Every sentence must help them act or decide.

## Rules

- State things directly. No analogies, no metaphors, no filler.
- Use short sentences and common words. Explain a term once, or link to its definition.
- Give the reason for a rule when it is not obvious. Readers follow rules they understand and can judge exceptions.
- Say what to do, when to do it and what to avoid.
- Write each fact in one place, and link to it from elsewhere.
- Show an example when it is shorter than the explanation.

## What goes where

| Information                                | Place                |
| ------------------------------------------ | -------------------- |
| How to work in the repository              | `AGENTS.md`          |
| General engineering rules                  | `docs/standards`     |
| How to use this framework here             | `docs/stack`         |
| Why we chose something                     | `docs/decisions`     |
| Product facts, brand rules, open questions | `docs/project`       |
| Why this line is unusual                   | A comment next to it |

Do not document what the code, the types or a command already show. That text becomes wrong and nobody notices.

## Agent instructions

An agent reads `AGENTS.md` in every session, so each line costs attention.

- Keep it under 120 lines. Include only what applies to most tasks, and link to the rest with the task that needs it.
- Add a rule after an agent made the same mistake twice. First try to enforce it with a tool.
- Delete a rule when a tool enforces it or when it no longer applies.

## Keep it correct

- Change documentation in the same change as the behavior.
- Tests check that links, file paths and commands in documents exist, and that the standards stay general.
- If a document and the code disagree, find out which one is right. Then fix the other one.
