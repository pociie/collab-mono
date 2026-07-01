.PHONY: build build-dapr-local build-backend build-web \
        turbo-login turbo-link turbo-cache turbo-cache-status

build:
	npm run build

build-dapr-local:
	npm run build:workspace
	npm run build:team

build-backend:
	npm run build:workspace
	npm run build:team
	npm run build:chat
	npm run build:report
	npm run build:tracker
	npm run build:plugin-settings

build-web:
	npm run build:web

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
