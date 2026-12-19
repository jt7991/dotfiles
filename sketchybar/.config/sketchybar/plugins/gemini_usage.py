#!/usr/bin/python3
"""Show Antigravity (Gemini / Claude) quota via the T3 Code CLI without a model turn."""

from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
import fcntl
import json
import os
from pathlib import Path
import subprocess
import time


SKETCHYBAR = "/opt/homebrew/bin/sketchybar"
T3 = Path.home() / ".t3"
CACHE = Path.home() / ".cache/sketchybar/gemini_usage.json"
MAX_AGE = 60

# (sketchybar item, quota group id prefix, window)
ROWS = (
    ("ai_usage.gemini_5h", "gemini", "5h"),
    ("ai_usage.gemini_weekly", "gemini", "weekly"),
    ("ai_usage.claude_5h", "3p", "5h"),
    ("ai_usage.claude_weekly", "3p", "weekly"),
)


def newest(paths):
    paths = [p for p in paths if p.exists()]
    return max(paths, key=lambda p: p.stat().st_mtime) if paths else None


def run_cli(command):
    binary = newest(T3.glob("tools/antigravity-acp/darwin-arm64/versions/*/antigravity"))
    home = newest(T3.glob("userdata/providers/antigravity/*/antigravity-acp"))
    if not binary or not home:
        raise RuntimeError("Antigravity CLI not installed by T3 Code")
    # Drop agent-session variables so the CLI uses its own cached Google login.
    env = {k: v for k, v in os.environ.items() if not k.startswith("ANTIGRAVITY_")}
    env.update(GEMINI_HOME=str(home.parent), AGY_ACP_FORCE_FILE_STORAGE="1")
    result = subprocess.run(
        [str(binary), "-p", command, "--output-format", "json", "--print-timeout", "30s"],
        cwd=Path.home(), env=env, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL, text=True, timeout=45,
    )
    lines = [line for line in result.stdout.splitlines() if line.startswith("{")]
    if result.returncode or not lines:
        raise RuntimeError("Antigravity CLI failed")
    return json.loads(lines[-1])


def fetch():
    with ThreadPoolExecutor(2) as pool:
        usage, credits = pool.map(run_cli, ("/usage", "/credits"))
    buckets = {
        bucket["id"]: bucket
        for group in usage["command"]["data"]["groups"]
        for bucket in group["buckets"]
    }
    credit_line = next(
        (line for line in credits.get("response", "").splitlines() if line.startswith("Remaining credits")),
        "",
    )
    return {
        "buckets": buckets,
        "credits": credit_line.split("\t")[-1].strip() if credit_line else None,
        "updated_at": time.time(),
    }


def reset_label(bucket, window):
    reset = datetime.fromisoformat(bucket["reset_time"].replace("Z", "+00:00")).astimezone()
    return reset.strftime("%-I:%M %p" if window == "5h" else "%a %-I:%M %p")


def updates(data):
    credits = (data or {}).get("credits")
    out = {"ai_usage.gemini": [f"label={f'{credits} AI credits' if credits is not None else 'Unavailable'}"]}
    buckets = (data or {}).get("buckets", {})
    for item, prefix, window in ROWS:
        bucket = buckets.get(f"{prefix}-{window}")
        if not bucket:
            out[item] = ["label=Unavailable", "slider.percentage=0"]
            continue
        used = round(100 * (1 - bucket["remaining_fraction"]))
        used = min(100, max(0, used))
        out[item] = [f"label={used}% · {reset_label(bucket, window)}", f"slider.percentage={used}"]
    return out


def apply(data):
    command = [SKETCHYBAR]
    for name, properties in updates(data).items():
        command.extend(["--set", name, *properties])
    subprocess.run(command, check=True)


def main():
    CACHE.parent.mkdir(parents=True, exist_ok=True)
    try:
        cached = json.loads(CACHE.read_text())
        apply(cached)
        if 0 <= time.time() - cached["updated_at"] < MAX_AGE:
            return
    except (OSError, ValueError, KeyError):
        pass
    # Skip if another refresh is already running.
    with CACHE.with_suffix(".lock").open("w") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            return
        try:
            data = fetch()
        except (OSError, RuntimeError, ValueError, KeyError, subprocess.TimeoutExpired):
            if not CACHE.exists():
                apply(None)
            return
        CACHE.write_text(json.dumps(data))
        apply(data)


if __name__ == "__main__":
    main()
