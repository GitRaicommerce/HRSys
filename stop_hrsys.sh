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

stop_by_pid_file() {
  local name="$1"
  local file="$2"

  if [[ ! -f "$file" ]]; then
    echo "[INFO] $name PID файл не е намерен."
    return 0
  fi

  local pid
  pid="$(tr -d '[:space:]' < "$file")"

  if is_pid_running "$pid"; then
    echo "[INFO] Спирам $name (PID: $pid)..."
    kill "$pid" 2>/dev/null || true
    sleep 1
    if is_pid_running "$pid"; then
      kill -9 "$pid" 2>/dev/null || true
    fi
    echo "[OK] $name е спрян"
  else
    echo "[INFO] $name не работи (stale PID)."
  fi

  rm -f "$file"
}

stop_by_port() {
  local port="$1"
  local name="$2"

  local pid
  pid="$(ss -ltnp "sport = :$port" 2>/dev/null | grep -oP 'pid=\K\d+' | head -n1 || true)"
  if [[ -n "$pid" ]] && is_pid_running "$pid"; then
    echo "[INFO] Спирам $name по порт $port (PID: $pid)..."
    kill "$pid" 2>/dev/null || true
    sleep 1
    if is_pid_running "$pid"; then
      kill -9 "$pid" 2>/dev/null || true
    fi
  fi
}

stop_by_pid_file "Backend" "$BACK_PID_FILE"
stop_by_pid_file "Frontend" "$FRONT_PID_FILE"
stop_by_port 8000 "Backend"
stop_by_port 3000 "Frontend"

echo "[READY] Услугите са спрени."
