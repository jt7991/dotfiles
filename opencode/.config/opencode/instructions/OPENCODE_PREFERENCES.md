# OpenCode Preferences

## Type Checking

- Do not run type-checking commands unless the user explicitly asks for type checking in the current request.
- Treat commands such as `typecheck`, `type-check`, `tsc --noEmit`, `tsgo`, `vue-tsc`, and build scripts that include a type-checking step as type-checking commands.
- If verification is appropriate but type checking was not explicitly requested, use narrower non-typecheck verification when practical and state that type checking was skipped because of this preference.
- Do not infer permission to run type checking from broad phrases like "verify", "run checks", "make sure it works", or "run tests".
