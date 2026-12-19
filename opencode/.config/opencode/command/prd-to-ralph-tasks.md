---
description: Convert a PRD into Ralph tasks
---

Read the PRD from the arguments. If the arguments point to a file, read that file as the PRD source. If the arguments contain the PRD directly, use them as the source text.

Convert the PRD into Ralph-compatible tasks and write the result to `.ralph/ralph-tasks.md`, overwriting the file if it already exists.

After writing `.ralph/ralph-tasks.md`, do not run Ralph. Instead, tell the user the exact CLI command they should run next to start Ralph in tasks mode.

Requirements:

- Output valid Ralph task markdown only
- Write to `.ralph/ralph-tasks.md`
- Start the file with `# Ralph Tasks`
- Create 5-12 top-level implementation slices
- Use `- [ ]` for every newly generated top-level task
- Add indented subtasks only when they clarify execution
- Keep tasks concrete, ordered, and verifiable
- Prefer end-to-end slices over horizontal layers
- Do not use YAML frontmatter, tables, numbered lists, or custom metadata in `.ralph/ralph-tasks.md`
- Do not mark any generated task as `[/]` or `[x]`
- Do not execute `ralph`; only print the recommended command for the user

Task-writing guidance:

- Each top-level task should represent a meaningful chunk Ralph can work on one at a time
- Use concise verb-first phrasing
- Include acceptance-oriented subtasks when useful
- Avoid speculative implementation details and fragile file-specific instructions unless the PRD makes them durable requirements

If the PRD is missing key information, infer a reasonable implementation-oriented breakdown from the stated goals, constraints, and acceptance criteria.

When you respond to the user after writing the file, include a ready-to-run command in this shape:

`ralph --tasks --prompt-file <path-to-prd>`

If the PRD came from inline text rather than a file, recommend an equivalent command the user can run after saving that PRD to a file.
