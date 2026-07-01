.PHONY: up check-dapr infra-status

up: setup check-dapr build-dapr-local
	npm --workspace @collab/app-infra run dev:local

check-dapr:
	@if ! command -v dapr >/dev/null 2>&1; then \
		echo "Dapr CLI is required for 'make up'."; \
		echo "Install it first, then run: dapr init"; \
		exit 1; \
	fi
	@if ! dapr --version 2>/dev/null | grep -q "Runtime version: [^n]"; then \
		echo "Dapr local runtime is not ready."; \
		echo "Run: dapr init"; \
		exit 1; \
	fi

infra-status:
	@if command -v dapr >/dev/null 2>&1; then dapr --version && dapr list || true; else echo "Dapr CLI is not installed."; fi
