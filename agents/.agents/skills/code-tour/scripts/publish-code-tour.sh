#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "Usage: $0 <code-tour.html>" >&2
  exit 2
fi

source_file=$1
if [[ ! -f "$source_file" ]]; then
  echo "Code tour not found: $source_file" >&2
  exit 1
fi

for required_command in curl jq lsof python3 tailscale; do
  if ! command -v "$required_command" >/dev/null 2>&1; then
    echo "Required command is not installed: $required_command" >&2
    exit 1
  fi
done

tailscale_ip=$(tailscale ip -4 2>/dev/null | head -1)
if [[ -z "$tailscale_ip" ]]; then
  echo "Tailscale is not connected." >&2
  exit 1
fi

publish_directory=${PI_CODE_TOUR_PUBLISH_DIR:-"$HOME/.pi/agent/code-tours"}
server_port=${PI_CODE_TOUR_SERVER_PORT:-41738}
runtime_directory="$HOME/.pi/agent/run"
log_directory="$HOME/.pi/agent/logs"
pid_file="$runtime_directory/code-tour-server.pid"
log_file="$log_directory/code-tour-server.log"
mkdir -p "$publish_directory" "$runtime_directory" "$log_directory"

published_file="$publish_directory/$(basename "$source_file")"
server_marker="pi-code-tour-server-v1"
marker_file="$publish_directory/.pi-code-tour-server"
cp "$source_file" "$published_file"
printf '%s\n' "$server_marker" >"$marker_file"

server_health_url="http://${tailscale_ip}:${server_port}/.pi-code-tour-server"
server_health=$(curl --fail --silent --max-time 2 "$server_health_url" 2>/dev/null || true)
if [[ "$server_health" != "$server_marker" ]]; then
  if [[ -f "$pid_file" ]]; then
    existing_pid=$(<"$pid_file")
    existing_command=$(ps -p "$existing_pid" -o command= 2>/dev/null || true)
    if [[
      "$existing_command" == *"http.server $server_port"* &&
      "$existing_command" == *"--directory $publish_directory"*
    ]]; then
      kill "$existing_pid"
      for attempt_number in {1..20}; do
        if ! kill -0 "$existing_pid" >/dev/null 2>&1; then
          break
        fi
        sleep 0.1
      done
    fi
    rm -f "$pid_file"
  fi

  if lsof -nP -iTCP:"$server_port" -sTCP:LISTEN >/dev/null 2>&1; then
    echo "Another process is already using ${tailscale_ip}:${server_port}." >&2
    exit 1
  fi

  nohup python3 -m http.server "$server_port" \
    --bind "$tailscale_ip" \
    --directory "$publish_directory" \
    >>"$log_file" 2>&1 </dev/null &
  server_pid=$!
  printf '%s\n' "$server_pid" >"$pid_file"
fi

encoded_filename=$(python3 -c 'import sys, urllib.parse; print(urllib.parse.quote(sys.argv[1]))' "$(basename "$published_file")")
tailscale_dns_name=$(tailscale status --json 2>/dev/null | jq -r '.Self.DNSName // empty' | sed 's/\.$//')
if [[ -n "$tailscale_dns_name" ]]; then
  published_url="http://${tailscale_dns_name}:${server_port}/${encoded_filename}"
else
  published_url="http://${tailscale_ip}:${server_port}/${encoded_filename}"
fi

for attempt_number in {1..20}; do
  if curl --fail --silent --show-error --max-time 2 "$published_url" >/dev/null 2>&1; then
    printf '%s\n' "$published_url"
    exit 0
  fi
  sleep 0.25
done

echo "Code tour server did not make the file reachable: $published_url" >&2
exit 1
