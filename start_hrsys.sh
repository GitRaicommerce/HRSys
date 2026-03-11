#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RUN_DIR="$ROOT_DIR/.run"
BACK_PID_FILE="$RUN_DIR/backend.pid"
FRONT_PID_FILE="$RUN_DIR/frontend.pid"
BACK_LOG="$RUN_DIR/backend.log"
FRONT_LOG="$RUN_DIR/frontend.log"

mkdir -p "$RUN_DIR"

is_pid_running() {
  local pid="$1"
  [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null
}

read_pid_file() {
  local file="$1"
  if [[ -f "$file" ]]; then
    tr -d '[:space:]' < "$file"
  fi
}

find_port_pid() {
  local port="$1"
  ss -ltnp "sport = :$port" 2>/dev/null | grep -oP 'pid=\K\d+' | head -n1 || true
}

free_port_if_owned_by_dev_process() {
  local port="$1"
  local pid
  pid="$(find_port_pid "$port")"
  if [[ -z "$pid" ]]; then
    return 0
  fi

  local command
  command="$(ps -p "$pid" -o comm= 2>/dev/null | tr -d '[:space:]')"

  case "$command" in
    python|python3|node|npm)
      echo "[INFO] Освобождавам порт $port (PID: $pid, command: $command)..."
      kill "$pid" 2>/dev/null || true
      sleep 1
      if is_pid_running "$pid"; then
        kill -9 "$pid" 2>/dev/null || true
      fi
      ;;
    *)
      echo "[ERROR] Порт $port е зает от процес '$command' (PID: $pid)."
      echo "        Спрете го ръчно и стартирайте скрипта отново."
      exit 1
      ;;
  esac
}

start_backend() {
  local existing_pid
  existing_pid="$(read_pid_file "$BACK_PID_FILE")"

  if is_pid_running "$existing_pid"; then
    echo "[OK] Backend вече работи (PID: $existing_pid)"
    return 0
  fi

  free_port_if_owned_by_dev_process 8000

  if [[ ! -x "$ROOT_DIR/backend/venv/bin/python" ]]; then
    echo "[INFO] Създавам backend виртуална среда..."
    (cd "$ROOT_DIR/backend" && python3 -m venv venv)
  fi

  local py_bin=""
  if [[ -x "$ROOT_DIR/backend/venv/bin/python" ]]; then
    py_bin="$ROOT_DIR/backend/venv/bin/python"
  elif [[ -x "$ROOT_DIR/.venv/bin/python" ]]; then
    py_bin="$ROOT_DIR/.venv/bin/python"
  elif command -v python3 >/dev/null 2>&1; then
    py_bin="$(command -v python3)"
  else
    echo "[ERROR] Не е намерен Python."
    exit 1
  fi

  if ! "$py_bin" -c "import fastapi, sqlalchemy, docx" >/dev/null 2>&1; then
    echo "[INFO] Инсталирам backend зависимости..."
    (cd "$ROOT_DIR/backend" && "$py_bin" -m pip install -r requirements.txt)
  fi

  echo "[INFO] Стартирам backend на порт 8000..."
  (
    cd "$ROOT_DIR/backend"
    nohup "$py_bin" main.py > "$BACK_LOG" 2>&1 &
    echo $! > "$BACK_PID_FILE"
  )

  for _ in {1..30}; do
    if curl -fsS "http://127.0.0.1:8000/" >/dev/null 2>&1; then
      echo "[OK] Backend е стартиран: http://localhost:8000"
      return 0
    fi
    sleep 1
  done

  echo "[ERROR] Backend не стартира успешно. Лог: $BACK_LOG"
  exit 1
}

start_frontend() {
  local existing_pid
  existing_pid="$(read_pid_file "$FRONT_PID_FILE")"

  if is_pid_running "$existing_pid"; then
    echo "[OK] Frontend вече работи (PID: $existing_pid)"
    return 0
  fi

  free_port_if_owned_by_dev_process 3000

  if ! command -v npm >/dev/null 2>&1; then
    echo "[ERROR] npm не е намерен. Инсталирайте Node.js 18+"
    exit 1
  fi

  if [[ ! -d "$ROOT_DIR/frontend/node_modules" ]]; then
    echo "[INFO] Инсталирам frontend зависимости..."
    (cd "$ROOT_DIR/frontend" && npm install)
  fi

  echo "[INFO] Стартирам frontend на порт 3000..."
  (
    cd "$ROOT_DIR/frontend"
    nohup npm run dev -- --host 0.0.0.0 --port 3000 > "$FRONT_LOG" 2>&1 &
    echo $! > "$FRONT_PID_FILE"
  )

  for _ in {1..30}; do
    if curl -fsS "http://127.0.0.1:3000/" >/dev/null 2>&1; then
      echo "[OK] Frontend е стартиран: http://localhost:3000"
      return 0
    fi
    sleep 1
  done

  echo "[ERROR] Frontend не стартира успешно. Лог: $FRONT_LOG"
  exit 1
}

start_backend
start_frontend

echo ""
echo "[READY] HR System е активна:"
echo "        UI:  http://localhost:3000"
echo "        API: http://localhost:8000"
