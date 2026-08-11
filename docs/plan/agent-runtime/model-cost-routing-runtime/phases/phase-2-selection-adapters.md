# Phase 2 — Application selection and provider adapters

Main plan: [model-cost-routing-runtime-implementation-plan.md](../model-cost-routing-runtime-implementation-plan.md). Direct successor: [Phase 3](phase-3-session-persistence.md).

## Execution contract

- **Outcome:** report-only selection use case, OpenAI GPT-5.6 snapshot adapter, and honest usage normalizer before current executable resolution.
- **Owned paths:** `apps/components/core-domain/agent-runtime/application/model-execution/**`, `apps/components/core-domain/agent-runtime/application/ports/outbound/**`, `apps/components/core-domain/agent-runtime/adapters/outbound/{model-execution,framework/openai-agents}/**`, `apps/components/core-domain/agent-runtime/composition/{model-interaction.ts,runtime-model-adapters.ts}`, and `apps/components/core-domain/agent-runtime/test/**`.
- **Read-only paths:** `docs/plan/agent-runtime/model-cost-routing-runtime/phases/phase-1-domain-policy.md`, `apps/components/core-domain/agent-runtime/domain/{execution-configuration,runtime-session}/**`, `apps/components/core-domain/agent-runtime/adapters/outbound/session-store/**`, `apps/components/generic-sub-domain/chat-gateway/**`, and `apps/components/core-domain/agent-runtime/{index.ts,inbound.ts,read-model.ts,runtime-orchestration.ts,package.json}`.
- **Non-scope:** effective routing, schema migration, public export, provider migration beyond source-catalog OpenAI behavior.
- **Entry dependencies:** revision-bound `phase_acceptance/v1` for the Phase 1 domain contracts and a source-controlled provider catalog.
- **Pattern and roles:** ordered pipeline: application assembles facts, adapters normalize/catalog-load, composition binds, existing selector remains authority.
- **Context capsule:** main plan Phase 2, Phase 1 delivery, owned ports/adapters/tests, provider catalog.

## Steps and controls

1. Define catalog, pricing, normalizer, clock, and observation ports.
2. Produce shadow policy decisions without changing executable selection.
3. Map catalog constraints and normalize returned model, usage, latency, and unknowns.
4. Preserve Chat Completions/Responses compatibility and all failure shapes.
5. Validate contract checkers plus Agent Runtime typecheck/test; stop if SDK fields are unavailable (record unknown/partial), and roll back the phase commit for any authority change.

**HITL:** none unless an incompatible required surface lacks a bounded fallback. **Phase-atomic commit:** `feat(agent-runtime): observe model cost routing decisions`
