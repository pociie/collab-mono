.PHONY: help setup install-tools up up-redis up-dapr \
        infra-up infra-down infra-status \
        install build build-backend build-web \
        turbo-login turbo-link turbo-cache turbo-cache-status \
        dev serve serve-backend serve-web \
        start start-workspace start-team start-chat start-report start-tracker start-plugin-settings \
        health disk git-garbage clean clean-turbo clean-git-garbage clean-cache

# ── Meta ──────────────────────────────────────────────────────────────────────
help:
	@echo ""
	@echo "  Collab local dev commands"
	@echo ""
	@echo "  ★ 권장 개발 진입점"
	@echo "    make up             Redis 없이 초기 빌드 + 모든 서비스 + mprocs TUI 실행"
	@echo "    make up-redis       Redis를 포함한 로컬 개발 환경 실행"
	@echo "    make up-dapr        빌드 후 모든 서비스를 Dapr sidecar 와 함께 실행"
	@echo "    make install-tools  개발 도구 설치 (mprocs)"
	@echo ""
	@echo "  Setup"
	@echo "    make setup          Copy .env.example → .env, install deps"
	@echo ""
	@echo "  Infrastructure (Redis via Docker)"
	@echo "    make infra-up       Start Redis container"
	@echo "    make infra-down     Stop and remove containers"
	@echo "    make infra-status   Show container status"
	@echo ""
	@echo "  Build  (Turborepo — respects dependency order)"
	@echo "    make build          Build all packages"
	@echo "    make build-backend  Build backend services only"
	@echo "    make build-web      Build web app only"
	@echo "    make turbo-cache    Login/link Vercel Remote Cache for Turborepo"
	@echo "    make turbo-cache-status"
	@echo ""
	@echo "  Dev mode  (watch compile, no Node process)"
	@echo "    make dev            turbo run dev — all packages watch-compile"
	@echo ""
	@echo "  Serve mode  (run compiled Node servers)"
	@echo "    make serve          Run all services (nodemon, no Dapr)"
	@echo "    make serve-backend  Run backend services only"
	@echo "    make serve-web      Run Vite dev server only"
	@echo ""
	@echo "  Start mode  (Dapr 연동 서비스는 sidecar 사용 — requires Dapr CLI)"
	@echo "    make start          Start all runtime services"
	@echo "    make start-workspace"
	@echo "    make start-team"
	@echo "    make start-chat"
	@echo "    make start-report"
	@echo "    make start-tracker"
	@echo ""
	@echo "  Diagnostics"
	@echo "    make health         Check each service health endpoint"
	@echo "    make disk           Show free disk and common build cache sizes"
	@echo "    make git-garbage    Show Git object/garbage usage for the current Git root"
	@echo "    make clean          Delete all dist/ directories"
	@echo "    make clean-turbo    Delete local Turbo cache entries only"
	@echo "    make clean-git-garbage"
	@echo "    make clean-cache    Delete Turbo cache entries + npm/uv caches"
	@echo ""

# ── 개발 환경 진입점 ──────────────────────────────────────────────────────────
# 전체 초기 빌드 → mprocs TUI (watch compile + 모든 서비스, Redis 미사용)
up:
	@bash scripts/dev-setup.sh

# Redis를 사용하는 로컬 통합 개발 환경
up-redis:
	@COLLAB_USE_REDIS=1 bash scripts/dev-setup.sh

# 빌드 후 모든 서비스를 Dapr sidecar 와 함께 실행 (Redis 필요)
up-dapr: infra-up build
	$(MAKE) start

# mprocs 등 개발 도구 설치 (macOS Homebrew)
install-tools:
	brew install mprocs
	@echo "mprocs installed. Run 'make up' to start the dev environment."

# ── Setup ─────────────────────────────────────────────────────────────────────
setup:
	@if [ ! -f .env ]; then cp .env.example .env; echo "Created .env from .env.example"; fi
	npm install

# ── Infrastructure ────────────────────────────────────────────────────────────
infra-up:
	docker compose up -d redis
	@echo "Waiting for Redis to be ready..."
	@until docker compose exec redis redis-cli ping 2>/dev/null | grep -q PONG; do sleep 1; done
	@echo "Redis is ready"

infra-down:
	docker compose down

infra-status:
	docker compose ps

# ── Build ─────────────────────────────────────────────────────────────────────
build:
	npm run build

build-backend:
	npm run build:workspace
	npm run build:team
	npm run build:chat
	npm run build:report
	npm run build:tracker
	npm run build:plugin-settings

build-web:
	npm run build:web

# ── Turborepo Remote Cache ───────────────────────────────────────────────────
# Vercel Remote Cache can be used without deploying this app to Vercel.
# The login/link state is stored under .turbo/ and is intentionally ignored.
turbo-login:
	npx turbo login

turbo-link:
	npx turbo link

turbo-cache: turbo-login turbo-link
	@echo ""
	@echo "Turborepo remote cache is linked for this machine."
	@echo "Run 'make turbo-cache-status' to inspect local link metadata."

turbo-cache-status:
	@if [ -f .turbo/config.json ]; then \
		echo "Turborepo local config:"; \
		sed -n '1,120p' .turbo/config.json; \
	else \
		echo "No .turbo/config.json found. Run 'make turbo-cache' first."; \
	fi

# ── Dev (watch compile only — TypeScript → dist/) ─────────────────────────────
# Runs `tsc --watch` for all packages in parallel.
# Does NOT start Node processes; run `make serve` in another terminal.
dev:
	npm run dev

# ── Serve (nodemon, no Dapr) ──────────────────────────────────────────────────
# Uses nodemon to watch dist/ and restart when tsc --watch recompiles.
# Requires `make build` to have been run first.
serve:
	npm run serve

serve-backend:
	npm run serve:backend

serve-web:
	npm run serve:web

# ── Start (with Dapr sidecar) ─────────────────────────────────────────────────
# Each command opens a new process. Run these in separate terminals or use
# a process manager (tmux, iTerm tabs). Redis must already be running.
start: start-plugin-settings start-workspace start-team start-chat start-report start-tracker

start-workspace:
	npm run start:workspace

start-team:
	npm run start:team

start-chat:
	npm run start:chat

start-report:
	npm run start:report

start-tracker:
	npm run start:tracker

start-plugin-settings:
	npm run start:plugin-settings

# ── Health checks ─────────────────────────────────────────────────────────────
health:
	@echo "workspace       (3002):" && curl -sf http://localhost:3002/workspace/health | python3 -m json.tool 2>/dev/null || echo "  unreachable"
	@echo "team            (3003):" && curl -sf http://localhost:3003/team/health | python3 -m json.tool 2>/dev/null || echo "  unreachable"
	@echo "chat            (3001):" && curl -sf http://localhost:3001/health | python3 -m json.tool 2>/dev/null || echo "  unreachable"
	@echo "report          (5001): gRPC — check via grpc_health_probe"
	@echo "tracker         (5002): gRPC — check via grpc_health_probe"
	@echo "plugin-settings (5010): gRPC — check via grpc_health_probe"
	@echo "web             (5173):" && curl -sf -o /dev/null -w "  HTTP %{http_code}\n" http://localhost:5173/ || echo "  unreachable"

# ── Clean ─────────────────────────────────────────────────────────────────────
disk:
	@echo "Disk:"
	@df -h .
	@echo ""
	@echo "Common local caches:"
	@du -sh .turbo ~/.npm ~/.cache ~/Library/Caches 2>/dev/null || true
	@echo ""
	@$(MAKE) --no-print-directory git-garbage

git-garbage:
	@git_root="$$(git rev-parse --show-toplevel 2>/dev/null || true)"; \
	if [ -z "$$git_root" ]; then \
		echo "Git root: not found"; \
	else \
		echo "Git root: $$git_root"; \
		git -C "$$git_root" count-objects -vH | grep -E "^(size|size-pack|garbage|size-garbage):"; \
	fi

clean:
	find . -name "dist" -not -path "*/node_modules/*" -exec rm -rf {} + 2>/dev/null; true
	@echo "All dist/ directories removed"

clean-turbo:
	find . -type d -path "*/.turbo/cache" -prune -exec rm -rf {} + 2>/dev/null; true
	find . -type d -name ".turbo" -empty -delete 2>/dev/null; true
	@echo "Local Turbo cache entries removed (.turbo/config.json preserved)"

clean-git-garbage:
	@git_root="$$(git rev-parse --show-toplevel 2>/dev/null || true)"; \
	if [ -z "$$git_root" ]; then \
		echo "Git root not found; skipping Git garbage cleanup."; \
	else \
		echo "Removing Git temporary object garbage under $$git_root/.git/objects"; \
		find "$$git_root/.git/objects" -type f \( -name "tmp_pack_*" -o -name "tmp_obj_*" \) -delete; \
		git -C "$$git_root" count-objects -vH | grep -E "^(size|size-pack|garbage|size-garbage):"; \
	fi

clean-cache: clean-turbo clean-git-garbage
	npm cache clean --force
	@if command -v uv >/dev/null 2>&1; then uv cache clean; fi
	@echo "Local Turbo cache entries, Git temporary garbage, and npm/uv caches removed"
