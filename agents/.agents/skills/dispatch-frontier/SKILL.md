---
name: dispatch-frontier
description: Launch the unblocked frontier of Markdown tickets from ~/notes/Work/Finni/Projects in dedicated Finni worktrees and Herdr workspaces.
disable-model-invocation: true
---

# Dispatch Frontier

Launch ready tickets; leave implementation, review, and merging to their dedicated sessions.

## Arguments

The first argument identifies the feature under `~/notes/Work/Finni/Projects`:

- a bare feature name such as `supervisor-info` resolves to `~/notes/Work/Finni/Projects/supervisor-info`
- a feature directory such as `~/notes/Work/Finni/Projects/supervisor-info` resolves its `issues/` child
- an issues directory such as `~/notes/Work/Finni/Projects/supervisor-info/issues` is used directly

Ticket files and dispatch metadata stay under `~/notes/Work/Finni/Projects/<feature>/issues/`; the skill does not create repository-local ticket files.

Optional arguments:

- `--max <count>` — maximum tickets to launch; default `3`
- `--base <branch>` — local integration branch each ticket branches from; default the current branch
- `--dry-run` — show the frontier and launch commands without changing tickets or creating workspaces

## Steps

### 1. Establish the dispatch context

Resolve the feature argument under `~/notes/Work/Finni/Projects`, then resolve its `issues/` directory and make every ticket path absolute. Confirm the resolved feature directory is inside `~/notes/Work/Finni/Projects`. Run `~/bin/fin --help` and `~/bin/fin here` before relying on its interface.

Require all of the following:

- the `~/notes/Work/Finni/Projects` feature directory and its issues directory exist
- the issues directory contains one Markdown file per ticket
- the current checkout is a Finni worktree on a named branch
- the captured base is a local named branch other than `main` or `master`
- the captured base is attached to exactly one Finni worktree
- the base worktree has no tracked or staged changes
- `/Users/jacobtraunero/.agents/skills/implement/SKILL.md` exists
- `--max` is a positive integer

Use the current branch as the base unless `--base` was supplied. Require `--base` to name a local branch rather than a SHA or remote ref. Capture the base once so every ticket in this dispatch starts from the same non-main integration branch and records it for `/land-ticket`.

Stop and report the failed precondition before changing any ticket. The step is complete when the issues directory, base ref, concurrency cap, and implement-skill path are unambiguous.

### 2. Calculate the frontier

Read every ticket. A ticket is in the frontier only when:

- its `**Status:**` is exactly `ready-for-agent`; and
- its `**Blocked by:**` is `None — can start immediately`, or every referenced ticket has `**Status:** done`.

Treat ticket numbers in `Blocked by` as the dependency identifiers. Stop on duplicate ticket numbers, missing blocker tickets, malformed status fields, or cycles involving otherwise-open tickets. Never infer completion from numbering, branches, commits, or Herdr state.

Sort the frontier by ticket number and select at most `--max`. If it is empty, report why each open ticket is not ready and finish without side effects.

For each selected ticket derive:

- the ticket number and title from its heading
- the feature slug from the feature-directory name
- a short kebab-case ticket slug
- branch `${FIN_AI_BRANCH_PREFIX:-jacob}/<feature-slug>-<number>-<ticket-slug>`
- workspace title `<number> - <ticket title>` (ASCII punctuation keeps the Herdr launch command portable)

Reject a derived branch that already exists unless the same ticket already records that branch; report the inconsistent ticket instead of launching a duplicate worker.

With `--dry-run`, print the selected tickets, blockers, base, branches, and exact `fin ai` commands, then finish. Otherwise continue. The step is complete when every selected ticket has one collision-free launch plan.

### 3. Claim and launch each ticket

Process the selected tickets in order. Before launching one, change:

```markdown
**Status:** ready-for-agent
```

to:

```markdown
**Status:** in-progress
**Branch:** `<derived branch>`
**Parent branch:** `<captured base branch>`
```

Then run:

```bash
~/bin/fin ai \
  --branch <derived-branch> \
  --base <captured-base> \
  --title "<number> - <ticket-title>" \
  "<worker-prompt>"
```

The worker prompt must name the absolute ticket path and say:

> This is an explicit user invocation of the implement skill. Before editing, read `/Users/jacobtraunero/.agents/skills/implement/SKILL.md` and follow it completely for the work described in `<absolute-ticket-path>`. The ticket is the scope and acceptance contract. Escalate any unapproved product, scope, or architecture decision instead of guessing. Complete the implement skill, including its tests, review, and commit. Leave the committed branch for the coordinator; do not push or merge it.

Quote all shell arguments safely. A successful `fin ai` call must leave the derived branch attached to a worktree, report an opened Herdr workspace, and produce a detected Pi agent for that worktree in `herdr agent list`. Treat an unknown agent, a shell continuation prompt, or a Pi trust prompt as an incomplete launch and surface it instead of reporting success. If launch fails, restore that ticket to `ready-for-agent`, remove the added `Branch` and `Parent branch` lines, preserve any partial worktree for diagnosis, record the failure, and continue with the remaining selected tickets.

The step is complete when every selected ticket is either verified as launched and remains `in-progress`, or has been restored to `ready-for-agent` with its launch failure recorded for the final report.

### 4. Report the fleet

Return one concise table containing ticket number, title, branch, worktree, and launch result. Include failed preconditions or partial workspaces requiring attention.

Finish after reporting. Dispatch does not monitor workers, review diffs, merge branches, mark tickets done, remove worktrees, or dispatch newly unblocked tickets automatically.
