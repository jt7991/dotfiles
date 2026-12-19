# AGENTS.md

## Build, Lint, and Test Commands
- This repository is a shell-script-based SketchyBar configuration.
- There is no build or lint step.
- To test a script, run it directly in the shell, e.g.:
  ```sh
  bash plugins/volume.sh
  sh plugins/clock.sh
  ```
- For scripts that depend on SketchyBar or environment variables, source the config or set variables as needed.
- To test a single script, run it with the required environment variables (e.g., `NAME`, `SENDER`, `INFO`).

## Code Style Guidelines
- **Shebang:** Use `#!/bin/sh` or `#!/bin/bash` at the top of scripts.
- **Imports:** Use `source` or set variables for config paths (e.g., `PLUGIN_DIR`).
- **Formatting:** Indent with 2 spaces or tabs consistently. Use blank lines to separate logical sections.
- **Naming:**
  - Use ALL_CAPS for environment variables and shell variables.
  - Use lowercase with underscores for functions.
- **Types:** All variables are strings unless otherwise needed.
- **Error Handling:**
  - Use `exit 0` for normal termination, nonzero for errors.
  - Check for required variables and dependencies at the start of scripts.
- **Comments:** Use `#` for comments. Document non-obvious logic and environment variables.
- **Functions:** Define helper functions for repeated logic. Place them at the top or in logical order.
- **External Commands:** Prefer POSIX utilities. Use `osascript` for macOS integration.
- **No Cursor or Copilot rules are present.**

> For more advanced configuration, see https://felixkratz.github.io/SketchyBar/
