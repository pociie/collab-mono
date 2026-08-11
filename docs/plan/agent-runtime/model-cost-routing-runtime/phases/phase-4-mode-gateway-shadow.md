# Phase 4 — Mode decoupling and Gateway shadow parity

Main plan: [model-cost-routing-runtime-implementation-plan.md](../model-cost-routing-runtime-implementation-plan.md). Direct successor: [Phase 5](phase-5-evaluation-calibration.md).

## Execution contract

- **Outcome:** modes retain only legacy compatibility observations; Gateway consumes provider-neutral evidence privately while legacy routing remains authoritative.
- **Owned paths:** `apps/components/core-domain/agent-runtime/domain/execution-mode/**`, `apps/components/core-domain/agent-runtime/application/{evaluate-runtime-mode-transition.ts,model-execution/**}`, `apps/components/core-domain/agent-runtime/composition/{runtime-mode.ts,runtime-execution-policy.ts}`, `apps/components/core-domain/agent-runtime/test/{ai-execution-catalog-parity.test.ts,runtime-mode-composition.test.ts,runtime-mode-contract.test.ts}`, `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/shadow-mode/**`, `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/{context,readiness}/**`, and `apps/components/generic-sub-domain/chat-gateway/composition/{prompt-run-shadow.providers.ts,prompt-run-shadow.providers.test.ts,runtime-mode-shadow.providers.ts,runtime-mode-shadow.providers.test.ts}`.
- **Read-only paths:** `docs/plan/agent-runtime/model-cost-routing-runtime/phases/phase-3-session-persistence.md`, `apps/components/core-domain/agent-runtime/adapters/outbound/session-store/**`, `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/{cli,rsc,websocket}/**`, `apps/components/generic-sub-domain/chat-gateway/{cli.ts,socket-evidence-cli.ts,paired-evidence-cli.ts}`, `apps/components/core-domain/agent-runtime/{index.ts,inbound.ts,read-model.ts,runtime-orchestration.ts,package.json}`, `apps/components/generic-sub-domain/chat-gateway/package.json`, and `apps/web/react/**`.
- **Non-scope:** effective Gateway routing, public payloads, provider parsing/pricing in Gateway.
- **Entry dependencies:** revision-bound `phase_acceptance/v1` for Phase 3 persisted shadow facts and a parity matrix design.
- **Pattern and roles:** cross-module pipeline—Agent Runtime publishes private evidence, Gateway consumes it as a report-only observer.
- **Context capsule:** main plan Phase 4, Phase 3 delivery, mode policy, Gateway shadow tests/public-envelope tests.

## Steps and controls

1. Remove effective tier/effort ownership while retaining compatibility reads.
2. Feed shadow decisions through model-backed assignments.
3. Replace model-name tier inference with quality-class evidence in comparison only.
4. Prove all modes/classes/efforts/unavailability/narrowing/budget parity.
5. Stop for public/socket/UI changes or unattributable mismatches; use rollout disable plus commit revert as rollback.

**Focused validation:** both package typecheck/test, root typecheck and fitness. **HITL:** guarded public-surface finding. **Phase-atomic commit:** `refactor(runtime): decouple modes from model cost policy`
