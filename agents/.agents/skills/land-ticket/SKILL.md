---
name: land-ticket
description: Merge the current ticket branch into its recorded non-main parent branch, resolve conflicts, mark its local Markdown ticket done, and optionally remove its worktree and workspace after confirmation.
disable-model-invocation: true
---

# Land Ticket

Land exactly one completed ticket from inside its ticket worktree.

## Invocation

Invoke without arguments while the current checkout is the ticket branch:

```text
/skill:land-ticket
```

The ticket is discovered from its exact `**Branch:**` metadata under `~/notes/Work/Finni/Projects/*/issues/*.md`.

## Steps

### 1. Establish the ticket branch

Read the current Git context and require all of the following:

- the current directory is a Git worktree on a named branch
- the current branch is not `main` or `master`
- the ticket worktree has no staged, unstaged, or untracked changes
- exactly one ticket under `~/notes/Work/Finni/Projects/*/issues/*.md` contains an exact `**Branch:**` value matching the current branch
- that ticket has `**Status:** in-progress`
- that ticket contains exactly one `**Parent branch:**` value
- `/Users/jacobtraunero/.agents/skills/resolving-merge-conflicts/SKILL.md` exists

Stop before changing anything when a precondition fails. The step is complete when the current branch resolves to one in-progress ticket and one recorded parent branch.

### 2. Protect the parent

Normalize the recorded parent as a local branch name. Reject `main`, `master`, `origin/main`, `origin/master`, and any `refs/heads/*` or `refs/remotes/*` form of those branches. Also require:

- the parent differs from the ticket branch
- `refs/heads/<parent>` exists locally
- the parent branch is attached to exactly one existing Git worktree, matched by the full `branch refs/heads/<parent>` porcelain line rather than a branch-name prefix
- the parent worktree differs from the ticket worktree
- the parent worktree has no staged, unstaged, or untracked changes
- `herdr agent list` shows no agent in the parent worktree with status `working`
- the ticket and parent share a merge base
- the ticket branch contains at least one commit not already reachable from the parent, unless the parent already contains the complete ticket branch

The branch name is the safety boundary: never substitute `main` because the recorded parent is missing, detached, unavailable, or ambiguous. The step is complete when one clean, non-main parent worktree is proven.

### 3. Show the landing scope

Read the ticket number and title from its heading. Report:

- ticket file
- ticket branch and HEAD
- parent branch, worktree, and HEAD
- commits unique to the ticket branch
- diff stat from the merge base to the ticket branch

The manual skill invocation authorizes landing; ask only when the metadata or Git state is ambiguous. The step is complete when the exact branch and commit range to land are visible.

### 4. Merge in the parent worktree

If the ticket branch is already an ancestor of the parent, treat the code as already landed and continue to status reconciliation.

Otherwise run the equivalent of:

```bash
git -C <parent-worktree> merge --no-ff <ticket-branch> -m "Merge ticket <number>: <title>"
```

If the merge produces conflicts and `MERGE_HEAD` exists, this is an explicit invocation of the conflict procedure: read `/Users/jacobtraunero/.agents/skills/resolving-merge-conflicts/SKILL.md` and follow it completely in the parent worktree. Use the ticket, both branches’ commits, and the originating spec or issue as primary sources. Resolve every hunk without inventing behavior, run the relevant typecheck/tests/format checks, stage the resolutions, and finish the merge commit. Keep the ticket `in-progress` if a non-conflict Git failure prevents completion.

After the merge and any conflict resolution, verify that the ticket branch HEAD is an ancestor of the parent branch HEAD, the parent has no unmerged paths or `MERGE_HEAD`, and the parent worktree is clean. The step is complete only when the parent contains the entire ticket branch and the conflict-resolution checks pass.

### 5. Mark the ticket done

Only after the ancestry verification, change the ticket’s exact status line from:

```markdown
**Status:** in-progress
```

to:

```markdown
**Status:** done
```

Keep its `Branch` and `Parent branch` metadata as the landing record. Verify the ticket now has exactly one `done` status. The step is complete when both Git ancestry and ticket status agree that the ticket landed.

### 6. Report

Return the ticket number/title, ticket branch, parent branch, parent merge commit, ticket path, conflicts resolved, and validation commands run. Report the newly unblocked frontier by reading sibling tickets’ blocker/status fields.

Do not push, open a PR, delete the branch, or dispatch the next frontier. Keep the ticket worktree and Herdr workspace in place until the user answers the cleanup question.

### 7. Offer cleanup

After the landing report, ask exactly:

> would you like to delete this worktree and workspace

Wait for the user's answer and do not infer consent. If the user says yes, require exactly one entry in `herdr agent list` whose `cwd` is the ticket worktree. Capture that entry's workspace ID, verify the ticket worktree is still clean, and verify its exact `git worktree list --porcelain` record still names the landed ticket branch.

From the already-verified parent worktree, remove the ticket worktree directly with Git, then close only its Herdr workspace:

```bash
cd <parent-worktree>
git worktree remove <ticket-worktree>
herdr workspace close <workspace-id>
```

Do not use `herdr worktree remove`; the ticket checkout may not be a Herdr-managed worktree. Do not force Git removal. If Git removal fails, leave the workspace open and report the failure. Close the Herdr workspace last because doing so may end the Pi session.

This cleanup must remove only the ticket worktree and its Herdr workspace. Keep the ticket branch and all landing metadata. Do not push, open a PR, dispatch another ticket, or perform any other cleanup. Do not require a follow-up report after closing the workspace.

If the user declines or gives any answer other than an unambiguous yes, leave the worktree and workspace in place and make no cleanup changes.
