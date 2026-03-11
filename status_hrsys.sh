#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RUN_DIR="$ROOT_DIR/.run"
BACK_PID_FILE="$RUN_DIR/backend.pid"
FRONT_PID_FILE="$RUN_DIR/frontend.pid"

is_pid_running() {
  local pid="$1"
  [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null
}

print_status() {
  local name="$1"
  local port="$2"
  local pid_file="$3"

  local pid_from_file=""
  if [[ -f "$pid_file" ]]; then
    pid_from_file="$(tr -d '[:space:]' < "$pid_file")"
  fi

  local port_pid
  port_pid="$(ss -ltnp "sport = :$port" 2>/dev/null | grep -oP 'pid=\K\d+' | head -n1 || true)"

  if [[ -n "$port_pid" ]] && is_pid_running "$port_pid"; then
    echo "[UP]   $name: port $port, PID $port_pid"
  elif is_pid_running "$pid_from_file"; then
    echo "[WARN] $name: PID $pid_from_file работи, но port $port не слуша"
  else
    echo "[DOWN] $name: port $port"
  fi
}

print_status "Backend" 8000 "$BACK_PID_FILE"
print_status "Frontend" 3000 "$FRONT_PID_FILE"

echo ""
echo "UI:  http://localhost:3000"
echo "API: http://localhost:8000"
