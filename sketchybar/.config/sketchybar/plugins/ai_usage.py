#!/usr/bin/python3
"""Show approved service usage; never print or cache credentials."""

import fcntl
import json
from pathlib import Path
import subprocess
import sys
import time
import urllib.error
import urllib.request


SKETCHYBAR = "/opt/homebrew/bin/sketchybar"
ELEVENLABS_BWS_ID = "2dfa35b6-78ad-42fc-b562-b4db00b1b52c"
CACHE = Path.home() / ".cache/sketchybar/elevenlabs_usage.json"


def usage_label(subscription):
    used = subscription["character_count"]
    limit = subscription["character_limit"]
    if limit <= 0:
        return "No allowance"
    return f"{100 * used / limit:.1f}% used"


def read_elevenlabs():
    # Source privately so shell setup and bws JSON cannot leak into bar logs.
    result = subprocess.run(
        ["/bin/zsh", "-c",
         "source ~/.zshrc >/dev/null 2>&1; "
         f'"$HOME/.local/bin/bws" secret get {ELEVENLABS_BWS_ID}'],
        stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=30,
        text=True,
    )
    if result.returncode:
        return "Bitwarden unavailable"
    key = json.loads(result.stdout)["value"].strip()
    request = urllib.request.Request(
        "https://api.elevenlabs.io/v1/user/subscription",
        headers={"xi-api-key": key},
    )
    with urllib.request.urlopen(request, timeout=15) as response:
        return usage_label(json.load(response))


def refresh():
    CACHE.parent.mkdir(parents=True, exist_ok=True)
    # Ignore concurrent opens while a request is already in progress.
    with CACHE.with_suffix(".lock").open("w") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            return
        try:
            cached = json.loads(CACHE.read_text())
            if 0 <= time.time() - cached["updated_at"] < 300:
                set_label(cached["label"])
                return
        except (OSError, ValueError, KeyError):
            pass
        set_label("Loading…")
        try:
            label = read_elevenlabs()
        except urllib.error.HTTPError as error:
            label = "Access denied" if error.code in (401, 403) else "Unavailable"
        except (OSError, ValueError, KeyError, subprocess.TimeoutExpired):
            label = "Unavailable"
        if label.endswith("% used") or label == "No allowance":
            # Cache only the display label, never bws output or API responses.
            CACHE.write_text(json.dumps({"label": label, "updated_at": time.time()}))
        set_label(label)


def set_label(label):
    subprocess.run([SKETCHYBAR, "--set", "ai_usage.elevenlabs", f"label={label}"], check=True)


def main():
    if "--toggle" in sys.argv:
        state = json.loads(subprocess.check_output([SKETCHYBAR, "--query", "codex_usage"]))
        if state.get("popup", {}).get("drawing") == "on":
            subprocess.run([SKETCHYBAR, "--set", "codex_usage", "popup.drawing=off"], check=True)
            return
        subprocess.run([SKETCHYBAR, "--set", "codex_usage", "popup.drawing=on"], check=True)
    # Refresh Antigravity quota in parallel with ElevenLabs.
    subprocess.Popen(
        ["/usr/bin/python3", str(Path(__file__).with_name("gemini_usage.py"))],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True,
    )
    refresh()


if __name__ == "__main__":
    main()
