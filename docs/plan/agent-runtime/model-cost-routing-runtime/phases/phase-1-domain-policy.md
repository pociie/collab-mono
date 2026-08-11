# Phase 1 — Provider-neutral domain policy

Main plan: [model-cost-routing-runtime-implementation-plan.md](../model-cost-routing-runtime-implementation-plan.md). Direct successor: [Phase 2](phase-2-selection-adapters.md).

## Execution contract

- **Outcome:** pure quality, canonical-effort, workload, bounds, envelope, compatibility, cost, decision, usage, and bounded-escalation domain policy with legacy effort reads.
- **Owned paths:** `apps/components/core-domain/agent-runtime/domain/{execution-configuration,runtime-session}/**` and `apps/components/core-domain/agent-runtime/test/**`.
- **Read-only paths:** `docs/plan/agent-runtime/model-cost-routing-runtime/phases/phase-0-baseline.md`, `apps/components/core-domain/agent-runtime/{application,adapters,composition}/**`, `apps/components/generic-sub-domain/chat-gateway/**`, and `apps/components/core-domain/agent-runtime/{index.ts,inbound.ts,read-model.ts,runtime-orchestration.ts,package.json}`.
- **Non-scope:** SDK/catalog loading, environment, SQLite, Gateway, public behavior, effective selection.
- **Entry dependencies:** revision-bound `phase_acceptance/v1` for the Phase 0 inventory and focused baseline pass.
- **Pattern and roles:** local `generator_validator` inside a pipeline; domain generates deterministic values and focused tests validate invariants.
- **Context capsule:** main plan Phase 1, Phase 0 inventory, owned domain files and tests.

## Steps and controls

1. Add provider-neutral values and legacy `low/medium/high` projection.
2. Model workload, role bounds, envelopes, decisions, normalized usage, cost and outcome facts.
3. Implement hard candidate filtering, deterministic ranking/cost, failure fingerprints, and one-escalation guard.
4. Validate malformed inputs, price brackets, exact/partial cost, failed attempts, deterministic ordering, narrowing, zero authority, and escalation outcomes.
5. Stop on provider imports, environment/runtime effects, or export pressure; roll back the one commit if any leak occurs.

**Focused validation:** Agent Runtime typecheck and test. **HITL:** only a public/authority trigger. **Phase-atomic commit:** `feat(agent-runtime): define model cost routing policy`
