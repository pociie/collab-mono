# A2A Worker Budget Stronger Target Slice

## Purpose

Select the next P4 `a2a_runtime_behavior` stronger target as exactly one bounded worker-budget behavior.

Goal:

```text
Prove and preserve deterministic worker-budget stop behavior before any stronger A2A runtime behavior can reopen.
```

This packet does not open model calls, tool calls, MCP calls, hook loading, public payloads, socket projection, route ownership, raw reviewer detail exposure, grant approval/denial, distributed A2A execution, or a new lifecycle root.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `a2a_worker_budget_stronger_target` |
| `ownerModule` | `agent-runtime` |
| `acceptedBaseline` | [A2A Plan-Loop Composition Lifecycle Hardening Proposal](./a2a-plan-loop-composition-lifecycle-hardening-proposal.md), [A2A Runtime Behavior Hardening Follow-Up](./a2a-runtime-behavior-hardening-follow-up.md), [Harness Loop Phase Module Current State](./harness-loop-phase-module-current-state.md) |
| `capabilityGap` | The current P4 safe defer lists worker budget as one possible stronger target, but no active packet selects worker budget as the single next target. Without that selection, the loop keeps revalidating the closed P4 defer instead of checking the budget stop contract for the repeated local-execution failure in plan-loop composition. |
| `contractChange` | Select one P4 hardening target: worker-budget stop and rollback evidence for the existing bounded local reviewer worker path. |
| `nonOwnerRules` | `conversation` must not select route meaning or concrete runtime agents; `chat-gateway` must not widen CLI/socket/public payloads; support tooling must not treat this packet as A2A execution permission. |
| `compatibilityPath` | Keep `local_phase_execution` as rollback and fallback. Existing bounded driver/synthesis behavior remains valid when worker counts stay within budget. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `lifecycle_hardening` |
| `patchEvidenceDependency` | Use composed plan-loop evidence only to justify the worker-budget hardening target: repeated local-execution failure or insufficiency, repeat-stop evidence, unchanged decision-state count 3, lifecycle owner/root, budget controls, aggregation rule, stop condition, rollback path, and tool boundary. Do not reopen broad A2A lifecycle discovery. |
| `validationCommands` | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-worker-budget-stronger-target/promotion-intake.json --plan-dir docs/plan/harness --format json`; `npm --prefix core-domain/agent-runtime test -- a2a-reviewer-worker-execution-driver-policy.test.ts a2a-reviewer-worker-synthesis-policy.test.ts a2a-reviewer-worker-scheduler-policy.test.ts`; `npm --prefix core-domain/agent-runtime run typecheck`; `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/a2a-worker-budget-stronger-target-slice.md` |
| `regressionHandoff` | If validation shows the budget stop is already deterministic, record `validated_existing_budget_stop` and keep P4 safe defer. If validation finds a budget propagation gap, open one focused `agent-runtime` implementation slice for the named policy artifact only. |

## Classification

| Classification | Decision |
|---|---|
| `runtime_lifecycle_hardening` | selected for worker-budget stop validation only. |
| `module_feature_slice` | rejected until validation proves a concrete budget propagation gap. |
| `projection_only` | rejected; this packet does not add a new projection. |
| `needs_patch_evidence` | rejected for initial validation; existing repeated local-execution failure and focused budget tests are enough to check the selected target. |
| `public_contract_change` | rejected; public payload and socket projection remain closed. |
| `support_only` | rejected as the final result; this is a P4 hardening packet, not another broad support audit. |

## Selected Target

| Field | Value |
|---|---|
| `selectedCandidate` | `a2a_runtime_behavior` |
| `selectedStrongerTarget` | `worker budget` |
| `selectedArchitecturePattern` | `supervisor` |
| `workerCap` | Existing local reviewer worker path uses bounded role slots. |
| `budgetRule` | Worker records must not be created when scheduled slots exceed the selected worker budget. |
| `rollbackRule` | Budget overflow must preserve `rollbackMode = local_phase_execution`. |
| `stopReasonRule` | Budget overflow must emit deterministic stop reasons such as `worker_budget_exceeded:<limit>` or `worker_budget_mismatch:<limit>`. |
| `aggregationRule` | Supervisor fan-in remains report-only and owned by one synthesis owner. |
| `toolBoundary` | Model/tool/MCP/hook invocation remains disabled. |
| `repeatStopEvidence` | The plan-loop composition scenario uses unchanged decision-state count 3 as the repeat-stop signal. |

## Plan-Document Cross Check

The broader `resources/plan/` documents contain useful parallel-agent concepts, but they do not directly authorize harness runtime behavior:

| Source | Relevant Concept | Harness Use |
|---|---|---|
| [Agent Workflow Routing Plan](../conversation/agent-workflow-routing-plan.md) | `parallel`, `fan_out_fan_in`, consensus, orchestrator-worker topology. | Reference only. Harness must still select one P4 target and one owner artifact. |
| [Subagent Coordination Control Plane](../conversation/subagent-coordination-control-plane.md) | User/sub-agent coordination and approval state. | Confirms `conversation` owns coordination meaning; it must not own P4 runtime worker budget. |
| [Context-Aware Handoff Continuation Plan](../handoff/context-aware-handoff-continuation-plan.md) | Context package, spawn limit, budget gate, synthesis-only parallel output. | Supports budget as a hardening concern, but not as public payload or A2A execution permission. |
| [Agent Runtime Domain Collaboration Refactor Operating Plan](../agent-runtime/agent-runtime-domain-collaboration-refactor-operating-plan.md) | Runtime collaboration, spawn budget, rollback, workflow declaration material. | Confirms `agent-runtime` is the right owner for worker-budget policy. |
| [Develop Chat Prompting](../develop-chat-prompting.md) | Prompt-run sub-agent claims and runtime profile context. | Reference only; prompt claims cannot bypass P4 lifecycle hardening. |

Cross-check result: the plan set supports parallel reviewer evidence and budget-gated collaboration, but the harness active lane must stay narrower than those general plans. The selected implementation target is worker-budget stop behavior only.

## Current Source Evidence

| Artifact | Evidence |
|---|---|
| `core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-worker-scheduler-policy.ts` | Blocks schedule creation with `blocked_worker_cap_exceeded` and `worker_cap_exceeded:<limit>` when role slots exceed `workerCap`. |
| `core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-worker-execution-driver.ts` | Blocks local worker record creation with `blocked_worker_budget_exceeded` and `worker_budget_exceeded:<limit>` when scheduled slots exceed `workerBudget`; preserves `rollbackMode = local_phase_execution`. |
| `core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-worker-synthesis-policy.ts` | Blocks report-only synthesis with `blocked_worker_budget_mismatch` and `worker_budget_mismatch:<limit>` when completed worker records exceed synthesis `workerBudget`. |
| `core-domain/agent-runtime/test/a2a-reviewer-worker-execution-driver-policy.test.ts` | Already covers worker-budget blocking for driver execution. |
| `core-domain/agent-runtime/test/a2a-reviewer-worker-synthesis-policy.test.ts` | Already covers synthesis budget mismatch and driver-not-ready propagation. |

## Filled Intake

| Field | Value |
|---|---|
| `intakeDraft` | `tmp/harness/a2a-worker-budget-stronger-target/promotion-intake.json` |
| `promotionDecision` | `open_lifecycle_hardening_proposal` |
| `ownerModule` | `agent-runtime` |
| `changedArtifact` | `core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-worker-execution-driver.ts`; validation also covers scheduler and synthesis budget propagation. |
| `acceptanceScenario` | Given repeated local-execution failure in `docs/plan/harness` plan-loop composition, unchanged decision-state count 3, and a bounded reviewer worker proposal, when scheduled reviewer slots exceed worker budget, the driver creates no worker records, records deterministic budget stop reasons, preserves `rollbackMode = local_phase_execution`, and does not call models, tools, MCP, hooks, expose public payloads, expose raw reviewer detail, take route ownership, or widen grants. |
| `runtimeImpact` | `lifecycle_hardening` |
| `publicSurfaceImpact` | `none` |

## Execution Rule

Run this packet as a focused P4 budget validation before writing new product code.

| Result | Meaning | Next Move |
|---|---|---|
| Existing tests and intake validation pass. | Worker-budget stop behavior is already implemented for the bounded local driver/synthesis path. | Record `validated_existing_budget_stop` and keep P4 safe defer for all other stronger targets. |
| Driver budget stop is missing or non-deterministic. | The selected worker-budget target found a real `agent-runtime` gap. | Open one implementation slice against `a2a-reviewer-worker-execution-driver.ts`. |
| Scheduler cap, driver budget, and synthesis budget disagree. | Budget propagation is inconsistent across the local worker path. | Open one implementation slice naming the exact policy artifact that must normalize the mismatch. |
| Any scenario requires model/tool/MCP/hook/public/route/raw/grant behavior. | The request is no longer the worker-budget target. | Stop and open a separate P4 target packet for exactly that behavior. |

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not change route meaning, user/sub-agent coordination settlement, or route workflow ownership for this target. |
| `chat-gateway` | Must not change public socket payload, CLI evidence shape, or prompt-run request mediation for this target. |
| `agent-runtime` | Must not enable model/tool/MCP/hook invocation, public exposure, raw reviewer detail, grant widening, or distributed A2A execution from this budget target. |
| `harness-phase-contract / harness-engineering` | Must not treat a passing intake or test as permission to reopen all P4 stronger targets. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Filled P4 intake validates for the selected worker-budget hardening target. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-worker-budget-stronger-target/promotion-intake.json --plan-dir docs/plan/harness --format json` | passed, 2026-07-12 |
| Driver and synthesis budget stops remain deterministic. | `npm --prefix core-domain/agent-runtime test -- a2a-reviewer-worker-execution-driver-policy.test.ts a2a-reviewer-worker-synthesis-policy.test.ts a2a-reviewer-worker-scheduler-policy.test.ts` | passed, 2026-07-12 |
| TypeScript contracts remain valid. | `npm --prefix core-domain/agent-runtime run typecheck` | passed, 2026-07-12 |
| Harness docs remain linked. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/a2a-worker-budget-stronger-target-slice.md` | passed, 2026-07-12 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `agent-runtime` owns worker-budget policy. | satisfied |
| Contract impact is explicit. | Worker-budget stop only; no public/runtime external invocation is selected. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules keep `conversation`, `chat-gateway`, and support tooling out of runtime behavior. | satisfied |
| Compatibility path exists. | `local_phase_execution` rollback/fallback remains the only accepted fallback. | satisfied |
| Validation matches scope. | Focused driver/scheduler/synthesis tests and intake validation passed. | satisfied |
| Patch regression need is decided. | Existing local policy tests are enough unless they expose a gap. | satisfied |
| Current state is synchronized. | README, feature plan, and current-state link this packet. | satisfied |
| Guardrails are preserved. | All other stronger P4 targets remain closed. | satisfied |

## Next Action

The validation matrix passed on 2026-07-12. Record this target as `validated_existing_budget_stop` and keep P4 safe defer for all other stronger targets. No `agent-runtime` code change is required unless a later scenario proves a new budget propagation gap beyond the current scheduler, driver, and synthesis policy tests.
