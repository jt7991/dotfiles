---
name: test-checkpoint
description: "Let Jacob choose permanent test coverage for a high-impact regression or when he explicitly asks for a checkpoint. Discard unrequested agent-authored tests during routine coding handoffs."
---

# Test Checkpoint

Jacob prefers to write most permanent tests himself. For routine changes, discard unrequested tests you wrote and finish the work without a checkpoint question. Use temporary tests when they materially help investigation. They do not need an extra run before removal. Run the validation the task and repository require.

## Clean up agent-authored tests

- Review the diff and original working-tree state to identify your unrequested test additions, including cases added to existing test files and any fixtures, snapshots, mocks, or configuration used only by those cases.
- Remove those additions before committing, publishing a PR, or handing back the change. Preserve existing tests, other contributors' work, and coverage Jacob explicitly requested or selected. If ownership is unclear, leave the test in place and flag it.
- Follow repository requirements for tests and verification. If a required test conflicts with Jacob's stated preference, explain the specific requirement.

## Ask about high-impact coverage

Use a checkpoint when Jacob explicitly asks or when you can name a plausible regression with serious consequences, such as losing customer data, breaking access control, or disrupting a critical workflow.

Once the change is concrete, ask one concise question. Describe the scenario, the expected observable behavior, and why it matters. Let Jacob choose the proposed test, write or specify his own, or skip optional coverage. Keep independent work moving and wait for an explicit choice before retaining optional tests. If Jacob selects coverage for you to implement, run the relevant checks and report what was retained.
