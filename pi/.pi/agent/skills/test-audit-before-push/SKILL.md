---
name: test-audit-before-push
description: Use before every git push, including PR creation, PR updates, and automated commit-and-push workflows. Audit tests added or modified on the branch, remove low-value tests, and retain meaningful regression coverage. Also use when asked to audit test quality or remove unnecessary tests.
---

# Audit tests before pushing

Before every push, review the branch's test changes. Tests are not automatically valuable just because they pass or increase coverage. Prefer a small set of meaningful tests over boilerplate added to satisfy a testing ritual.

## Workflow

1. Inspect the working tree and branch diff against the PR base (or intended merge base). Include committed changes, not just unstaged edits. Identify tests added or modified for this task.
2. For each test, ask: **What plausible bug does this catch, beyond restating the implementation or checking behavior that did not change?** Consider its setup and maintenance cost.
3. Remove task-added tests that provide no meaningful protection. Simplify redundant cases or extend an existing test when that is enough. Preserve tests for actual business rules, regressions, validation, boundaries, and failure handling.
4. Remove fixtures, mocks, and imports made unused by your deletions. Leave unrelated existing tests alone; flag concerns rather than broadening the task. If a modified existing test is low-value, remove the unnecessary addition without discarding its original coverage.
5. Run relevant remaining tests and required repository checks. Inspect the final diff and briefly report removals and verification before pushing. Do not hide failures or delete tests merely to make checks pass.

## Usually low-value

- Tests that repeat a constant, enum value, or display mapping without exercising meaningful behavior.
- Mock-heavy tests that feed a value into an unchanged pass-through and assert the same value comes out.
- Tests that assert only mocked calls or implementation details, without protecting a meaningful contract or side effect.
- Repeated cases that exercise the same path without a distinct risk.
- Large snapshots or elaborate fixtures for trivial changes.

Example: adding `Rostered` to a shared enrollment enum and label mapping does not, by itself, justify new mocked service tests proving unchanged VF sync methods pass `Rostered` through. Typechecking and existing sync coverage may be sufficient. A real status translation, rejection rule, serialization boundary, or persistence bug would justify a focused test.

## Guardrails

- Judge behavior and risk, not test length. A short test can protect an important contract; a mocked interaction can protect a critical side effect.
- Do not remove meaningful coverage simply because production code is small or declarative.
- Do not replace removed tests with equally redundant tests just to maintain a count.
- Respect repository verification requirements and report any remaining validation gaps.
- This audit does not authorize a push by itself; follow the user's requested workflow and repository rules.
