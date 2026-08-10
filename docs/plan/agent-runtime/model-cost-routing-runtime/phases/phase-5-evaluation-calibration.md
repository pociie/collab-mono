# Phase 5 — Evaluation, agent bounds, and cost calibration

Main plan: [model-cost-routing-runtime-implementation-plan.md](../model-cost-routing-runtime-implementation-plan.md). Direct successor: [Phase 6](phase-6-canary-activation.md).

## Execution contract

- **Outcome:** reproducible workload evidence, frozen independent role bounds, and observable cost-per-success without activation.
- **Owned paths:** `apps/components/core-domain/agent-runtime/application/model-execution/**`, `apps/components/core-domain/agent-runtime/read-model.ts`, `apps/components/core-domain/agent-runtime/test/**`, and `apps/components/core-domain/agent-runtime/test/fixtures/**`.
- **Read-only paths:** `docs/plan/agent-runtime/model-cost-routing-runtime/phases/phase-4-mode-gateway-shadow.md`, `apps/components/core-domain/agent-runtime/{domain/execution-mode/**,composition/runtime-mode.ts,composition/runtime-execution-policy.ts}`, `apps/components/core-domain/agent-runtime/adapters/outbound/{model-execution,framework/openai-agents}/**`, `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/{prompt-route,run,routing,submission}/**`, and `apps/web/react/**`.
- **Non-scope:** automatic activation, weakened validation, shared mutable fixtures.
- **Entry dependencies:** revision-bound `phase_acceptance/v1` for Phase 4 parity and persisted observations.
- **Pattern and roles:** coordinator-owned `fan_out_fan_in` only for independent immutable workload fixtures.
- **Context capsule:** main plan Phase 5, prior delivery, fixtures, quality gates, normalized usage/cost facts.

## Steps and controls

1. Build six-mode representative corpus and matrix.
2. Measure contract/validation/latency/retry/tool/usage/cost evidence.
3. Calibrate only reproducible classes; freeze coordinator/worker/reviewer bounds.
4. Prove one escalation and direct HITL outcomes; record false lower/higher selections.
5. Stop if reproducibility or validation strength fails; rollback fixtures/calibration commit.

**Focused validation:** Agent Runtime typecheck/test plus deterministic fixture replay. **HITL:** `max` comparison and unresolved budget/quality trade-off. **Phase-atomic commit:** `test(agent-runtime): calibrate model cost routing`
