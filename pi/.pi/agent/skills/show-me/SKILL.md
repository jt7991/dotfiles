---
name: show-me
description: Open the code currently being discussed in Neovim with every relevant file and symbol in one quickfix list. Use whenever the user says "show me", asks to see the work in Neovim, or wants the current changes/tests opened for inspection.
---

# show-me

Show the current work in Neovim instead of replying with web links or pasted code.

## Location selection

Build one concise quickfix list containing every relevant location from the immediate conversation:

1. Include files, tests, findings, or symbols the user explicitly asked to see.
2. For newly implemented work, include each materially changed source entry point and each added or changed test case.
3. Prefer symbol or test declaration lines over line 1 of a file.
4. Use `rg -n` or `git diff --unified=0` to confirm current line numbers; never reuse stale line numbers from an earlier commit or message.
5. Add a short description to every quickfix entry.
6. Do not add repetitive locations that land in the same small code block.

Quickfix entries must use:

```text
relative/path.ts:line:column: description
```

Use column `1` when no better column is known.

## Open in Neovim

Reuse the `herdr-quickfix` skill's pane workflow. In particular:

- Write all entries to one real temporary file; do not use process substitution.
- Use a portable temporary filename:

```bash
qf=$(mktemp /tmp/pi-show-me.XXXXXX)
```

- Split `${HERDR_PANE_ID:---current}` to the right with the repository as `--cwd`.
- Open Neovim in the new pane with `nvim -q "$qf"`.
- Keep the quickfix window populated with the full selected location list.

After opening it, reply only with a brief confirmation and the number of quickfix entries.
