---
name: herdr-quickfix
description: Open a list of file:line entries in Neovim's quickfix list inside a new Herdr pane. Use when the user asks to open locations, grep results, or quickfix entries in a Herdr pane.
---

# herdr-quickfix

Open quickfix entries in Neovim inside a **new Herdr pane**.

## When to use

Use this when the user asks to open code locations in:
- a quickfix list
- Neovim quickfix
- a new Herdr pane
- a Herdr pane with file/line entries

## Important behavior

Do **not** use shell process substitution with `nvim -q <(...)`. Always write entries to a real temporary file first, then open that file with `nvim -q`.

Use the current pane from `$HERDR_PANE_ID` when available. Otherwise run `herdr pane current`.

## Steps

1. Create a real quickfix file:

```bash
qf=$(mktemp /tmp/pi-quickfix.XXXXXX.qf)
printf '%s\n' \
'path/to/file.ts:123:1: message' \
'path/to/other.tsx:45:1: message' > "$qf"
```

2. Split the current Herdr pane and capture the new pane ID:

```bash
pane=$(herdr pane split "${HERDR_PANE_ID:---current}" --direction right --cwd "$PWD" --no-focus | jq -r '.result.pane.pane_id')
```

3. Run Neovim in the new pane:

```bash
herdr pane run "$pane" "nvim -q $qf"
```

## Quickfix entry format

```text
relative/path/to/file.ts:line:column: message
```

Use column `1` if no column is known.
