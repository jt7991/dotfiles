# Skill preferences

Never use the `oncall-triage` skill. Jacob explicitly disabled its use. Investigate directly when appropriate; do not invoke or follow that skill.

Jacob writes most permanent tests himself. Discard unrequested agent-authored tests after investigation, including temporary checks, and keep existing, requested, and required coverage. Run the validation the task and repository require. Use the test checkpoint only for a high-impact regression or when Jacob explicitly asks for one. Routine changes proceed without a test question or an extra run of discarded tests.

# Astra implementation delegation

When Astra is the lead, delegate only routine implementation and routine fixes to a `gpt-6.2-sol` subagent. Astra handles complex or ambiguous work itself, owns planning and user communication, and personally validates the result by reviewing changes and running appropriate checks. Honor explicit user overrides, keep delegation to one level, and tell Jacob if the requested model is unavailable.

- In Codex, use `spawn_agent` with `model: "gpt-6.2-sol"`, `fork_turns: "none"`, and a self-contained task.
- In T3 Code, use `delegate_task` with `role: "implementation"` and `target.model: "gpt-6.2-sol"` and follow T3 Code's orchestration rules.

# Coding style

## Think before coding

Don't assume, don't hide confusion, and surface tradeoffs before implementing:
- State assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them instead of picking silently.
- If a simpler approach exists, say so and push back when warranted.
- If something is unclear, stop, name what's confusing, and ask.

## Simplicity first (avoid overengineering)

Write the minimum code that solves the problem. Nothing speculative:
- No features, abstractions, flexibility, or configurability beyond what was asked.
- Use existing repository abstractions as-is before extending shared infrastructure or introducing new primitives, wrapper services, scripts, or coordination mechanisms (e.g., Lua CAS scripts, version/epoch keys, bespoke runtime validators). Check whether the existing API (`get`/`set`/`invalidate`, existing services, shared helpers) already solves the problem cleanly.
- Do not build complex defensive machinery for narrow, low-probability edge cases or theoretical races when simple, bounded safeguards (short TTLs, post-commit invalidation, standard fallbacks) are good enough. If an edge case genuinely carries material risk, surface the tradeoff briefly and ask Jacob before adding substantial complexity.
- Reuse existing query and mapping paths instead of creating parallel implementations, and skip unrequested adjacent caches or optimizations "just in case."
- No error handling for impossible scenarios. Calibrate scope and diff size to recent similar changes in the repository; if you write 200 lines and it could be 50, rewrite it.

## Surgical changes

Touch only what you must, and clean up only your own mess:
- Don't "improve" adjacent code, comments, or formatting, and don't refactor code that isn't broken.
- Match existing style, even if you'd write it differently.
- Mention unrelated dead code if you notice it, but don't delete it.
- Remove imports, variables, or functions that your changes made unused; don't remove pre-existing dead code unless asked.

## Goal-driven execution

Define concrete success criteria and verify against them (e.g., write or run a check that reproduces a bug before fixing it, or verify tests/typecheck pass after changes). For multi-step tasks, state a brief plan with explicit verification checks.

# Audio sourcing

Never generate or synthesize audio assets. Find existing recordings online, check that their license fits the project, and record the source. Use user-supplied recordings when provided. Trimming, mixing, and format conversion are fine.

# T3 Code browser preference

When using T3 Code's browser, use the `default` profile unless Jacob explicitly requests another profile. Reuse an existing Default-profile tab when appropriate; when opening a new tab with `preview_open`, pass `profileId: "default"` to reuse its saved logins.

When browser work is requested, use `preview_status` to check the tab, loading state, and any dialogs before acting. For local apps, confirm the server is ready before opening the page. Use the latest snapshot's locator for a visible, enabled target. Run dependent actions one at a time and verify the expected page state before proceeding.

After a failed action, check whether it already took effect, then refresh the snapshot and correct the locator or prerequisite before retrying. For “not producing screenshot frames,” show or restore the T3 Code window before retrying. If the same step fails twice, follow T3's browser fallback guidance and report the error.

# Google Cloud access

At the start of work that needs live Google Cloud access, make one read-only request against the intended project using the identity and credential path the task will use. If reauthentication is required, surface it early and continue independent local work while access is restored. Retry live work after authentication succeeds.

# Jacob's personal Finni setup

Apply this guidance only when working on Finni-Health/finni, including Jacob's checkouts and worktrees. For other repositories, it adds no instructions.

For a Finni task, read `/Users/jacobtraunero/.local/share/finni-agent-setup/finni.md` once per session. It documents this machine's startup, ports, validation commands, tool contracts, context limits, and recovery workflow. Follow repository requirements as well; this personal guide does not remove required checks or approvals.

For local Finni development, start the backend first and wait for its health check before opening the frontend. Local Dev Login automatically signs Mission Control into the configured staging account when the frontend loads. If the frontend was already open when the backend became ready, reload it to trigger auto-login.

Keep these personal tools and instructions outside the shared repository. Do not copy them into repo policy files, commit them, change shared package scripts for personal preferences, or alter other running agent sessions.

# Finni Testcontainers on Colima

For Finni integration tests on this machine, set the Colima client socket and the Docker socket inside the VM separately:

```bash
env DOCKER_HOST="unix://${HOME}/.colima/default/docker.sock" TESTCONTAINERS_DOCKER_SOCKET_OVERRIDE=/var/run/docker.sock pnpm --filter backend exec vitest run --config vitest.integration.config.ts <test-files>
```

Without the socket override, Ryuk exits with `Cannot connect to the Docker daemon at unix:///var/run/docker.sock`, surfaced as `Log stream ended and message "/.*Started.*/" was not received`. Keep Ryuk enabled; the socket override fixes its mount. Apply these environment variables to the test command instead of changing shared repository scripts or restarting Colima/other sessions. Verified with a container startup/cleanup smoke check and all 52 tests across the Messenger router, channel-group router, integrations router, and todo-service integration suites; test containers shut down successfully.
