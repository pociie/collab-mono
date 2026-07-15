# Preset Tool Service Dependency Config Implementation Report

## Summary

Implemented the first preset/tool-runtime slice for managing tool service
dependencies, including `chat-gateway-rsc` as an RSC service dependency for the
agent runtime observer flow.

## Changes

- Added additive `tool-runtime` contract fields for tool dependencies, service
  dependencies, service capabilities, and per-service settings.
- Added service readiness projection and preset-facing service dependency read
  models.
- Preserved old tool settings snapshots while allowing new `services` config to
  round-trip through encode/decode.
- Declared `chat-gateway-rsc` in static and generated tool registry metadata.
- Added preset tool card service summaries and an editable service config
  section backed by `ToolRuntimePort.saveToolSettings`.
- Let the observer resolve relative chat RSC descriptors through
  `VITE_CHAT_GATEWAY_RSC_URL` or the local chat RSC default.
- Wired `chat-rsc` into root dev scripts, Turbo env, `.env.example`, and
  `mprocs.yaml`.

## Validation

Passed:

- `npm --prefix apps/components/tool-runtime run test -- --run`
- `npm --prefix apps/components/tool-runtime run build`
- `npm --prefix apps/components/chat-gateway run build:rsc`
- `npm --prefix tools/agent-runtime-observer run typecheck`
- `npm --prefix tools/agent-runtime-observer run build`
- `npm --prefix apps/web/react run typecheck`
- `npm --prefix apps/web/react run build`
- `python3 resources/artifacts/loop-architecture/scripts/check_loop_architecture.py`
- `python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/artifacts/loop-architecture`
- `git diff --check`
- `npx turbo run dev:rsc --filter=@collab/app-chat-gateway --dry=json`

Notes:

- `apps/web/react` production build emitted the existing Vite chunk-size warning
  for large client chunks, but completed successfully.
- `gh` is not installed in this environment; PR creation must use the connected
  GitHub tooling or another available publish path.

## Acceptance Check

- `tool-runtime` now owns the dependency contract and readiness projection.
- Preset UI renders service dependency status from the runtime read model.
- Preset UI can persist RSC service settings through tool settings snapshots.
- `agent-runtime-observer` consumes chat RSC endpoints without importing web
  preset stores.
- Local dev tooling names and starts the `chat-rsc` process.
- Existing install/open/disable/remove behavior remains additive and compatible.
