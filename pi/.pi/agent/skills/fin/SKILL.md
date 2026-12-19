---
name: fin
description: Use the local `fin` shell tool to manage Finni checkouts, worktrees, AI task workspaces, env symlinks, shared dependencies, stable ports, and dev process startup. Use when work involves Finni worktree setup, local dev environment prep, opening a task-specific Pi workspace, or starting app/backend processes.
---

# fin

Use the local `fin` tool at `~/bin/fin` for Finni repo/worktree setup and local dev orchestration.

## When to use this skill

Use this skill when the task involves:
- creating or switching Finni worktrees
- checking whether a checkout is ready to use
- symlinking local env files into a worktree
- linking or installing `node_modules` for a worktree
- building shared workspace dependencies
- assigning or inspecting stable local ports
- opening or starting local Finni app stacks
- creating a task-specific Herdr workspace with Pi in the correct worktree

Prefer `fin` over ad hoc shell commands when it already covers the workflow.

## First step

Before using `fin`, inspect its current interface:

```bash
~/bin/fin --help
```

If you are inside a Finni checkout or worktree, also inspect the current context:

```bash
~/bin/fin here
```

## Important commands

```bash
~/bin/fin here
~/bin/fin doctor [root]
~/bin/fin env [root]
~/bin/fin prep [root]
~/bin/fin deps [root]
~/bin/fin ports [root]
~/bin/fin open [--print] <mc|mission-control|den|fotivity> [root]
~/bin/fin start [--print] <shared|backend|mc|mission-control|den|orbit|fotivity> [root]
~/bin/fin wt <branch> [--base <ref>] [--dry-run]
~/bin/fin ws [--print] [--dry-run] [--base <ref>] [branch|root]
~/bin/fin ai [--no-pi] [--branch <branch>] [--base <ref>] [--title <title>] [--dry-run] [task text...]
```

## What the commands are for

- `here`: show the current Finni repo/worktree context
- `doctor`: verify a checkout is ready to use
- `env`: symlink known local env files from `~/finni`
- `prep`: link `node_modules` from `~/finni`, or install if needed
- `deps`: build shared workspace dependencies
- `ports`: inspect or assign stable ports for a checkout
- `open`: open a Herdr workspace for a dev stack
- `start`: start a single dev process using the checkout's stable ports
- `wt`: create or switch a worktree under `~/worktrees/finni`
- `ws`/`workspace`: open a simple Herdr workspace in an existing worktree, or create/switch one from a branch first
- `ai`: create/switch a worktree, open a titled Herdr workspace, and start Pi with a task prompt. When `--branch` is omitted, it asks Pi (`openai-codex/gpt-6.1-sol` by default) for a short branch title and uses `jacob/<title>`.

## Preferred workflow patterns

### Create a new worktree

1. Preview if helpful:
```bash
~/bin/fin wt <branch> --dry-run
```
2. Create/switch the worktree:
```bash
~/bin/fin wt <branch>
```
3. Verify it:
```bash
~/bin/fin here
~/bin/fin doctor
```
4. If needed, prepare it:
```bash
~/bin/fin env
~/bin/fin prep
~/bin/fin deps
```

### Open a simple Herdr workspace

Interactively pick an existing worktree:
```bash
~/bin/fin ws
```

Create/switch a worktree for a branch and open Herdr there:
```bash
~/bin/fin ws <branch>
```

Open a specific worktree path:
```bash
~/bin/fin ws ~/worktrees/finni/<worktree-name>
```

### Start AI work in a dedicated worktree

Start Pi with a task prompt:
```bash
~/bin/fin ai "Short task description"
```

Open the worktree/Herdr workspace without starting Pi:
```bash
~/bin/fin ai --no-pi "Short task description"
```

Preview without creating the worktree or opening Herdr:
```bash
~/bin/fin ai --dry-run "Short task description"
```

By default, new branches are based off `origin/main`. If `--branch` is omitted, the branch is `jacob/<pi-generated-title>`. For dependent work, pass the parent branch/ref explicitly:
```bash
~/bin/fin ai --base <parent-branch-or-ref> "Short task description"
```

Use `--branch <branch>` when you want to skip generated branch naming or need a specific branch name.

### Prepare an existing worktree

```bash
~/bin/fin doctor
~/bin/fin env
~/bin/fin prep
~/bin/fin deps
```

### Start local development

First inspect assigned ports:
```bash
~/bin/fin ports
```

Then either open a Herdr workspace:
```bash
~/bin/fin open mc
~/bin/fin open den
~/bin/fin open fotivity
```

Or start one process:
```bash
~/bin/fin start backend
~/bin/fin start mc
~/bin/fin start den
~/bin/fin start orbit
~/bin/fin start fotivity
~/bin/fin start shared
```

## Herdr pane operations

This environment uses Herdr, not cmux. When `$HERDR_ENV=1`, use the Herdr CLI and the IDs in `$HERDR_WORKSPACE_ID`, `$HERDR_TAB_ID`, and `$HERDR_PANE_ID`.

`fin start` runs in the current terminal; it does not create a pane. When the user asks to start processes in separate panes, split the current Herdr pane and run one command in each new pane:

```bash
pane_json=$(herdr pane split "$HERDR_PANE_ID" --direction right --cwd "$PWD" --no-focus)
pane_id=$(printf '%s' "$pane_json" | jq -r '.result.pane.pane_id')
herdr pane rename "$pane_id" den
herdr pane run "$pane_id" "$HOME/bin/fin start den"
```

Useful commands:

```bash
herdr pane list --workspace "$HERDR_WORKSPACE_ID"
herdr pane process-info --pane "$HERDR_PANE_ID"
herdr pane read "$HERDR_PANE_ID" --source recent-unwrapped --lines 50 --format text
herdr pane split "$HERDR_PANE_ID" --direction right --cwd "$PWD" --no-focus
herdr pane run <pane-id> "$HOME/bin/fin start backend"
herdr pane rename <pane-id> backend
```

Before starting another copy, inspect existing panes and assigned ports. Reuse a pane if the requested process is already running there.

## Guidelines

- Prefer `~/bin/fin` explicitly instead of assuming shell aliases.
- Run `~/bin/fin --help` if there is any uncertainty about flags or arguments.
- Run `~/bin/fin here` before making assumptions about the current checkout.
- Use `fin` for worktree/dev-env setup instead of reproducing its logic manually.
- If `fin` does not cover the requested operation, say so and fall back to normal shell commands.
