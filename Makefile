.PHONY: help setup install-tools up up-redis up-dapr \
        infra-up infra-down infra-status \
        install build build-backend build-web build-dapr-local \
        turbo-login turbo-link turbo-cache turbo-cache-status \
        dev serve serve-backend serve-web \
        start start-board start-admin start-chat start-reporting start-provenance start-plugin-catalog \
        ci-validate ci-validate-strict ci-validate-woodpecker-checks deploy-validate-target \
        ci-audit-turborepo ci-audit-turborepo-strict ci-turbo-remote-cache-verify \
        ci-audit-coverage ci-audit-coverage-strict ci-audit-local-smoke ci-audit-local-smoke-strict \
        ci-audit-dapr-chat-smoke ci-audit-dapr-chat-smoke-strict ci-main-local-smoke ci-dapr-chat-smoke \
        ci-woodpecker-bootstrap ci-woodpecker-validate-env ci-woodpecker-validate-public-reachable \
        ci-woodpecker-gateway-check ci-woodpecker-gateway-ensure \
        ci-woodpecker-config ci-woodpecker-up ci-woodpecker-down \
        ci-woodpecker-local-agent-up ci-woodpecker-local-agent-down \
        vercel-env-validate vercel-env-audit \
        health disk git-garbage clean clean-turbo clean-git-garbage clean-cache

CI_NODE_PATH := /opt/homebrew/opt/node@22/bin:$(PATH)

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
	@echo "    make build-dapr-local Build packages needed by local Dapr smoke"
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
	@echo "    make start-board"
	@echo "    make start-admin"
	@echo "    make start-chat"
	@echo "    make start-reporting"
	@echo "    make start-provenance"
	@echo ""
	@echo "  Diagnostics"
	@echo "    make ci-validate                  Validate Woodpecker workflow contract"
	@echo "    make ci-validate-strict           Validate Woodpecker contract and CLI lint"
	@echo "    make ci-validate-woodpecker-checks Validate required GitHub/Woodpecker check manifest"
	@echo "    make deploy-validate-target       Validate MacBook deployment target descriptor"
	@echo "    make ci-audit-turborepo           Audit Turborepo/Remote Cache CI wiring"
	@echo "    make ci-turbo-remote-cache-verify Run live Turborepo Remote Cache verifier"
	@echo "    make ci-audit-coverage            Audit coverage gate readiness"
	@echo "    make ci-audit-local-smoke         Audit MacBook local smoke readiness"
	@echo "    make ci-audit-local-smoke-strict"
	@echo "    make ci-audit-dapr-chat-smoke     Audit Dapr chat smoke readiness"
	@echo "    make ci-audit-dapr-chat-smoke-strict"
	@echo "    make ci-main-local-smoke          Run runtime-full local smoke"
	@echo "    make ci-dapr-chat-smoke           Run Dapr chat command-only smoke"
	@echo "    make ci-woodpecker-bootstrap"
	@echo "    make ci-woodpecker-validate-env   Validate local Woodpecker secret env file"
	@echo "    make ci-woodpecker-validate-public-reachable"
	@echo "    make ci-woodpecker-gateway-check  Check tunnel ↔ Edge Config ↔ gateway health"
	@echo "    make ci-woodpecker-gateway-ensure Refresh stale tunnel and Edge Config"
	@echo "    make ci-woodpecker-config         Validate Woodpecker compose config"
	@echo "    make ci-woodpecker-up             Start local Woodpecker server/agent"
	@echo "    make ci-woodpecker-down           Stop local Woodpecker server/agent"
	@echo "    make ci-woodpecker-local-agent-up Start managed host local backend agent"
	@echo "    make ci-woodpecker-local-agent-down"
	@echo "    make vercel-env-validate          Validate Vercel env manifest boundary"
	@echo "    make vercel-env-audit             Audit linked Vercel env presence"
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
	@bash config/build/scripts/dev-setup.sh

# Redis를 사용하는 로컬 통합 개발 환경
up-redis:
	@COLLAB_USE_REDIS=1 bash config/build/scripts/dev-setup.sh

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
	npm run build:board
	npm run build:admin
	npm run build:chat
	npm run build:reporting
	npm run build:provenance
	npm run build:plugin-catalog

build-web:
	npm run build:web

build-dapr-local:
	npm run build:admin
	npm run build:board
	npm --workspace @collab/app-infra run build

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
start: start-plugin-catalog start-board start-admin start-chat start-reporting start-provenance

start-board:
	npm run start:board

start-admin:
	npm run start:admin

start-chat:
	npm run start:chat

start-reporting:
	npm run start:reporting

start-provenance:
	npm run start:provenance

start-plugin-catalog:
	npm run start:plugin-catalog

# ── CI/CD local smoke ─────────────────────────────────────────────────────────
ci-validate:
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/woodpecker/validate-woodpecker-workflows.mjs
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/woodpecker/validate-woodpecker-required-checks.mjs

ci-validate-strict:
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/woodpecker/validate-woodpecker-workflows.mjs --require-cli-lint
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/woodpecker/validate-woodpecker-required-checks.mjs --strict

ci-validate-woodpecker-checks:
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/woodpecker/validate-woodpecker-required-checks.mjs

deploy-validate-target:
	PATH="$(CI_NODE_PATH)" node config/deploy/scripts/validate-target.mjs config/deploy/targets/macbook-local.json

ci-audit-turborepo:
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/remote-cache/audit-turborepo-ci.mjs

ci-audit-turborepo-strict:
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/remote-cache/audit-turborepo-ci.mjs --strict

ci-turbo-remote-cache-verify:
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/remote-cache/verify-turborepo-remote-cache.mjs

ci-audit-coverage:
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/reports/audit-test-coverage-readiness.mjs

ci-audit-coverage-strict:
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/reports/audit-test-coverage-readiness.mjs --require-coverage-gate --strict

ci-audit-local-smoke:
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/local-smoke/audit-main-local-smoke-readiness.mjs --target macbook-local

ci-audit-local-smoke-strict:
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/local-smoke/audit-main-local-smoke-readiness.mjs --target macbook-local --strict

ci-audit-dapr-chat-smoke:
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/local-smoke/audit-main-local-smoke-readiness.mjs --target macbook-local --profile dapr-chat

ci-audit-dapr-chat-smoke-strict:
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/local-smoke/audit-main-local-smoke-readiness.mjs --target macbook-local --profile dapr-chat --strict

ci-main-local-smoke:
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/local-smoke/run-main-local-smoke.mjs --target macbook-local --profile runtime-full

ci-dapr-chat-smoke:
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/local-smoke/run-main-local-smoke.mjs --target macbook-local --profile dapr-chat

ci-woodpecker-bootstrap:
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/woodpecker/validate-woodpecker-env.mjs
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/security-evidence/validate-github-scorecard-token.mjs
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/woodpecker-secrets/trigger-vercel-woodpecker-secret-sync.mjs
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/woodpecker/verify-woodpecker-repository.mjs --strict

ci-woodpecker-validate-env:
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/woodpecker/validate-woodpecker-env.mjs

ci-woodpecker-validate-public-reachable:
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/woodpecker/validate-woodpecker-env.mjs --require-public-host --check-reachable --require-current-tunnel

ci-woodpecker-gateway-check:
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/vercel/ensure-woodpecker-gateway-origin.mjs --check-only

ci-woodpecker-gateway-ensure:
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/vercel/ensure-woodpecker-gateway-origin.mjs

ci-woodpecker-config:
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/woodpecker/manage-woodpecker-docker.mjs --action config

ci-woodpecker-up:
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/woodpecker/manage-woodpecker-docker.mjs --action up

ci-woodpecker-down:
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/woodpecker/manage-woodpecker-docker.mjs --action down

ci-woodpecker-local-agent-up:
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/woodpecker/run-woodpecker-local-agent.mjs --daemon

ci-woodpecker-local-agent-down:
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/woodpecker/stop-woodpecker-local-agent.mjs

vercel-env-validate:
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/vercel/validate-vercel-env-manifest.mjs

vercel-env-audit:
	PATH="$(CI_NODE_PATH)" node config/cicd/scripts/vercel/audit-vercel-env.mjs

# ── Health checks ─────────────────────────────────────────────────────────────
health:
	@echo "workspace       (3002):" && curl -sf http://localhost:3002/workspace/health | python3 -m json.tool 2>/dev/null || echo "  unreachable"
	@echo "team            (3003):" && curl -sf http://localhost:3003/team/health | python3 -m json.tool 2>/dev/null || echo "  unreachable"
	@echo "chat            (3001):" && curl -sf http://localhost:3001/health | python3 -m json.tool 2>/dev/null || echo "  unreachable"
	@echo "report          (5001): gRPC — check via grpc_health_probe"
	@echo "provenance      (5002): gRPC — check via grpc_health_probe"
	@echo "plugin-catalog  (5010): gRPC — check via grpc_health_probe"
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
