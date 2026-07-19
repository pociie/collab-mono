# A2A Rollback Stronger Target Slice

## Purpose

Select the next P4 `a2a_runtime_behavior` stronger target as exactly one rollback behavior target.

Goal:

```text
Prove and preserve deterministic rollback to local_phase_execution for A2A reviewer hardening stop states.
```

This packet does not open model calls, tool calls, MCP calls, hook loading, public payloads, socket projection, route ownership, raw reviewer detail exposure, grant approval/denial, distributed A2A execution, or a new lifecycle root.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `a2a_rollback_stronger_target` |
| `ownerModule` | `agent-runtime` |
| `acceptedBaseline` | [A2A Worker Budget Stronger Target Slice](./a2a-worker-budget-stronger-target-slice.md), [A2A Plan-Loop Composition Lifecycle Hardening Proposal](./a2a-plan-loop-composition-lifecycle-hardening-proposal.md), [A2A Runtime Behavior Hardening Follow-Up](./a2a-runtime-behavior-hardening-follow-up.md), [Harness Loop Phase Module Current State](./harness-loop-phase-module-current-state.md) |
| `capabilityGap` | The completed worker-budget target proved deterministic budget stops, but the next P4 stronger target must decide whether rollback behavior itself needs a code slice. Without this selected target, the loop can reopen broad A2A hardening instead of checking rollback ownership, stop-state propagation, and local fallback. |
| `contractChange` | Select one P4 hardening target: rollback behavior for lifecycle, runtime-boundary, bounded worker driver, and report-only synthesis stop states. |
| `nonOwnerRules` | `conversation` must not own runtime rollback; `chat-gateway` must not expose rollback through public payloads; support tooling must not treat rollback validation as A2A execution permission. |
| `compatibilityPath` | Keep `local_phase_execution` as the only accepted rollback/fallback. Existing report-only lifecycle and bounded local worker behavior remain compatible. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `lifecycle_hardening` |
| `patchEvidenceDependency` | Use composed plan-loop evidence only to justify rollback validation: repeated local-execution failure or insufficiency, repeat-stop evidence, unchanged decision-state count 3, lifecycle owner/root, budget controls, aggregation rule, stop condition, rollback path, and tool boundary. |
| `validationCommands` | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-rollback-stronger-target/promotion-intake.json --plan-dir docs/plan/harness --format json`; `npm --prefix core-domain/agent-runtime test -- a2a-reviewer-lifecycle-policy.test.ts a2a-reviewer-runtime-execution-boundary-policy.test.ts a2a-reviewer-worker-execution-driver-policy.test.ts a2a-reviewer-worker-synthesis-policy.test.ts`; `npm --prefix core-domain/agent-runtime run typecheck`; `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/a2a-rollback-stronger-target-slice.md` |
| `regressionHandoff` | If validation shows rollback is already deterministic, record `validated_existing_rollback_stop` and keep P4 safe defer. If validation finds a rollback ownership or stop propagation gap, open one focused `agent-runtime` implementation slice for the named policy artifact only. |

## Classification

| Classification | Decision |
|---|---|
| `runtime_lifecycle_hardening` | selected for rollback behavior validation only. |
| `module_feature_slice` | rejected until validation proves a concrete rollback propagation gap. |
| `projection_only` | rejected; this packet does not add a new projection. |
| `needs_patch_evidence` | rejected for initial validation; existing repeated local-execution failure and focused rollback tests are enough to check the selected target. |
| `public_contract_change` | rejected; public payload and socket projection remain closed. |
| `support_only` | rejected as the final result; this is a P4 hardening packet, not another broad support audit. |

## Selected Target

| Field | Value |
|---|---|
| `selectedCandidate` | `a2a_runtime_behavior` |
| `selectedStrongerTarget` | `stronger rollback behavior` |
| `selectedArchitecturePattern` | `supervisor` |
| `rollbackPath` | `local_phase_execution` |
| `rollbackOwner` | `agent-runtime` |
| `stopStates` | `blocked_missing_controls`, `stopped_repeated_fingerprint`, `stopped_budget_exhausted`, `stopped_boundary_conflict`, `stopped_disagreement`, `blocked_lifecycle_not_ready`, `blocked_worker_budget_exceeded`, `blocked_worker_budget_mismatch` |
| `rollbackRule` | Every stop state must preserve local fallback and must not mutate runtime execution, public payload, route meaning, grants, or external invocation. |
| `aggregationRule` | Supervisor fan-in remains report-only and owned by one synthesis owner. |
| `toolBoundary` | Model/tool/MCP/hook invocation remains disabled. |
| `repeatStopEvidence` | The plan-loop composition scenario uses unchanged decision-state count 3 as the repeat-stop signal. |

## Current Source Evidence

| Artifact | Evidence |
|---|---|
| `core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-lifecycle-policy.ts` | Non-ready lifecycle decisions return `mode = local_phase_execution`; repeated unchanged fingerprints record problem/root-cause evidence and stop reasons. |
| `core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-runtime-execution-boundary-policy.ts` | Runtime execution remains report-only, records `rollbackOwner`, and blocks when lifecycle is not ready or runtime permission is not selected. |
| `core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-worker-execution-driver.ts` | Driver stop states keep `rollbackMode = local_phase_execution` and do not create worker records when blocked. |
| `core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-worker-synthesis-policy.ts` | Synthesis stop states keep `rollbackMode = local_phase_execution`, expose no raw detail, and remain report-only. |
| `core-domain/agent-runtime/test/a2a-reviewer-lifecycle-policy.test.ts` | Covers missing controls, repeated fingerprint stop, budget stop, disagreement stop, tool-boundary stop, and local fallback. |
| `core-domain/agent-runtime/test/a2a-reviewer-runtime-execution-boundary-policy.test.ts` | Covers runtime boundary readiness and rollback owner/control validation. |
| `core-domain/agent-runtime/test/a2a-reviewer-worker-execution-driver-policy.test.ts` | Covers bounded driver stop states and `local_phase_execution` rollback mode. |
| `core-domain/agent-runtime/test/a2a-reviewer-worker-synthesis-policy.test.ts` | Covers synthesis stops, disagreement escalation, repeated fingerprint stop, budget mismatch, and no external invocation. |

## Filled Intake

| Field | Value |
|---|---|
| `intakeDraft` | `tmp/harness/a2a-rollback-stronger-target/promotion-intake.json` |
| `promotionDecision` | `open_lifecycle_hardening_proposal` |
| `ownerModule` | `agent-runtime` |
| `changedArtifact` | `core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-lifecycle-policy.ts`; validation also covers runtime boundary, worker driver, and synthesis rollback propagation. |
| `acceptanceScenario` | Given repeated local-execution failure in `docs/plan/harness` plan-loop composition, unchanged decision-state count 3, and a bounded reviewer worker proposal, every lifecycle/boundary/driver/synthesis stop state preserves `local_phase_execution` rollback, records deterministic stop reasons, and does not call models, tools, MCP, hooks, expose public payloads, expose raw reviewer detail, take route ownership, or widen grants. |
| `runtimeImpact` | `lifecycle_hardening` |
| `publicSurfaceImpact` | `none` |

## Execution Rule

Run this packet as a focused P4 rollback validation before writing new product code.

| Result | Meaning | Next Move |
|---|---|---|
| Existing tests and intake validation pass. | Rollback behavior is already implemented for lifecycle, boundary, driver, and synthesis stop states. | Record `validated_existing_rollback_stop` and keep P4 safe defer for all other stronger targets. |
| A stop state loses `local_phase_execution`. | The selected rollback target found a real `agent-runtime` gap. | Open one implementation slice against the policy artifact that drops rollback. |
| A stop state mutates public payload, route meaning, grants, or external invocation. | The rollback boundary is unsafe. | Stop and open only the exact boundary target that changed. |
| Any scenario requires model/tool/MCP/hook/public/route/raw/grant behavior. | The request is no longer the rollback target. | Stop and open a separate P4 target packet for exactly that behavior. |

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not change route meaning, user/sub-agent coordination settlement, or route workflow ownership for this target. |
| `chat-gateway` | Must not change public socket payload, CLI evidence shape, or prompt-run request mediation for this target. |
| `agent-runtime` | Must not enable model/tool/MCP/hook invocation, public exposure, raw reviewer detail, grant widening, or distributed A2A execution from this rollback target. |
| `harness-phase-contract / harness-engineering` | Must not treat a passing rollback intake or test as permission to reopen all P4 stronger targets. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Filled P4 intake validates for the selected rollback hardening target. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-rollback-stronger-target/promotion-intake.json --plan-dir docs/plan/harness --format json` | passed 2026-07-12 |
| Lifecycle/boundary/driver/synthesis rollback stops remain deterministic. | `npm --prefix core-domain/agent-runtime test -- a2a-reviewer-lifecycle-policy.test.ts a2a-reviewer-runtime-execution-boundary-policy.test.ts a2a-reviewer-worker-execution-driver-policy.test.ts a2a-reviewer-worker-synthesis-policy.test.ts` | passed 2026-07-12 |
| TypeScript contracts remain valid. | `npm --prefix core-domain/agent-runtime run typecheck` | passed 2026-07-12 |
| Harness docs remain linked. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/a2a-rollback-stronger-target-slice.md` | passed 2026-07-12 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `agent-runtime` owns rollback behavior. | satisfied |
| Contract impact is explicit. | Rollback stop behavior only; no public/runtime external invocation is selected. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules keep `conversation`, `chat-gateway`, and support tooling out of runtime behavior. | satisfied |
| Compatibility path exists. | `local_phase_execution` rollback/fallback remains the only accepted fallback. | satisfied |
| Validation matches scope. | Focused lifecycle/boundary/driver/synthesis tests and intake validation passed on 2026-07-12. | satisfied |
| Patch regression need is decided. | Existing local policy tests are enough unless they expose a gap. | satisfied |
| Current state is synchronized. | Linked from README, feature plan, and current state; current result is `validated_existing_rollback_stop`. | satisfied |
| Guardrails are preserved. | All other stronger P4 targets remain closed. | satisfied |

## Next Action

This target is validated as `validated_existing_rollback_stop`. No `agent-runtime`, `conversation`, or `chat-gateway` product code change is required for rollback behavior. Keep P4 safe defer unless a later filled intake proves a new, concrete rollback propagation gap.
