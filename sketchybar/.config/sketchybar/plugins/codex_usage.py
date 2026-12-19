#!/usr/bin/python3
"""Read account usage through Codex's app-server without starting a model turn."""

from datetime import datetime
import os
from pathlib import Path
import subprocess
import sys

sys.path.insert(0, str(Path.home() / ".local/share/codex-auto-reset"))
from codex_client import codex_limits, codex_request


SKETCHYBAR = "/opt/homebrew/bin/sketchybar"


def weekly_window(usage):
    # Weekly limits can be primary or secondary depending on the plan.
    limits = codex_limits(usage)
    for name in ("primary", "secondary"):
        window = limits.get(name) or {}
        if window.get("windowDurationMins") == 7 * 24 * 60:
            return window
    return {}


def weekly_label(usage):
    window = weekly_window(usage)
    return f"{window['usedPercent']}%" if window else "unavailable"


def popup_updates(usage):
    limits = codex_limits(usage)
    window = weekly_window(usage)
    plan = (limits.get("planType") or "").title()
    used = window.get("usedPercent")
    title = plan or "Usage unavailable"
    if used is not None:
        title = f"{plan + ' · ' if plan else ''}{max(0, 100 - used):g}% left"
    reset_at = window.get("resetsAt")
    reset = datetime.fromtimestamp(reset_at).strftime("%a %b %-d, %-I:%M %p") if reset_at else "Not reported"
    reset_credits = usage.get("rateLimitResetCredits") or {}
    full_resets = reset_credits.get("availableCount")
    full_resets_label = f"{full_resets}"
    expirations = [
        credit["expiresAt"] for credit in reset_credits.get("credits") or []
        if credit.get("status") == "available" and credit.get("expiresAt")
    ]
    if expirations:
        next_expiry = datetime.fromtimestamp(min(expirations)).strftime("%b %-d")
        full_resets_label += f" · expires {next_expiry}"
    return {
        "ai_usage.codex": [f"label={title}"],
        "ai_usage.weekly": [
            f"label={used:g}% used" if used is not None else "label=Unavailable",
            f"slider.percentage={min(100, max(0, used)) if used is not None else 0}",
            f"slider.background.drawing={'on' if used is not None else 'off'}",
        ],
        "ai_usage.reset": [f"label={reset}", f"drawing={'on' if reset_at else 'off'}"],
        "ai_usage.full_resets": [
            f"label={full_resets_label}",
            "label.width=190",
            f"drawing={'on' if full_resets is not None else 'off'}",
        ],
    }


def main():
    if os.environ.get("SENDER") == "mouse.exited.global":
        subprocess.run([SKETCHYBAR, "--set", "codex_usage", "popup.drawing=off"], check=True)
        return
    try:
        usage = codex_request()
        label = weekly_label(usage)
        updates = popup_updates(usage)
    except (OSError, RuntimeError, TimeoutError, ValueError, KeyError):
        label = "unavailable"
        updates = popup_updates({})
    command = [SKETCHYBAR, "--set", os.environ.get("NAME", "codex_usage"), f"label={label}"]
    for name, properties in updates.items():
        command.extend(["--set", name, *properties])
    subprocess.run(command, check=True)


if __name__ == "__main__":
    main()
