# Phase 6 — Canary activation and rollback

Main plan: [model-cost-routing-runtime-implementation-plan.md](../model-cost-routing-runtime-implementation-plan.md). Direct successor: plan completion.

## Execution contract

- **Outcome:** accepted low-risk classes receive bounded effective routing; unsupported/high-risk classes retain legacy routing with reversible rollout.
- **Owned paths:** `apps/components/core-domain/agent-runtime/application/model-execution/**`, `apps/components/core-domain/agent-runtime/adapters/outbound/session-store/**`, `apps/components/core-domain/agent-runtime/read-model.ts`, `apps/components/core-domain/agent-runtime/composition/{runtime-execution-policy.ts,runtime-model-adapters.ts,runtime-session-adapters.ts}`, `apps/components/core-domain/agent-runtime/test/**`, `apps/components/generic-sub-domain/chat-gateway/application/{ports/outbound/{model-settings,runtime}/**,use-cases/chat-prompt/prompt-run/{context,readiness,runtime,submission}/**}`, and `apps/components/generic-sub-domain/chat-gateway/composition/{prompt-run-shadow.providers.ts,prompt-run-shadow.providers.test.ts,runtime-adapter.providers.ts,runtime-mode-shadow.providers.ts,runtime-mode-shadow.providers.test.ts}`.
- **Read-only paths:** `apps/components/core-domain/agent-runtime/{index.ts,inbound.ts,runtime-orchestration.ts,package.json}`, `apps/components/generic-sub-domain/chat-gateway/{package.json,adapters/inbound/{cli,rsc,websocket}/**,cli.ts,socket-evidence-cli.ts,paired-evidence-cli.ts}`, `apps/web/react/**`, `apps/components/core-domain/agent-runtime/adapters/outbound/{model-execution,framework/openai-agents}/**`, `docs/plan/agent-runtime/model-cost-routing-runtime/model-cost-routing-runtime-implementation-plan.md`, and `docs/plan/agent-runtime/model-cost-routing-runtime/phases/*.md`.
- **Non-scope:** provider migration, model picker/billing UI, authority widening, deleting observations.
- **Entry dependencies:** revision-bound `phase_acceptance/v1` for Phase 5 calibration, accepted canary cohort/budgets/thresholds, and proven persistence rollback.
- **Pattern and roles:** gated pipeline; rollout flag selects current-selector fallback and an independent validator confirms canary evidence.
- **Context capsule:** main plan Phase 6, Phase 5 delivery, roll-out decision, affected runtime/Gateway paths and rollback tests.

## Steps and controls

1. Add versioned flag and activate ordered low-risk cohorts only.
2. Enforce caps, persist requested/returned model and cost, and bound escalation.
3. Route hard caps/second failure to the human owner; prove rollback keeps observations.
4. Validate both packages, governance fitness, root typecheck and fitness.
5. Stop and roll back for authority widening, unattributed usage, unapproved budget overrun, canary regression, unreconciled model identity, or false completion.

**HITL:** required activation and budget/quality decisions. **Phase-atomic commit:** `feat(runtime): activate bounded model cost routing`
