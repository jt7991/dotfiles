---
name: finni-oncall-monitor
disable-model-invocation: true
description: Start, resume, pause, or run Jacob's local read-only Finni on-call intake monitor across Slack Oncall mentions and Pylon. Use for rotation monitoring and its deduplicated T3 investigation threads; not for an unrelated one-off support diagnosis.
---

# Finni on-call monitor

Maintain one bound coordinator and a durable case ledger. Discover real new requests, correlate them before launching ordinary top-level local T3 worktree investigations, and report only meaningful changes.

## Activation and current authority

Invoke this skill only when Jacob explicitly requests it by name or directly asks to use this saved monitoring skill. Do not select it automatically from an on-call mention or support issue.

Loading this skill does not start or resume a schedule. A request to create/edit the skill is not monitoring authorization. Start/resume only when Jacob asks to monitor a rotation; a single-check request authorizes one bounded check. Reuse the existing 10-minute schedule and coordinator. When Jacob is no longer on call or asks to pause, disable that schedule, record the pause, preserve the ledger, and do not silently resume.

**Automatic assignment is disabled.** Jacob revoked it on November 16, 2026. Honor `providerSupportIntake.autoAssignEnabled=false`. Do not assign, unassign, reassign, or retry pending assignments. Old November 14 instructions and historical assignment records are not current authority. Creating this skill grants no external-write permission. A future explicit authorization must specify its scope before enabling any write workflow.

Read the personal Finni guide at `/Users/jacobtraunero/.local/share/finni-agent-setup/finni.md` once per session. Keep this skill and personal state outside the shared repository.

## Environment and constraints

Verify before investigating or launching:

- T3 environment `17e0ebd7-17d1-4e92-80d3-93ae3e804b9d`, label MacBook Pro; Darwin arm64, `MacBook-Pro.local`.
- Finni project `c3b9d7f0-337a-4aa0-98fa-6d012920b73b`, root `/Users/jacobtraunero/finni`.
- A mismatch stops work; never transfer to another computer or cloud/remote worker.

No browsers, including preview, Playwright/headless, Chrome, computer-use, or browser OAuth/login. Use saved MCP/service authorization with coordinated refresh in memory; report browser-only authorization as a blocker. Do not invoke or follow oncall, oncall-triage, or web-debug skills.

The coordinator and new investigations are read-only against services and the repository: no Slack/email/customer messages, Pylon edits, database writes, fixes, commits, PRs, deployments, or invitations. Existing threads retain newer explicit Jacob instructions. Local ledger, personal skill files, and sanitized investigation artifacts are permitted. T3-managed worktrees are permitted for authorized new investigation threads.

Skip engineering-monitoring/Sentry/automated alerts and membership/admin notices. Customer-scoped production logs are permitted evidence, distinct from alert intake. No subagents/delegates, extra schedules/watchers, shell polling/sleep loops, builds/typechecks, or app servers.

## Operating the monitor

Read [intake.md](references/intake.md) before a check or schedule change. It contains source queries, source-specific durability, correlation, and launch recovery. Read the ledger every run; never reconstruct an empty history and launch duplicates. Preserve its schema, case/source identities, independent watermarks, pending records, assignments, and current/seen queue IDs.

For start/resume, inspect the existing schedule and paused state, then update that same schedule with the current read-only instructions. Do not add another coordinator or schedule. A long inactive gap may require deciding which backlog belongs to the new rotation; use Jacob's stated cutoff/catch-up preference and do not silently discard source history. Record explicit resumption without re-enabling assignment. A scheduled tick does its prompt; it does not enumerate or modify schedules.

Each bounded run:

1. Read run-start UTC time, ledger, and environment identity. Human times use America/New_York.
2. Fully paginate Slack group-ID search, Jacob's active assigned issues, and the exact Provider Support active queue independently. No `created_after` filter.
3. Inspect real new source events, apply exclusions, and correlate against ledger plus current/recent T3 threads.
4. Persist pending case/update/launch records before actions; launch only genuinely independent new cases. New Provider Support arrivals enter this flow without changing any assignment.
5. Advance each successful source only after complete fetch and durable candidate recording. Preserve failed-source snapshots/watermarks independently.
6. Review newly completed substantive findings when available. Follow up once on a specific missing authorized check, not formatting or mere reappearance.
7. Report new threads, meaningful findings, or changed blockers in at most 80 words. Use each tool-returned thread `link` verbatim. Empty check: minimal completion. Suppress unchanged blockers.

## Investigation prompts and output

Every new thread and substantive research continuation must be self-contained. Include source links/identities, factual request/impact, correlation decisions, unknowns, all environment/read-only/no-browser/no-skill constraints above, and the **complete** [research requirement](references/research-depth.md). Do not shorten that requirement into an instruction to read a local path.

Require at most 120 words for the **final issue recap only**, with four labels:

- **Message/thread summary:** Who requested what and the impact.
- **Problem:** Supported cause, or precise uncertainty/blocker.
- **Short term fix:** Recommended immediate unblock, owner, and any needed approval.
- **Long term fix:** Recommended lasting correction/prevention and owner where known.

Use plain language, normally one short sentence per section, and 1–2 decisive evidence links. Recommendations only; never imply a change was made. Say when no safe workaround or lasting fix is established. Ordinary follow-up questions get natural answers without these sections. Do not restart or regenerate reports just to reformat them.
