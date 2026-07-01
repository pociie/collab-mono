.PHONY: help setup install-tools up up-local up-dapr dev serve serve-backend serve-web \
        start start-workspace start-team start-chat start-report start-tracker start-plugin-settings

help:
	@echo ""
	@echo "  Collab local dev commands"
	@echo ""
	@echo "  Recommended development entrypoints"
	@echo "    make up             Run the Dapr sidecar local development profile"
	@echo "    make up-local       Run the non-Dapr mprocs development profile"
	@echo "    make up-dapr        Alias for make up"
	@echo "    make install-tools  Install local developer tools"
	@echo ""
	@echo "  Setup"
	@echo "    make setup          Copy .env.develop to .env, install deps"
	@echo "    make check-dapr     Check Dapr CLI/local runtime"
	@echo ""
	@echo "  Build"
	@echo "    make build          Build all packages"
	@echo "    make build-dapr-local Build services used by the Dapr local profile"
	@echo "    make build-backend  Build backend services only"
	@echo "    make build-web      Build web app only"
	@echo "    make turbo-cache    Login/link Vercel Remote Cache for Turborepo"
	@echo "    make turbo-cache-status"
	@echo ""
	@echo "  Dev mode"
	@echo "    make dev            turbo run dev"
	@echo ""
	@echo "  Serve mode"
	@echo "    make serve          Run all services without Dapr"
	@echo "    make serve-backend  Run backend services only"
	@echo "    make serve-web      Run Vite dev server only"
	@echo ""
	@echo "  Start mode"
	@echo "    make start          Run the Dapr sidecar local development profile"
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

setup:
	@if [ ! -f .env ]; then cp .env.develop .env; echo "Created .env from .env.develop"; fi
	npm install

up-local:
	@bash config/build/scripts/dev-setup.sh

up-dapr: up

install-tools:
	brew install mprocs
	@echo "mprocs installed. Run 'make up-local' for the non-Dapr process group."

dev:
	npm run dev

serve:
	npm run serve

serve-backend:
	npm run serve:backend

serve-web:
	npm run serve:web

start:
	npm --workspace @collab/app-infra run dev:local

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
