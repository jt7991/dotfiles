## Finni repository-specific instruction routing

When the current working directory is inside any Finni repository or worktree, follow the Finni repo instructions instead of the generic global code style guidance when they conflict.

Match these paths:
- `/Users/jacobtraunero/finni`
- `/Users/jacobtraunero/finni-vibes`
- `/Users/jacobtraunero/finni-design`
- any git worktree whose repo-level instructions are derived from Finni and uses the same conventions

Primary repo instructions:
- `/Users/jacobtraunero/finni/AGENTS.md`
- `/Users/jacobtraunero/finni/CLAUDE.md`

Behavior:
- Treat the Finni `AGENTS.md` as the source of truth for coding style, naming, frontend/backend conventions, migrations, and workflow in Finni codebases.
- If the global `CODE_STYLE.md` conflicts with Finni instructions, prefer Finni instructions.
- Keep the global instruction file as default for non-Finni repositories.
- If there is uncertainty whether a repo is a Finni repo/worktree, ask before applying Finni-specific conventions.
