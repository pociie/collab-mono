# e2e/AGENTS.md

This package owns Collab user-level and cross-module end-to-end contract tests.

## Directory Layout

- `specs/`: long-form core capability chains that deserve release-gating signal.
- `tests/`: broader cross-module hotspots and contract checks. Prefer this layer for route, runtime, and harness contracts.
- `ui/`: flat Playwright UI automation files only. Do not put Vitest or React harness tests here.
- `resources/`: declarative scenario lists and fixture inputs for E2E suites.
- `lib/`: shared E2E helpers. Keep helpers small and avoid hiding business assertions.
- `scripts/`: E2E-only helper scripts. Do not wrap root development servers here.

## Current Policy

- Route contract tests use Vitest and Node APIs.
- Live model or WebSocket prompt flows must be isolated from default contract tests.
- Scenario resources should make coverage visible and should not overfit to workspace edit only.
- Live LightRAG/chat-runtime tests are opt-in through `COLLAB_E2E_LIVE`, `COLLAB_E2E_LIVE_RAG`, or `COLLAB_E2E_LIVE_CHAT`.
- Plan-backed scenarios should reference concrete files under `resources/plan/` through `planRefs`.
