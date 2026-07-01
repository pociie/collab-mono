.PHONY: health disk git-garbage clean clean-turbo clean-git-garbage clean-cache

health:
	@echo "workspace       (3002):" && curl -sf http://localhost:3002/workspace/health | python3 -m json.tool 2>/dev/null || echo "  unreachable"
	@echo "team            (3003):" && curl -sf http://localhost:3003/team/health | python3 -m json.tool 2>/dev/null || echo "  unreachable"
	@echo "chat            (3001):" && curl -sf http://localhost:3001/health | python3 -m json.tool 2>/dev/null || echo "  unreachable"
	@echo "report          (5001): gRPC - check via grpc_health_probe"
	@echo "tracker         (5002): gRPC - check via grpc_health_probe"
	@echo "plugin-settings (5010): gRPC - check via grpc_health_probe"
	@echo "web             (5173):" && curl -sf -o /dev/null -w "  HTTP %{http_code}\n" http://localhost:5173/ || echo "  unreachable"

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
