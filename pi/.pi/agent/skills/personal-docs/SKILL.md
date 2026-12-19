---
name: personal-docs
description: Search and reference Jacob's personal documentation in ~/notes. Use when the user asks about personal docs, notes, references, decisions, or says to check home docs.
---

# Personal Docs

Use this skill to find and reference information from:

```text
/Users/jacobtraunero/notes
```

## Workflow

1. Search first with `rg` or `find`.
2. Read only the relevant files or sections.
3. Quote or summarize the relevant content.
4. Clearly cite file paths.
5. Do not edit files in `~/notes` unless the user explicitly asks.

## Useful commands

```bash
rg -n "search terms" /Users/jacobtraunero/notes
find /Users/jacobtraunero/notes -type f
```

## Rules

- Prefer focused searches over reading broad directories.
- If multiple docs might match, list the likely candidates and ask which one to use.
- Treat these docs as user-owned reference material, not project code.
