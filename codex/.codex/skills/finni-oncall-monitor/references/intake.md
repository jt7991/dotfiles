# Intake mechanics

## Local identity and durable state

Ledger: `/Users/jacobtraunero/.local/state/finni-oncall-monitor/state.json`.

Known bound coordinator: `e387bfd4-a460-43ed-a6e3-bf33bb2b483b`.
Existing schedule ID: `scheduled-task:command:mcp:4b7fc235-1fb3-4d78-a110-2c099d8c3189:schedule-task:finni-oncall-intake-10min-macbook-20261109-v1`.

These identify existing resources, not permission to activate them. Discover live tools/schemas; verify the expected environment and project. A start/resume request reuses the bound 600000ms schedule; a pause disables only it. A changed setup requires reconciliation, not silently launching elsewhere. Leave other schedules and agent sessions alone.

Only this coordinator writes the ledger. Preserve unknown fields. Store IDs, timestamps, sanitized short summaries, and source/thread links only; never credentials, signed attachment URLs, or raw clinical payloads. Atomically write a temporary sibling, flush/fsync, then rename. Compare the previous revision/lastRunAt before replacement to avoid clobbering newer work.

Important existing fields include:
`cases`, `ignoredSlackMessages`, `pendingEvents`, `lastReportedBlockers`, `lastSuccessfulSlackScanAt`, `lastSuccessfulPylonScanAt`, `currentlyAssignedPylonIds`, `lastRunAt`, `monitorStatus`, and `providerSupportIntake`.
Keep source-specific state independent. A pause or assignment stop does not advance successful source watermarks.

If missing/corrupt, reconstruct from coordinator history and T3 inventory before launching anything. The actual ledger contains many more cases than the original four-thread baseline; never seed only those four and lose deduplication. Historical assignment/cleanup records are audit history; never replay them.

## Slack

Oncall group ID: `S05GWV9F741`. Find actual group mentions, including attachment text; plain “oncall” discussion, PR titles, and membership notices do not qualify.

Prefer exposed Slack MCP. Otherwise use saved Slack configuration in `~/.pi/agent/mcp.json`, schema cache `~/.pi/agent/mcp-cache.json`, and coordinated authorization documented in the personal guide.

Existing read-only helper, if present:
`node --no-warnings --loader /tmp/finni-slack-lookup/ts-loader.mjs /tmp/finni-slack-lookup/call.mjs <tool> '<JSON>'`.
Its `list` command returns live schemas. Check schemas when recreating access. The helper is temporary; its existence is not guaranteed.

Search `slack_search_public_and_private` with:
- `keywords:["S05GWV9F741"]`
- `after`: saved successful Slack watermark minus 900 seconds, Unix timestamp string
- `before`: run-start Unix timestamp string
- `include_bots:true, sort:"timestamp", sort_dir:"asc", limit:20, include_context:false`
- Follow every returned cursor; cover all accessible public/private channels and DMs.

Dedupe `channel_id:message_ts`; inspect the exact mention and actual parent using `slack_read_thread`, including attachments and pagination. Extract original request and Pylon links/IDs. Exclude monitoring/admin events before reading unrelated alert threads.

If helpers expired, recreate equivalent read-only MCP access outside the checkout. Normal coordinated API:
`getMcpOAuthTokensForUrl('slack','https://mcp.slack.com/mcp',{definition:<saved Slack config>})`
from `~/.pi/agent/npm/node_modules/pi-mcp-adapter/oauth.ts`.
Keep returned `accessToken` in memory; suppress credential-bearing logs. Use finite timeouts, proper MCP initialize/session handling, and an allowlist of read tools. No browser login, ad hoc refresh-token races, or credentials in commands/files/output. Parse structured helper results and completion/pagination markers; do not treat process startup as successful coverage.

## Pylon: two independent sources

Jacob: `57c59dfa-d0a5-4e0d-a9af-6c1478ddd59e`, `jacob.traunero@finnihealth.com`.
Provider Support team: `2b582723-5c51-4a34-bf22-937514198de8`.

Use `get_me` when identity needs revalidation. With live schema, fully paginate:
- `search_issues({assignee:<Jacob ID>,states_not_in:["closed"],limit:100,cursor?})`
- `search_issues({team_id:<exact team ID>,states_not_in:["closed"],limit:100,cursor?})`

Never use `created_after`: older issues can newly enter either source. Preserve a source snapshot on failure, independently of successful sources.

Compare assigned IDs with `currentlyAssignedPylonIds` and known case mappings. Read newly encountered details/messages. Reopened/reassigned mapped cases are not automatically new work.

Provider Support uses `providerSupportIntake.currentActiveIssueIds`, `seenIssueIds`, and `lastSuccessfulScanAt`. The complete 15-issue baseline was initialized November 14, 2026; preserve it and every subsequent seen ID. A genuinely first-seen active issue after initialization is a new candidate. Read details to verify current team/state, exclude monitoring/admin, and correlate. **Do not change assignee or any Pylon field.** A case returning to the queue after external reassignment stays assigned as it is.

Durably record all candidates/pending launches before unioning first-seen IDs or advancing a source watermark. Keep complete current snapshots after successful pagination, including departures. Failed issue-detail/setup work stays pending for recovery, not silently handled.

## Correlation, material updates, and launch safety

Same Pylon issue, same Slack parent, explicit cross-link, or established same customer/record/request means same case. Related workflow alone is not proof. Strongly related reports may share a thread if each source is recorded and correlation is tested.

Before any new launch, inspect ledger plus current/recent top-level T3 inventory and relevant searches, including Jacob-created threads. Check branch/worktree inventory. Preserve newer instructions in existing threads.

Existing case: record source IDs, then one batched `t3_thread_send(mode:"auto")` only for material new actionable context. Use a stable `clientRequestId` based on case and source IDs; persist pending delivery and returned message/run IDs. No wake for appearance, ordinary acknowledgment, formatting, or an unchanged blocker. A reported resolution followed by a new concrete failure warrants scoped continuation while preserving what was previously reported.

New independent case: persist pending launch with identities, title, and unique branch before `t3_thread_launch`. Use the verified local environment/project and:
`workspaceStrategy:{type:"worktree",baseRef:"main",startFromOrigin:true,branch:<unique short issue/timestamp branch>}`.
Omit model/mode overrides and parent/delegation fields. Do not shell-create worktrees. Use a stable client request ID, but **launch is not idempotent**: error/lost response requires thread inventory reconciliation before any retry.

Save returned thread ID immediately, then `t3_thread_read` to verify preparation, top-level relationship, and bound worktree. Keep failed/preparing cases pending; do not claim a running investigation before setup succeeds. Do not relaunch a historical branch collision into a duplicate thread.

Every prompt includes the full constraints and research/recap requirements from SKILL.md and research-depth.md. New investigators cannot edit this coordinator's ledger.

## Quality and completion

Inspect completed new investigations' actual substantive findings/artifacts when available during bounded work. A concise report alone is not proof of deep research. If a concrete authorized read would test an untested leading hypothesis, send one stable same-thread follow-up naming that check and including the full research requirement and constraints. Do not add a completion watcher or poll.

Check all complete fetched pages before saving successful watermarks. Save pending candidates even if investigations cannot launch, independently of source fetch success. Suppress repeated identical fetch/auth/setup blockers via compact `lastReportedBlockers`; report changed or recovered blockers without claiming unverified source coverage. Never include sensitive response bodies or asset URL signatures in progress or the ledger.
