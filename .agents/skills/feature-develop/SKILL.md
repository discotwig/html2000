---
name: feature-develop
description: "Use this when implementing a new feature in this project. Follow a test-first workflow: document the feature, write failing tests for the exact desired behavior, implement the feature, run tests, iterate until passing, then commit the completed feature."
---

# Feature Develop

Use this skill when the user asks to implement a new feature or a clearly scoped behavior change in `html2000`.

This workflow is intentionally disciplined:

1. document the feature;
2. write failing tests for exactly the desired functionality;
3. implement the feature;
4. run the tests;
5. make small adjustments until tests pass;
6. commit the completed feature.

Do not skip the test-first sequence unless the user explicitly asks you to.

---

## Project Context

Before developing a feature, read the project guidance:

- `ARCHITECTURE.md`
- `IMPLEMENTATION_PLAN.md`
- `CLAUDE.md`, if present

Respect the non-negotiable rules of `html2000`:

- no CSS in v1;
- no client-side JavaScript in v1;
- server-rendered HTML;
- links go to existing pages;
- forms create new pages;
- strict parent/child hierarchy;
- no sibling links by default;
- no app-level search in v1;
- no deletion in v1;
- no public sharing in v1;
- no user accounts in v1;
- AI-generated HTML is untrusted and must be sanitized.

If a requested feature conflicts with these rules, pause and explain the conflict before implementing.

---

## Workflow

### 1. Clarify and Document the Feature

Start by making the desired behavior explicit.

If the request is ambiguous, ask only the minimum necessary clarifying questions.

Then document the feature in the most appropriate place:

- update `IMPLEMENTATION_PLAN.md` if the feature changes the plan;
- update `ARCHITECTURE.md` only if the feature changes architectural rules or product decisions;
- add or update inline project documentation only when it helps future implementation.

The documentation should describe:

- what behavior should exist;
- what behavior should not exist;
- relevant routes, data model changes, or rendering changes;
- tests that should prove the feature works.

Keep documentation concise and specific.

---

### 2. Write Failing Tests First

Before implementing the feature, write tests for exactly the behavior the feature needs.

The tests should be narrow and purposeful.

Prefer tests that verify architectural rules as observable behavior, for example:

- a route returns the expected status;
- a form posts to the correct URL;
- generated HTML contains no CSS or JS;
- a child page appears below its parent;
- siblings are not rendered;
- sanitizer removes disallowed HTML;
- invalid AI output does not create a page.

Run the targeted tests and confirm they fail for the expected reason.

If no test framework exists yet:

1. add the smallest reasonable test setup for the current stack;
2. create the failing tests;
3. run them;
4. confirm the failure.

Do not implement the feature before creating the failing tests.

---

### 3. Implement the Feature

Implement the smallest correct change that satisfies the documented behavior and tests.

Guidelines:

- keep changes focused;
- follow existing project style;
- avoid unrelated refactors;
- avoid broad abstractions until needed;
- preserve the zero-CSS, zero-client-JS constraints;
- keep app-owned HTML separate from AI-generated fragments;
- escape app-owned text output;
- sanitize AI-generated HTML before storage or rendering;
- use normal GET/POST/redirect flows.

If implementation reveals that the feature documentation or tests are wrong, update them deliberately and explain why.

---

### 4. Run Tests

Run the most specific relevant test command first.

Then run broader tests if they exist and are appropriate.

Examples:

```sh
npm test
npm run test:unit
npm run test:integration
```

Use the project’s actual commands once they exist. Do not invent commands without checking `package.json` or project docs.

Record the exact command and result for the final response.

---

### 5. Iterate in Small Steps

If tests fail:

1. inspect the failure;
2. identify the smallest likely fix;
3. apply the fix;
4. rerun the relevant tests;
5. repeat until passing.

Do not rewrite large sections just to satisfy a test.

Do not weaken or remove meaningful tests unless they are demonstrably testing the wrong behavior.

---

### 6. Commit the Feature

After tests pass, commit the completed feature.

Before committing:

- inspect the diff;
- ensure no secrets are included;
- ensure generated/local files are not accidentally committed;
- ensure documentation, tests, and implementation are all included.

Use a concise commit message that describes the feature.

Examples:

```sh
git add ARCHITECTURE.md IMPLEMENTATION_PLAN.md src test package.json
GIT_EDITOR=true git commit -m "Implement root page creation"
```

Only commit after tests pass, unless the user explicitly asks for a work-in-progress commit.

If committing fails because git identity is not configured or another repo issue exists, report the exact issue and stop after leaving the working tree ready to commit.

---

## Final Response Format

When the feature is complete, summarize:

- what was documented;
- what tests were added;
- what implementation changed;
- what test command passed;
- the commit hash/message, if commit succeeded.

If anything could not be completed, state clearly:

- what remains;
- why it remains;
- what command or error blocked progress.
