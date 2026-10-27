#!/usr/bin/env bash
# dev-setup.sh — Collab 개발 환경 전체 부트스트랩
#
# 실행 순서:
#   1. 필수 도구 확인 (mprocs, 선택적으로 docker)
#   2. npm 의존성 설치
#   3. .env 초기화
#   4. Redis 선택적 기동 (COLLAB_USE_REDIS=1)
#   5. 전체 패키지 초기 빌드 (dist/ 확보)
#   6. mprocs TUI 실행
#
# 직접 실행: bash config/build/scripts/dev-setup.sh
# Makefile:  make up
set -euo pipefail

export COLLAB_ROOT="$(pwd)"

RESET='\033[0m'
BOLD='\033[1m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
RED='\033[0;31m'
CYAN='\033[0;36m'
USE_REDIS_OVERRIDE="${COLLAB_USE_REDIS-}"

log_info()  { echo -e "${CYAN}[setup]${RESET} $*"; }
log_ok()    { echo -e "${GREEN}[setup]${RESET} $*"; }
log_warn()  { echo -e "${YELLOW}[setup]${RESET} $*"; }
log_error() { echo -e "${RED}[setup]${RESET} $*" >&2; }

available_disk_mb() {
  df -Pm . | awk 'NR==2 { print $4 }'
}

check_disk_space() {
  local min_mb="${COLLAB_MIN_FREE_MB:-1024}"
  local warn_mb="${COLLAB_WARN_FREE_MB:-2048}"
  local available
  available="$(available_disk_mb)"

  if [ -z "$available" ]; then
    log_warn "Could not determine available disk space."
    return 0
  fi

  if [ "$available" -lt "$min_mb" ]; then
    log_error "Only ${available}MB free. Turborepo needs room for logs/cache replay."
    echo ""
    echo "  Try:"
    echo "    make clean-turbo   # removes local .turbo caches"
    echo "    make clean-cache   # removes .turbo caches and npm cache"
    echo "    make disk          # shows common cache sizes"
    echo ""
    echo "  Tip: Vercel Remote Cache reduces local rebuild pressure:"
    echo "    make turbo-cache"
    echo ""
    exit 1
  fi

  if [ "$available" -lt "$warn_mb" ]; then
    log_warn "Only ${available}MB free. Builds may still fail if local logs/caches grow."
    log_warn "Consider: make clean-cache"
  else
    log_ok "Disk space check passed (${available}MB free)."
  fi
}

# ── 1. 필수 도구 확인 ──────────────────────────────────────────────────────────
log_info "Checking required tools..."

if ! command -v mprocs >/dev/null 2>&1; then
  log_error "mprocs not found."
  echo ""
  echo "  Install with: brew install mprocs"
  echo "  Or run:       make install-tools"
  echo ""
  exit 1
fi

log_ok "mprocs $(mprocs --version 2>/dev/null | head -1 || echo 'found')"

check_disk_space

# ── 2. npm 의존성 ──────────────────────────────────────────────────────────────
if [ ! -d node_modules ]; then
  log_info "node_modules not found — running npm ci..."
  npm ci
  log_ok "Dependencies installed."
else
  log_info "node_modules present, skipping install."
fi

# ── 3. .env 초기화 ─────────────────────────────────────────────────────────────
if [ ! -f .env ]; then
  if [ -f .env.example ]; then
    cp .env.example .env
    log_ok "Created .env from .env.example — review and adjust values as needed."
  else
    log_warn ".env.example not found. Skipping .env creation."
  fi
fi

# .env 로드 (주석·공백 제외)
if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  source <(
    grep -v '^\s*#' .env |
      grep -v '^\s*$' |
      grep -vE '^\s*[A-Za-z_][A-Za-z0-9_]*=\s*$'
  )
  set +a
  log_info "Loaded .env"
fi

# 저장소별 비밀값은 선택된 어댑터의 별도 환경 파일에서 덮어쓸 수 있다.
if [ "${STORAGE_ADAPTER:-}" = "notion" ] && [ -f .env.notion ]; then
  set -a
  # shellcheck disable=SC1091
  source <(
    grep -v '^\s*#' .env.notion |
      grep -v '^\s*$' |
      grep -vE '^\s*[A-Za-z_][A-Za-z0-9_]*=\s*$'
  )
  set +a
  log_info "Loaded .env.notion"
fi

# 로컬 개발 서비스 간 자격 증명은 프로세스 수명 동안만 생성한다. 값은
# 로그나 추적 파일에 기록하지 않으며, 명시적으로 설정된 값은 그대로 쓴다.
if [ "${NODE_ENV:-development}" != "production" ]; then
  generate_local_token() {
    node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('base64url'))"
  }

  if [ -z "${COLLAB_INTERNAL_SERVICE_TOKEN:-}" ]; then
    export COLLAB_INTERNAL_SERVICE_TOKEN="$(generate_local_token)"
  fi

  configured_chat_identities=0
  for identity_key in \
    COLLAB_CHAT_SERVICE_IDENTITIES_JSON \
    COLLAB_ADMIN_SERVICE_IDENTITIES_JSON \
    COLLAB_BOARD_SERVICE_IDENTITIES_JSON; do
    if [ -n "${!identity_key:-}" ]; then
      configured_chat_identities=$((configured_chat_identities + 1))
    fi
  done
  if [ "$configured_chat_identities" -ne 0 ] && [ "$configured_chat_identities" -ne 3 ]; then
    log_error "Chat, Admin, and Board service identities must be configured together."
    exit 1
  fi
  if [ "$configured_chat_identities" -eq 0 ]; then
    admin_chat_token="$(generate_local_token)"
    board_chat_token="$(generate_local_token)"
    export COLLAB_ADMIN_SERVICE_IDENTITIES_JSON="[{\"serviceId\":\"local-dev-chat-admin\",\"token\":\"${admin_chat_token}\",\"capabilities\":[\"team:read\"]}]"
    export COLLAB_BOARD_SERVICE_IDENTITIES_JSON="[{\"serviceId\":\"local-dev-chat-board\",\"token\":\"${board_chat_token}\",\"capabilities\":[\"workspace:read\"]}]"
    export COLLAB_CHAT_SERVICE_IDENTITIES_JSON="[{\"serviceId\":\"local-dev-chat-admin\",\"audience\":\"admin\",\"token\":\"${admin_chat_token}\",\"capabilities\":[\"team:read\"]},{\"serviceId\":\"local-dev-chat-board\",\"audience\":\"board\",\"token\":\"${board_chat_token}\",\"capabilities\":[\"workspace:read\"]}]"
    unset admin_chat_token board_chat_token
  fi

  if [ -z "${COLLAB_REPORTING_SERVICE_IDENTITIES_JSON:-}" ]; then
    report_reader_token="$(generate_local_token)"
    export COLLAB_REPORTING_SERVICE_IDENTITIES_JSON="[{\"serviceId\":\"local-dev-report-reader\",\"token\":\"${report_reader_token}\",\"capabilities\":[\"report:read\"]}]"
    unset report_reader_token
  fi
fi

case "${STORAGE_ADAPTER:-obsidian}" in
  notion)
    if [ -z "${NOTION_API_KEY:-}" ] ||
       [ -z "${NOTION_DOCUMENTS_DB_ID:-${NOTION_WORKSPACE_DB_ID:-}}" ] ||
       [ -z "${NOTION_TEAMS_DB_ID:-}" ]; then
      log_warn "Notion credentials incomplete (NOTION_API_KEY / NOTION_DOCUMENTS_DB_ID / NOTION_TEAMS_DB_ID)."
      log_warn "Services will start but storage will show an error until configured."
      log_warn "→ Configure from the app: Settings (⚙) → 저장소"
    fi
    ;;
  obsidian)
    if [ -z "${VAULT_PATH:-}" ]; then
      log_warn "VAULT_PATH is not set — Obsidian storage will be unconfigured on startup."
      log_warn "Services will start but storage will show an error until configured."
      log_warn "→ Configure from the app: Settings (⚙) → 저장소"
    fi
    ;;
  *)
    log_error "STORAGE_ADAPTER must be either obsidian or notion (got: ${STORAGE_ADAPTER})."
    exit 1
    ;;
esac

# ── 4. 선택적 Redis 기동 ────────────────────────────────────────────────────────
if [ -n "$USE_REDIS_OVERRIDE" ]; then
  USE_REDIS="$USE_REDIS_OVERRIDE"
else
  USE_REDIS="${COLLAB_USE_REDIS:-0}"
fi
if [ "$USE_REDIS" != "0" ] && [ "$USE_REDIS" != "1" ]; then
  log_error "COLLAB_USE_REDIS must be either 0 or 1 (received: ${USE_REDIS})."
  exit 1
fi

if [ "$USE_REDIS" = "1" ]; then
  if ! command -v docker >/dev/null 2>&1; then
    log_error "COLLAB_USE_REDIS=1 requires Docker Desktop: https://www.docker.com/products/docker-desktop"
    exit 1
  fi

  if ! docker info >/dev/null 2>&1; then
    log_error "COLLAB_USE_REDIS=1 requires a running Docker daemon."
    exit 1
  fi

  log_ok "docker $(docker --version | awk '{print $3}' | tr -d ',')"
  log_info "Starting Redis..."
  docker compose up -d redis

  log_info "Waiting for Redis to be ready..."
  ATTEMPTS=0
  MAX_ATTEMPTS=30
  until docker compose exec -T redis redis-cli ping 2>/dev/null | grep -q PONG; do
    ATTEMPTS=$((ATTEMPTS + 1))
    if [ "$ATTEMPTS" -ge "$MAX_ATTEMPTS" ]; then
      log_error "Redis did not become ready after ${MAX_ATTEMPTS}s. Check: docker compose logs redis"
      exit 1
    fi
    sleep 1
  done
  log_ok "Redis is ready."
else
  log_info "Redis disabled for the default local runtime."
fi

# ── 5. 초기 빌드 ───────────────────────────────────────────────────────────────
# 전체 패키지를 먼저 빌드해 런타임 서비스 dist/와 웹 프로덕션 빌드가
# 모두 정상인지 확인한다. Vite dev server는 이후 mprocs에서 별도로 실행된다.
log_info "Building all packages (initial build)..."
npx turbo run build --concurrency=8
log_ok "Initial build complete."

# ── 6. mprocs TUI 실행 ─────────────────────────────────────────────────────────
echo ""
echo -e "${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${RESET}"
echo -e "${BOLD}  Collab dev environment ready — launching mprocs      ${RESET}"
echo -e "${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${RESET}"
echo ""
echo "  Services:"
echo "    workspace        http://localhost:${WORKSPACE_PORT:-3002}"
echo "    team             http://localhost:${TEAM_PORT:-3003}"
echo "    chat             http://localhost:3001"
echo "    report          http://localhost:${REPORT_HTTP_PORT:-3004} + gRPC ${REPORT_GRPC_URL:-localhost:5001}"
echo "    plugin-settings  gRPC ${PLUGIN_SETTINGS_GRPC_URL:-localhost:5010}"
echo "    workspace RSC    http://localhost:${WORKSPACE_RSC_PORT:-13002}"
echo "    team RSC         http://localhost:${TEAM_RSC_PORT:-13003}"
echo "    report RSC       http://localhost:${REPORT_RSC_PORT:-13004}"
echo "    web              http://localhost:5173"
echo ""
echo "  Redis: ${USE_REDIS} (set COLLAB_USE_REDIS=1 to enable)"
echo ""
echo "  mprocs keys: r=restart  x=stop  s=start  q=quit"
echo ""

exec mprocs --config config/build/processes/mprocs.yaml
