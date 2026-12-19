---
name: session-handoff-doc
description: Summarize the current conversation into a Markdown handoff document in ~/notes/Work/Finni/Inbox so the user can open another worktree/session and resume with context. Use when the user asks to summarize the convo, create a handoff doc, save session context, or prepare to resume work elsewhere.
---

# Session Handoff Doc

Use this skill to turn the current conversation into a concise handoff document for resuming work in another worktree or session.

## Output Location

Write the handoff to:

```text
/Users/jacobtraunero/notes/Work/Finni/Inbox
```

Use a clear filename, for example:

```text
/Users/jacobtraunero/notes/Work/Finni/Inbox/<topic>-handoff.md
```

If the topic is unclear, choose a short descriptive slug from the conversation.

## Workflow

1. Summarize the conversation from available context.
2. Create a Markdown doc in `~/notes/Work/Finni/Inbox`.
3. Include only what a future agent/user needs to resume work.
4. Do not over-document generic chat. Focus on decisions, findings, files, commands, and next steps.
5. In the final response, give the doc path and one-line summary.

## Document Template

```markdown
# <Topic> Handoff

Date: YYYY-MM-DD

## Goal

<What the user was trying to accomplish.>

## Context

<Important background and assumptions.>

## Key Findings / Decisions

- <Finding or decision>
- <Finding or decision>

## Files / Areas Touched

- `<path>` — <why it matters>

## Commands / Evidence

```bash
<important commands run, if useful>
```

## Current State

<What has already been done. Mention docs/skills/files created or modified.>

## Recommended Next Steps

1. <Next concrete action>
2. <Next concrete action>
3. <Next concrete action>

## Open Questions

- <Question, if any>
```

## Rules

- Do not edit project code unless separately asked.
- Do not create project-local `.pi` files.
- Prefer global handoff docs in `/Users/jacobtraunero/notes/Work/Finni/Inbox`.
- Keep the handoff concise but specific enough for a fresh worktree/session to continue.
- Include exact file paths for any files investigated or changed.
- If a previous handoff doc exists for the same topic, ask whether to update it unless the user clearly wants a new doc.
