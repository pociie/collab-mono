# Phase 3 — Versioned session persistence

Main plan: [model-cost-routing-runtime-implementation-plan.md](../model-cost-routing-runtime-implementation-plan.md). Direct successor: [Phase 4](phase-4-mode-gateway-shadow.md).

## Execution contract

- **Outcome:** recoverable, append-only model decision/usage/outcome/summary facts with migration and redaction parity.
- **Owned paths:** `apps/components/core-domain/agent-runtime/adapters/outbound/session-store/**`, `apps/components/core-domain/agent-runtime/application/ports/outbound/**`, `apps/components/core-domain/agent-runtime/read-model.ts`, `apps/components/core-domain/agent-runtime/composition/runtime-session-adapters.ts`, and `apps/components/core-domain/agent-runtime/test/**`.
- **Read-only paths:** `docs/plan/agent-runtime/model-cost-routing-runtime/phases/phase-2-selection-adapters.md`, `apps/components/core-domain/agent-runtime/application/model-execution/**`, `apps/components/core-domain/agent-runtime/adapters/outbound/{model-execution,framework/openai-agents}/**`, `apps/components/core-domain/agent-runtime/composition/{model-interaction.ts,runtime-model-adapters.ts}`, `apps/components/generic-sub-domain/chat-gateway/**`, `apps/components/core-domain/agent-runtime/{index.ts,inbound.ts,runtime-orchestration.ts,package.json}`, and `apps/components/core-domain/agent-runtime/application/runtime-filesystem-sandbox.ts`.
- **Non-scope:** effective routing and manual projection editing.
- **Entry dependencies:** revision-bound `phase_acceptance/v1` for Phase 2 shadow observations and an accepted schema migration/rebuild design.
- **Pattern and roles:** guarded `generator_validator`; migration generates canonical facts/projections and independent focused validation proves recovery.
- **Context capsule:** main plan Phase 3, Phase 2 delivery, schema/store tests, redaction rules.

## Steps and controls

1. Version event/document kinds and indexes; store safe numeric facts and refs.
2. Rebuild assignment/phase/session summaries from canonical history.
3. Test migration, rollback/fallback, legacy reads, concurrent append, transaction failure, and redaction.
4. Stop on durable partial failure or history deletion; rollback using the migration fallback and phase commit.

**Focused validation:** Agent Runtime typecheck/test. **HITL/stop:** guarded schema approval and any unproven rollback. **Phase-atomic commit:** `feat(agent-runtime): persist model cost observations`
