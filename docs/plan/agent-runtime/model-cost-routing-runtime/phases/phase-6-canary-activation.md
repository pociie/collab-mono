# Phase 6 — Canary activation and rollback

Main plan: [model-cost-routing-runtime-implementation-plan.md](../model-cost-routing-runtime-implementation-plan.md). Direct successor: plan completion.

## Execution contract

- **Outcome:** accepted low-risk classes receive bounded effective routing; unsupported/high-risk classes retain legacy routing with reversible rollout.
- **Owned paths:** `docs/plan/agent-runtime/model-cost-routing-runtime/phases/phase-6-canary-activation.md`, `apps/components/core-domain/agent-runtime/application/model-execution/**`, `apps/components/core-domain/agent-runtime/adapters/outbound/session-store/**`, `apps/components/core-domain/agent-runtime/read-model.ts`, `apps/components/core-domain/agent-runtime/composition/{runtime-execution-policy.ts,runtime-model-adapters.ts,runtime-session-adapters.ts}`, `apps/components/core-domain/agent-runtime/test/**`, `apps/components/generic-sub-domain/chat-gateway/application/{ports/outbound/{model-settings,runtime}/**,use-cases/chat-prompt/prompt-run/{context,readiness,runtime,submission}/**}`, and `apps/components/generic-sub-domain/chat-gateway/composition/{prompt-run-shadow.providers.ts,prompt-run-shadow.providers.test.ts,runtime-adapter.providers.ts,runtime-mode-shadow.providers.ts,runtime-mode-shadow.providers.test.ts}`.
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

## Approved Phase 6 runtime values

- Activation record: `decision:phase6:activation-approved`.
- Private versioned flag: `COLLAB_MODEL_COST_ROUTING_ROLLOUT_V1`; permitted cumulative values are `off`, `communication`, `investigation`, `single_task`, `loop`, `orchestration`, and `session_control`.
- Only low-risk `communication` is active. Unset, `off`, malformed, unsupported, later-cohort, and high-risk inputs preserve byte-compatible legacy selection and create a private rejection/fallback observation.
- Pre-dispatch caps are USD 0.02/call, USD 0.04/assignment, and USD 5.00/phase, with a 0.75 warning ratio. Unknown cost never dispatches; paid failed attempts count; missing or mismatched returned identity stops the cohort.
- Canary continuation needs at least 100 samples and 120 elapsed hours; a failure-rate regression greater than 2 percentage points stops it. `max` effort remains disabled and expansion stays manual. Rollback atomically stops new calls, preserves pinned in-flight decisions or fails them closed, restores the untouched selector, and retains append-only observations without a down migration.

## Five-day subscription pacing guard

This separate operational pacing guard assumes 12 active hours/day, a 27% used baseline resetting 2026-08-17 10:17 KST, and a 14.6 percentage-point reserve: 11.68 points/day, 0.973/hour, and 1.95 per two-hour checkpoint. End-of-day caps are 38.68%, 50.36%, 62.04%, 73.72%, and 85.40%; use average concurrency 2, peak 3 for no more than 30 minutes, 6-8 new Codex sessions/day, and target Sol/Terra/Luna mix 30/50/20. These are pacing guards, not a guaranteed allowance or a substitute for runtime USD caps; slash-status and the dashboard are authoritative.
