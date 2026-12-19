#!/usr/bin/env python3
"""Read Jacob's Finni checkout/port state without sourcing env files or changing it."""

import argparse
import http.client
import json
import os
from pathlib import Path
import re
import shlex
import shutil
import subprocess


APP_PORTS = {
    "backend": "BACKEND_PORT",
    "mission-control": "MISSION_CONTROL_PORT",
    "den": "DEN_PORT",
    "orbit": "ORBIT_PORT",
    "fotivity": "FOTIVITY_PORT",
    "parent-portal": "PARENT_PORTAL_PORT",
    "mission-control-messenger": "MESSENGER_PORT",
}
PORT_OFFSETS = dict(zip(APP_PORTS, range(len(APP_PORTS))))
ALLOWED_STATE_KEYS = {"ROOT", "NAME", "PORT_BASE", "FRONTEND_PORT", *APP_PORTS.values()}


def git_output(root, *arguments):
    environment = dict(os.environ, GIT_OPTIONAL_LOCKS="0")
    result = subprocess.run(
        ["git", "-C", str(root), *arguments], capture_output=True, text=True,
        timeout=5, check=False, env=environment,
    )
    return result.stdout.strip() if result.returncode == 0 else None


def is_finni_remote(remote):
    return bool(re.search(r"(?:[:/])Finni-Health/finni(?:\.git)?/?$", remote or "", re.IGNORECASE))


def read_port_state(state_file, root):
    """Parse literal, allowlisted assignments only; never evaluate shell contents."""
    if not state_file.is_file():
        return {"status": "missing", "ports": {}}
    if state_file.stat().st_size > 16384:
        return {"status": "invalid", "ports": {}}
    values = {}
    for line in state_file.read_text().splitlines():
        key, separator, raw_value = line.partition("=")
        if not separator or key not in ALLOWED_STATE_KEYS:
            continue
        try:
            parts = shlex.split(raw_value)
        except ValueError:
            return {"status": "invalid", "ports": {}}
        if len(parts) == 1:
            values[key] = parts[0]
    assigned_root = values.get("ROOT")
    if not assigned_root or Path(assigned_root).resolve() != root.resolve():
        return {"status": "root_mismatch", "ports": {}}
    base_text = values.get("PORT_BASE", "")
    base = int(base_text) if base_text.isdigit() else None
    ports = {}
    for app, key in APP_PORTS.items():
        candidate = values.get(key)
        if candidate is None and app == "mission-control":
            candidate = values.get("FRONTEND_PORT")
        if candidate is None and base is not None:
            candidate = str(base + PORT_OFFSETS[app])
        if candidate and candidate.isdigit() and 1 <= int(candidate) <= 65535:
            ports[app] = int(candidate)
    return {"status": "matched", "ports": ports}


def listening_processes(port):
    executable = shutil.which("lsof")
    if not executable:
        return None
    try:
        result = subprocess.run(
            [executable, "-nP", f"-iTCP:{port}", "-sTCP:LISTEN", "-Fp"],
            capture_output=True, text=True, timeout=2, check=False,
        )
    except subprocess.TimeoutExpired:
        return None
    return sorted({int(line[1:]) for line in result.stdout.splitlines() if re.fullmatch(r"p\d+", line)})


def backend_health(port):
    connection = http.client.HTTPConnection("127.0.0.1", port, timeout=1.5)
    try:
        connection.request("GET", "/healthcheck")
        response = connection.getresponse()
        return {"http_status": response.status, "ready": response.status == 200}
    except (OSError, http.client.HTTPException):
        return {"http_status": None, "ready": False}
    finally:
        connection.close()


def build_context(root, state_dir, check=False):
    discovered = git_output(root, "rev-parse", "--show-toplevel")
    if discovered is None:
        raise ValueError("Run this command inside a Finni checkout or pass --root.")
    root = Path(discovered).resolve()
    if not is_finni_remote(git_output(root, "config", "--get", "remote.origin.url")):
        raise ValueError("This personal helper only supports the Finni-Health/finni repository.")
    state_file = state_dir / "worktrees" / (root.name + ".env")
    state = read_port_state(state_file, root)
    apps = {}
    for app in APP_PORTS:
        package = root / "packages" / app
        info = {"package_exists": (package / "package.json").is_file()}
        port = state["ports"].get(app)
        if info["package_exists"] and port:
            info.update(port=port, url=f"http://localhost:{port}")
            if check:
                info["listener_pids"] = listening_processes(port)
                if app == "backend":
                    info["healthcheck"] = backend_health(port)
        apps[app] = info
    return {
        "root": str(root), "branch": git_output(root, "branch", "--show-current"),
        "fin": str(Path(shutil.which("fin")).resolve()) if shutil.which("fin") else None,
        "port_state_file": str(state_file), "port_state_status": state["status"],
        "root_node_modules_exists": (root / "node_modules").is_dir(), "apps": apps,
        "checks": "local listeners and backend healthcheck" if check else "static read-only state; no readiness claim",
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path.cwd())
    parser.add_argument("--check", action="store_true", help="Also check local listeners and /healthcheck (bounded; no response bodies).")
    arguments = parser.parse_args()
    state_dir = Path(os.environ.get("FIN_STATE_DIR", str(Path.home() / ".local/share/fin"))).expanduser()
    try:
        result = build_context(arguments.root, state_dir, arguments.check)
    except (ValueError, OSError, subprocess.TimeoutExpired) as error:
        print(json.dumps({"error": str(error)}))
        return 1
    print(json.dumps(result, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
