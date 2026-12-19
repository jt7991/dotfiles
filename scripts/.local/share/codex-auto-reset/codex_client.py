"""Codex app-server requests without starting a model turn or handling credentials."""

import json
import os
from pathlib import Path
import selectors
import subprocess
import time


CODEX = Path.home() / ".local/bin/codex"


def codex_request(method="account/rateLimits/read", params=None):
    with subprocess.Popen(
        [str(CODEX), "app-server", "--stdio"],
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL,
    ) as server:
        selector = selectors.DefaultSelector()
        selector.register(server.stdout, selectors.EVENT_READ)
        deadline = time.monotonic() + 25
        pending = b""

        def send(message):
            server.stdin.write(json.dumps(message).encode() + b"\n")
            server.stdin.flush()

        try:
            send({
                "id": 1,
                "method": "initialize",
                "params": {"clientInfo": {"name": "codex_usage", "version": "1.0"}},
            })
            while True:
                if not selector.select(max(0, deadline - time.monotonic())):
                    raise TimeoutError("Codex request timed out")
                chunk = os.read(server.stdout.fileno(), 65536)
                if not chunk:
                    raise RuntimeError("Codex server closed")
                pending += chunk
                while b"\n" in pending:
                    line, pending = pending.split(b"\n", 1)
                    message = json.loads(line)
                    if message.get("id") not in (1, 2):
                        continue
                    if "error" in message:
                        raise RuntimeError(f"Codex {method} request failed")
                    if message["id"] == 1:
                        send({"method": "initialized"})
                        send({"id": 2, "method": method, "params": params})
                    else:
                        return message["result"]
        finally:
            selector.close()
            server.terminate()
            try:
                server.wait(timeout=3)
            except subprocess.TimeoutExpired:
                server.kill()
                server.wait()


def codex_limits(usage):
    limits = (usage.get("rateLimitsByLimitId") or {}).get("codex")
    return limits if limits is not None else usage.get("rateLimits") or {}
