# Finni target adapter

Read `/Users/jacobtraunero/.local/share/finni-agent-setup/finni.md` once per session.
Run `/Users/jacobtraunero/.local/bin/finni-agent-context --root <checkout> --check` to discover
that checkout's assigned ports and health without allocating ports or sourcing env files.
The app is `<checkout>/packages/mission-control`; do not assume frontend/backend ports.

If MC is healthy and belongs to this checkout, attach the standalone companion to the actual
MC origin. Do not stop `fin start mc`, source MC environment files, change its backend URL,
or run `pnpm styles` again just to attach. Reuse its existing authentication and backend.
Inspect this app tab with the host browser tools, attach the toolbar, and verify its presence.

If MC is not running, reuse a healthy backend for this checkout or start `fin start backend`
from that checkout. Use the documented readiness healthcheck. Inspect MC's current package
scripts, prepare required styles if necessary, then replace only its Vite launch with Studio.
MC's local shell environment is `.env/.env.local`. Source it before setting
`VITE_APP_BACKEND_BASE_URL` to the discovered checkout backend URL ending in `/api`, because
the env file may override inherited values. Pass the assigned MC port to Studio explicitly.
Keep local environment values out of output. Apply the personal heavy-command rules where
build/typecheck work is actually needed; attach mode needs none of Finni's heavy checks.

Do not add Studio to Finni package manifests, Vite config, Shared, or Query providers. Do not
register a Query inspector or alter the app's existing React Query devtools. Agent preview edits
belong to the target feature source; Studio implementation and this adapter stay outside Finni.

After setup report the app URL, companion URL, toolbar verification, and whether MCP is
configured versus actively listening. Never claim connection based only on saved pairing files.
