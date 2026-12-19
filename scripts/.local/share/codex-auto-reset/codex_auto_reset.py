#!/usr/bin/python3
"""Redeem an expiring Codex full-reset credit only when allowance is used."""

import fcntl
import json
from pathlib import Path
import subprocess
import sys
import time
import uuid

from codex_client import codex_limits, codex_request


STATE = Path.home() / ".local/state/codex-auto-reset/state.json"


def notify(message):
    print(message, flush=True)
    subprocess.run(
        ["/usr/bin/osascript", "-e",
         'on run argv\n display notification (item 1 of argv) with title "Codex auto-reset"\nend run',
         message],
        check=False, timeout=10,
    )


def check(state, dry_run=False):
    usage = codex_request()
    now = time.time()
    credits = (usage.get("rateLimitResetCredits") or {}).get("credits") or []
    candidates = [
        credit for credit in credits
        if credit.get("status") == "available"
        and credit.get("resetType") == "codexRateLimits"
        and credit.get("id") and credit.get("expiresAt")
        and 0 < credit["expiresAt"] - now <= 300
        and state.get("attempts", {}).get(credit["id"], {}).get("outcome")
        not in ("reset", "alreadyRedeemed", "noCredit")
    ]
    limits = codex_limits(usage)
    used = any(
        (limits.get(name) or {}).get("usedPercent", 0) > 0
        for name in ("primary", "secondary")
    )
    if not candidates or not used:
        if dry_run:
            print("No expiring credit with used allowance; nothing to redeem.")
        return
    credit = min(candidates, key=lambda c: c["expiresAt"])
    if dry_run:
        print(f"Would redeem one credit expiring in {int(credit['expiresAt'] - now)} seconds.")
        return

    attempts = state.setdefault("attempts", {})
    attempt = attempts.setdefault(credit["id"], {"idempotencyKey": str(uuid.uuid4())})
    # Persist before sending. Reuse this key if a timeout leaves the outcome unknown.
    STATE.write_text(json.dumps(state))
    result = codex_request("account/rateLimitResetCredit/consume", {
        "creditId": credit["id"], "idempotencyKey": attempt["idempotencyKey"],
    })
    outcome = result["outcome"]
    if outcome == "nothingToReset":
        # A definitive no-op can be tried again if usage changes before expiry.
        del attempts[credit["id"]]
    elif outcome in ("reset", "alreadyRedeemed", "noCredit"):
        attempt["outcome"] = outcome
    else:
        raise RuntimeError("Unrecognized Codex reset outcome")
    STATE.write_text(json.dumps(state))
    if outcome == "reset":
        notify("Used an expiring full reset. Your Codex allowance has been refreshed.")
    elif outcome == "noCredit":
        notify("Could not use the expiring reset: Codex reports it is no longer available.")


def main():
    STATE.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    with STATE.with_suffix(".lock").open("w") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            return
        # Do not discard unreadable state: it may contain an in-flight retry key.
        state = json.loads(STATE.read_text()) if STATE.exists() else {}
        dry_run = "--dry-run" in sys.argv
        try:
            check(state, dry_run=dry_run)
        except (OSError, RuntimeError, TimeoutError, ValueError, KeyError) as error:
            message = str(error)
            if dry_run:
                raise
            if state.get("lastError") != message:
                state["lastError"] = message
                STATE.write_text(json.dumps(state))
                notify("Check failed; retrying each minute. Open Codex usage if expiry is near.")
            print(message, file=sys.stderr, flush=True)
            return
        if not dry_run and state.pop("lastError", None) is not None:
            STATE.write_text(json.dumps(state))


if __name__ == "__main__":
    main()
