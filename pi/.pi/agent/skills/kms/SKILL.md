---
name: kms
description: Use the local kms command when the user asks to delete the current Git worktree and close its Herdr workspace, tear down the current worktree workspace, or run kms. Dirty worktrees are preserved and their workspace stays open.
---

# kms

`~/bin/kms` removes the current linked Git worktree, then closes the current Herdr workspace. It keeps the Git branch and uses `fin rm` for Finni worktrees to also clean up fin state.

## Usage

Run only when the user explicitly requests this destructive cleanup. Verify that the current working directory is in the intended worktree and that `$HERDR_WORKSPACE_ID` identifies the intended workspace. Do not switch to another worktree while retaining an unrelated workspace ID.

```bash
pwd
git rev-parse --show-toplevel
printf '%s\n' "$HERDR_WORKSPACE_ID"
herdr workspace get "$HERDR_WORKSPACE_ID"
~/bin/kms
```

The command takes no arguments. Use `~/bin/kms --help` for usage.

## Safeguards

- Refuses the main checkout, directories outside a Git worktree, and terminals without a Herdr workspace ID.
- Warns and stops on staged changes, unstaged changes, or untracked files. Nothing is deleted and the workspace stays open.
- Does not force removal of locked worktrees. If removal fails, it does not close the workspace.
- Checks workspace availability before deletion; deletes the worktree before closing Herdr, since closing the workspace may terminate Pi and the shell.
- Preserves the branch. This is not branch deletion or a check that commits have been merged or pushed.

If it refuses, report the warning. Do not automatically stash, reset, clean, unlock, force-delete, or close the workspace separately to bypass the safeguards. Ask the user how to handle outstanding changes.

Explain the action before invoking it: successful execution may end the current session, so do not rely on sending a completion message afterward.
