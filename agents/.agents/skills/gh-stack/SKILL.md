---
name: gh-stack
description: Use `gh stack` whenever the user mentions a PR stack, stacked PRs, or asks to create, inspect, modify, submit, sync, rebase, navigate, merge, or otherwise manage a stack of pull requests.
---

Use the installed `gh stack` extension for every PR-stack operation.

1. Run `gh stack view` to understand the current stack when context is needed.
2. Run `gh stack <command> --help` before using an unfamiliar stack command.
3. Perform stack operations with the matching `gh stack` command, such as `init`, `add`, `modify`, `submit`, `sync`, `rebase`, `checkout`, `merge`, or the navigation commands.
4. Verify the resulting stack with `gh stack view`.

Use ordinary `gh pr` commands only for PR work that `gh stack` does not support.
