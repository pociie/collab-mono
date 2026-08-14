# Phase 1: Tool And Runtime Roots

## Entry Gate

- Dedicated child worktree is clean at the accepted `origin/integration` HEAD.
- Worktree settlement returns `allow_current_writer`.

## Owned Scope

- `apps/agent/collab-agent-mcp/**`
- `apps/components/supporting-domain/tool-runtime/**`
- `apps/components/core-domain/agent-runtime/**`
- `apps/components/generic-sub-domain/{chat-gateway,admin}/**`

## Completion Contract

- Tool definitions come from the package-owned generated registry.
- Mutable tool bindings and settings use `.collab/memory/tool-runtime/**`.
- Runtime scratch uses `.collab/runtime/**`.
- Admin control storage uses `.collab/memory/control/**`.
- No active runtime mount treats `.collab.artifact` as a capability source.

## Validation

- Package tests and typechecks for tool-runtime, collab-agent-mcp,
  agent-runtime, chat-gateway, and admin.

## Rollback And Successor

Revert this phase without deleting legacy files if any replacement reader
fails. On acceptance, continue to Phase 2.
