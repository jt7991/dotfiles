---
name: session-pickup-doc
description: Resume work from a handoff document in ~/notes/Work/Finni. Use at the start of a new session/worktree when the user asks to pick up, resume, continue from a handoff, or load previous session context.
---

# Session Pickup Doc

Use this skill to resume work in a new session or worktree from a handoff document created by the `session-handoff-doc` skill.

## Source Location

Read handoff documents from:

```text
/Users/jacobtraunero/notes/Work/Finni
```

Common filenames include:

```text
/Users/jacobtraunero/notes/Work/Finni/**/*handoff*.md
```

## Workflow

1. Identify the handoff doc.
   - If the user names or links a doc, read that exact file.
   - If no doc is specified, list recent handoff docs from `/Users/jacobtraunero/notes/Work/Finni` and ask which to use unless one is clearly implied by the conversation.

2. Read the full handoff doc.
   - Also read any linked supporting docs that are directly relevant, such as a detailed investigation doc referenced by the handoff.
   - Do not read broad directories unnecessarily.

3. Inspect the current worktree.
   - Run `pwd` and `git status --short`.
   - Note the current branch/worktree path.
   - Verify that important relative file paths from the handoff exist in this worktree.
   - If a path does not exist, search for the nearest matching file before assuming it is gone.

4. Summarize pickup context.
   - Goal
   - Current state
   - Relevant files
   - Known findings/decisions
   - Open questions
   - Recommended next steps

5. Ask or proceed depending on the user request.
   - If the user only asked to "pick up" or "load context", stop after the summary and ask what they want to do next.
   - If the user explicitly asked to continue implementation, state a short plan and begin with the smallest safe next step.

## Pickup Response Template

```markdown
Loaded handoff: `<path>`
Current worktree: `<pwd>`
Git status: <clean/dirty summary>

## Goal

<goal from handoff>

## Where things stand

- <current state>
- <important finding>

## Relevant files

- `<path>` — <why it matters>

## Suggested next steps

1. <next concrete action>
2. <next concrete action>
3. <next concrete action>

Open question: <most important unresolved question, if any>
```

## Useful Commands

List recent handoff docs:

```bash
find /Users/jacobtraunero/notes/Work/Finni -type f -iname '*handoff*.md' -print0 \
  | xargs -0 ls -lt
```

Search docs:

```bash
rg -n "<topic>" /Users/jacobtraunero/notes/Work/Finni
```

Verify files in the current worktree:

```bash
ls <relative/path>
rg -n "<symbol or endpoint>" packages
```

## Rules

- Do not edit code just because a handoff suggests next steps; only edit if the user asks to continue implementation.
- Do not create or modify project-local `.pi` files.
- Treat `~/notes/Work/Finni` as user-owned context. Read it freely for pickup, but only write/update docs when explicitly asked.
- Preserve uncertainty from the handoff. Do not convert hypotheses into facts.
- Use exact file paths in responses so the user can jump straight into the work.
