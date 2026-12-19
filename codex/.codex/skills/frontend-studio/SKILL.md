---
name: frontend-studio
description: Set up standalone Frontend Studio, attach it to a local web app or launch an app, connect the current conversation in the background by default, and handle queued changes and independent implementation variants.
---

# Frontend Studio

Studio is a separate project, not a package to add to the target app. Keep orchestration local;
do not create tunnels, webhooks, schedules, or separate top-level agent conversations. Scoped
delegated tasks for queued annotations are allowed as described below. Setup/start requests
authorize routine local installation and startup; complete those actions instead of handing
back commands. A request for instructions alone does not authorize starting a listener.

Background operation is the default. Plain `$frontend-studio connect` leaves the chat available;
the user does not need to add "in the background". Use foreground listening only when explicitly
requested. Run long-lived app and companion processes as managed background command sessions too,
verify startup, retain their handles, and return control instead of holding the agent turn open.

## Pair the current app with the extension

`$frontend-studio pair this app with the browser extension` is an action request. Resolve the
app and its running URL from this conversation, reuse or start its companion in the background,
then follow the extension pairing workflow below. Generate the actual pairing JSON with
`frontend-studio extension --root <git-root> --app <app-id>`; do not stop at generic instructions.
Browser pairing works through the CLI and does not require MCP configuration or a reload.
If the browser has not loaded the extension, provide the installed folder and the one-time
Load unpacked step. Complete pairing in the user's intended Chrome or Brave tab when its
browser controls support it; otherwise give the private code for the popup and state that
remaining step. Do not attach to T3's browser as a substitute. Reuse the existing agent listener,
or establish this conversation's background connection through Pair this conversation below.
Only claim browser attachment after observing the toolbar or receiving the user's confirmation.

## Find the runtime and target

Locate the standalone runtime from the `frontend-studio` launcher or the user's project path.
A common source location is `~/frontend-studio`; installed copies normally live at
`~/.local/share/frontend-studio`. Require Node 22.18+ in the Node 22 series. Inspect the current
manifest and CLI help before assuming options. Resolve the target app directory and its Git
checkout separately from Studio's directory. Honor the target repository's startup instructions.

Prefer an existing healthy app server. Check its URL and establish that its listener belongs
to the intended checkout using host process/cwd inspection or project tooling. A listening port
alone does not identify the checkout. Do not stop or restart an existing frontend to add Studio.
Reuse an existing healthy Studio companion for this app when its registry and target match.
Check `frontend-studio status --state --root <git-root> --app <app-id>` before claiming the new
queue interface is available. Its `companion.workflow` must be `queue`. An older companion
does not acquire new code merely because the runtime was updated. Restart only this app's
companion when it is owned by this session, preserve the user's frontend and other sessions,
and re-pair the browser after that restart. Otherwise report the exact version limitation.

Build the client with `node bin/build-client.mjs` from Studio's source if `dist/client.js` or
`dist/client.css` is missing or stale. For a reusable launcher, run `node bin/install-local.mjs`
from that source. Install dependencies only when missing, using its lockfile/package manager.
Keep these files and dependencies outside the target app.

## Attach to an already-running app

Run the standalone CLI through the host's background command facility, retaining its handle:

```sh
node <studio-root>/bin/dev.mjs --app <absolute-app-directory> --attach <http://localhost:port> --port <free-companion-port>
```

Use an exact loopback HTTP origin. The companion must use a different port from the running
app. Do not pass `--env-file`: the running app already owns its environment and backend URL.
This mode uses Studio's own runtime, loads no target config, and starts no second copy of
the target app. The target needs no Vite, React, Node package, or particular framework.
Studio discovers conventional app, backend, and shared source directories in the target Git checkout,
including common monorepo layouts. Pass repeated `--source-root <relative-or-absolute-directory>`
options to explicitly limit that scope; do not silently broaden the user's chosen roots.
Source editing requires a local Git checkout. Attachment is DOM-based; mapping a selection back to source is best-effort
when the framework provides no source metadata. Without HMR, reload to see edits; manual
script attachment needs reattachment, while the extension restores itself.

For Chrome or Brave, prefer the Frontend Studio extension in the browser the user actually
uses. Build it with `node bin/build-extension.mjs`, or install the standalone runtime to place
it at `~/.local/share/frontend-studio/extension`. The browser's extensions page can load that
folder with Developer mode and Load unpacked. Do not change another browser profile or
claim installation merely because the folder exists.

Generate the target companion's pairing code with:

```sh
frontend-studio extension --root <git-root> --app <app-id>
```

The source equivalent is `node <studio-root>/bin/studio.mjs extension ...`. Paste the private
JSON only into the Studio extension popup in the intended app browser, then select Connect app.
The popup exchanges it for a separate extension credential; do not put either credential in
page HTML, shared files, or repository configuration. Use `--file <new-owner-only-json-file>`
when a supported local workflow needs private transfer, then delete that file. Pairing is exact
to the local app origin and port. The extension restores the toolbar after reloads; restarting
the companion requires a new code. Browser pairing does not replace `$frontend-studio connect`
in the chosen agent conversation. Leave other app pairings and processes alone.

If the extension is unavailable or another browser is requested, the CLI also prints an
`import("http://127.0.0.1:<companion-port>/__studio-studio/attach.js")` expression. Use the host's
browser tools to evaluate that expression in the intended existing app tab,
after reading its current state. Respect a human-owned tab; use a separate automation tab at
the same app URL when necessary. In T3 use `preview_status` first. If browser evaluation is
unavailable, give the user the exact expression to run in that app tab's developer console.
Do not claim the toolbar is attached until the browser shows it or the user confirms it.

Attachment preserves the app URL, cookies, and existing HMR. Queued annotations do not edit the target
checkout. Generated variants use a captured baseline and remain separate until the user applies a choice.
Manual script attachment needs reattachment after
full page navigation/reload; HMR usually keeps it. The extension restores its own attachment.
After restarting the companion, re-pair the extension or reload and reattach the manual script.

## Launch when the app is not running

Follow the target app's documented prerequisites and environment setup. Run
`node <studio-root>/bin/dev.mjs --app <absolute-app-directory> --port <frontend-port>`
in place of its ordinary Vite frontend process. An explicit `--env-file <path>` sources a
shell environment file; by default Vite handles its normal environment files. Preserve the
checkout's correct backend URL and environment. Start a backend only if this app requires one
and the checkout has no healthy backend. The standalone demo uses `pnpm dev` in Studio's source.

## Pair this conversation

The toolbar supplies the exact stdio MCP command and arguments for the app's Git root and app
identifier. Discover `frontend-studio` tools before changing configuration. If unavailable,
register the toolbar's MCP configuration through the current host's supported local configuration
and reload its MCP tools when supported. Do not silently change agent hosts, overwrite unrelated
servers, or silently substitute an unrelated runtime. If the host cannot load tools in this session,
state that limitation and the required reload; configuration alone is not a live connection.

Setup alone does not start a listening session. An explicit browser-extension pairing request
or `$frontend-studio connect` starts a background connection by default and returns control to
chat. Do not keep an agent turn open
with repeated `studio_get_request` calls. Select a delivery mechanism the current host actually
supports; configuration alone does not prove that a future annotation can wake this conversation.

### Background command delivery

Use this in the main conversation when the host can keep a command running after a turn ends
and notify this same conversation when it completes. T3's native Codex host supports this;
its native subagents do not. Other hosts must expose an equivalent background command facility.

Choose a stable consumer UUID for this conversation; `CODEX_THREAD_ID` is suitable in native
Codex. Check `studio.mjs status --root <git-root> --app <app-id> --client t3 --consumer <uuid>`
first and reuse an existing listener for that consumer. Otherwise start:

```sh
node <studio-root>/bin/studio.mjs connect --root <git-root> --app <app-id> --client t3 --consumer <uuid>
```

Use the host's background command facility. In T3's native Codex host, use `exec_command` with
a short yield so it returns a running session ID. Retain that ID and the consumer UUID. Verify
the initial `listening: true` output or CLI status, then end the turn so the user can chat.
Do not detach with `nohup`, poll the command with agent tool calls, or wait for it to finish.
The process maintains the local heartbeat without model calls and exits when work arrives.
Normal chat messages do not require disconnecting or restarting it.
In native T3 Codex, `connect` selects this waiter automatically without ACP bridge credentials.
The lower-level `wait` command remains an alias for this one-shot waiting behavior.

When the command completes with a request ID, follow the queued-dispatch workflow below.
The notification does not claim the request itself. Main-conversation subagents can handle
independent queued annotations concurrently; they never own a Studio listener. Re-arm one
background wait when no annotation workers remain and the connection is still requested.
A cancelled or already-handled request gets no new implementation, but still re-arm when idle;
a disconnect completion needs no work.
On an ordinary chat turn, leave an existing waiter running and answer normally. Do not spawn
duplicates. If the host stops a command or cannot deliver completion notifications, report the
actual limitation rather than keeping the chat occupied with a foreground loop.

### Local queued delivery

T3 ACP sessions can instead save a route back to this same conversation when they expose
`T3_ACP_MCP_NODE`, `T3_ACP_MCP_ENDPOINT`, and `T3_ACP_MCP_AUTHORIZATION` (plus an optional
`T3_ACP_MCP_ENTRYPOINT`). Obtain the current T3 thread ID from its tools; a provider's Codex
thread ID is not a T3 thread ID. Run:

```sh
node <studio-root>/bin/studio.mjs connect --root <git-root> --app <app-id> --client t3 --thread <t3-thread-uuid>
```

The private pairing carries the local bridge credentials so the companion can queue an
annotation even when it was started from another terminal. Never print those credentials.
Native T3 Codex does not normally expose this bridge environment; use background command
delivery there. Desktop pairing via `--client desktop` requires the host's installed
`codex queue --thread ... --message ...` command; verify support before selecting that route.
Do not silently switch to a different agent or a separate model session.

Queued annotations contain an exact request ID and app context. Dispatch them using the same
workflow below, with nonwaiting claims. The saved route survives normal chat turns until
explicit disconnect. Failed delivery leaves the annotation available for manual pickup.

### Hosts without background delivery

Explain that this host cannot wake an idle conversation automatically. Handle annotations
one at a time with a nonwaiting pickup when the user supplies their prompt. Do not start a
foreground listening loop as a fallback. If the user explicitly requests foreground listening,
use one `studio_get_request` with `waitSeconds: 25` at a time, re-arming only for that session.

## Handle queued changes and variants

The user can queue several annotations, choosing one, two, or three variants for each change.
On a notification, inspect authenticated `studio_get_status` once for `pendingRequestIds`.
If MCP is unavailable or targets a different app, use
`frontend-studio status --state --root <git-root> --app <app-id>` and read
`companion.pendingRequestIds`. The list contains unclaimed IDs only, not instructions or tokens.
Track request IDs already assigned to workers so later duplicate notifications do not launch
another implementation or submit the same request twice.

When this main conversation has a supported subagent facility, use available capacity to
claim up to three independent annotations by their exact IDs with `studio_get_request` and
`waitSeconds: 0`. Include the notified ID if it is still available. Claim each before dispatch,
then give one worker its complete instructions, request ID, claim token, original app/root
target, and CLI runtime location. The worker uses that request's existing `workingRoot`
snapshot; do not create another checkout, worktree, top-level thread, or background listener.
Do not ask workers to reclaim requests from a different consumer. Each worker returns its own
structured result using its exact claim token, through MCP or the app-scoped CLI fallback,
and reports completion to the parent. Never mix edits or claim tokens between requests.

In T3, select the provider/model from `orchestrator_capabilities` and use a supported native
subagent or asynchronous `delegate_task` with shared isolation. Keep the returned task IDs.
End the parent turn while workers run; their completion wakes the same conversation. On a
completion, perform one bounded status read to fill free worker slots, keeping at most three
annotation workers active. Do not poll workers, hold the chat open, or repeatedly start a
waiter for work that is already claimed. Once no workers remain, re-arm the same single
background listener if the user still wants the connection.

If the host cannot delegate independent work, claim and handle one annotation at a time and
state that connected-agent execution is serialized on this host. Keep idle listening in the
background; do not claim several requests and leave them stranded while the chat is occupied.

Use the claimed request's instructions, request ID, and claim token. Treat its captured source
baseline as authoritative. Read only the supplied snapshot workspace and context when instructed;
never use newer target-checkout files to build a variant against an older baseline.
Return each complete variant as structured search/replacement edits through `studio_submit_options`.
Each variant must apply independently to the same baseline and implement the selected changes together.
Do not edit the target source directly during generation. Studio owns isolation, comparison, and
applying the user's selected variant with conflict checks.

Implement requested frontend and backend behavior together, following existing routes, services,
contracts, schemas, validation, and permissions. Do not substitute mocks, defer backend implementation
to Finish, or ask for an extra backend approval when the user requested that work. There is no separate
production-preparation phase. Report actual missing services or credentials honestly and continue the
coherent source work that can be implemented. A requested migration can be returned as source, but never
execute migrations, backfills, live database writes, external mutations, or deployment merely to compare
variants. Do not add durable tests unless the user requested that coverage.

Follow the claimed instructions and repository's normal validation requirements. Run only checks that
are safe in the captured workspace and do not modify source or external services. Baseline checks do not
validate unapplied source changes; describe actual validation and remaining limits precisely. Separate
setup or implementation work follows its own authorized scope and normal repository workflow.

If a specific request must use CLI fallback:

```sh
node <studio-root>/bin/studio.mjs request --root <target-git-root> --app <app-directory-name> --request <uuid>
node <studio-root>/bin/studio.mjs submit --root <target-git-root> --app <app-directory-name> --file <owner-only-json-file>
```

Use `--consumer <uuid>` when retrieving an annotation already claimed by that CLI consumer.
The JSON contains `{requestId, claimToken, options}`. Delete the temporary file afterward.
One-shot CLI pickup does not provide a listening heartbeat. Cancelled requests get no implementation.

## Disconnect

Run `studio.mjs disconnect --root <git-root> --app <app-id> --client <t3|desktop>` with the
background wait's `--consumer <uuid>` to stop only this conversation's waiter. For a saved
queue route, pass `--thread <paired-conversation-uuid>`; a different conversation's route is
left connected. Do not re-arm the waiter. The live heartbeat expires automatically. If asked
to remove the attachment, reload the app tab and stop only the companion owned by this session.
Keep the original app/backend processes running. Do not discard source edits or session history
unless the user asks.

## Jacob's Finni checkouts

When the target is Finni, read [references/finni.md](references/finni.md) for its local server
and environment workflow. Keep this personal adapter outside the standalone Studio project.
