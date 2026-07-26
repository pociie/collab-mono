# A2A Runtime Behavior Hardening Follow-Up

## Purpose

This follow-up packet executes the `a2a_runtime_behavior` queue item from the Harness Loop Phase Module Feature Addition Plan.

Goal:

```text
Keep A2A runtime behavior rejected until policy, cost, budget, aggregation, stop conditions, rollback, tool boundary, lifecycle hardening, and regression evidence are accepted.
```

This packet keeps A2A as report-only collaboration policy evidence. It does not add A2A execution behavior, agent-to-agent runtime messaging, dynamic agent discovery execution, lifecycle roots, or hard gates.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `a2a_runtime_behavior` |
| `ownerModule` | `agent-runtime` |
| `acceptedBaseline` | [Phase A2A Communication Policy Reference](./phase-a2a-communication-policy-reference.md), [Harness Loop Phase Module Feature Addition Plan](./harness-loop-phase-module-feature-addition-plan.md) |
| `capabilityGap` | A2A eligibility can be represented as policy evidence, but runtime execution behavior is not accepted. |
| `contractChange` | None in this packet. A2A remains report-only policy snapshot material. |
| `nonOwnerRules` | `agent-runtime` owns future A2A policy/execution; `conversation` and `chat-gateway` must not select or execute runtime A2A behavior; support tooling stays report-only. |
| `compatibilityPath` | Keep local phase execution as the default; open lifecycle hardening only after scenario evidence and A2A controls are accepted. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `report_only` |
| `patchEvidenceDependency` | Required before hardening: repeated scenario evidence that local phase execution is insufficient and A2A improves quality under bounded controls. |
| `validationCommands` | Collaboration policy, phase requirement, gateway interruption projection tests, and link check. |
| `regressionHandoff` | If hardened, patch regression must prove A2A does not bypass ownership, stop conditions, budget, validation, rollback, or tool grants. |

## Classification

| Classification | Decision |
|---|---|
| `runtime_lifecycle_hardening` | selected as required before any runtime A2A behavior. |
| `projection_only` | selected for current policy snapshot evidence. |
| `module_feature_slice` | rejected until hardening proposal is accepted. |
| `needs_patch_evidence` | selected for proof that A2A is needed over local execution. |
| `public_contract_change` | rejected; no socket/public payload change. |

## Current Baseline

| Surface | Owner | Current Evidence | Rule |
|---|---|---|---|
| Default communication mode | `agent-runtime` | `projectAgentRuntimeCollaborationPolicySnapshot` defaults to `local_phase_execution`. | Local execution is the default. |
| A2A eligibility | `agent-runtime` | Complete contracts and risk controls can produce `a2aEligibility: eligible` in report-only snapshot. | Eligibility is evidence, not execution. |
| Missing A2A contract | `agent-runtime` | Missing roles, evidence refs, risk controls, budget, aggregation rules, rollback, or tool boundary produce rejected reasons and local fallback. | Incomplete A2A must not execute. |
| Interruption/blocked evidence | `agent-runtime` | Phase requirement snapshot can classify A2A-related interruption or block states. | This remains read-model evidence until lifecycle hardening. |
| Gateway projection | `chat-gateway` | Gateway may project waiting/interruption state. | Gateway must not execute A2A or select concrete runtime agents. |
| CLI evidence visibility | `chat-gateway` | [A2A Runtime Policy CLI Evidence Summary Slice](./a2a-runtime-policy-cli-evidence-summary-slice.md) summarizes emitted runtime policy interruption and collaboration policy snapshot material as counts and reason codes. [A2A Runtime Policy Hardening Intake Slice](./a2a-runtime-policy-hardening-intake-slice.md) can turn that summary into an ask/defer intake draft while preserving the policy/interruption observation signal. | CLI evidence may inform hardening decisions but must not trigger runtime A2A execution. |

## P4 Priority Inspection

This item is fourth in the priority order because it has the highest lifecycle, cost, consistency, and rollback risk.

| Anchor | Local Finding | Consequence |
|---|---|---|
| `projectAgentRuntimeCollaborationPolicySnapshot` | Projects `requestedMode`, `selectedMode`, `a2aEligibility`, contracts, risk controls, dynamic discovery, observations, and rejected reasons with `source: report_only`. | A2A policy evidence exists, but it is not an execution contract. |
| `a2aRejectedReasons` | Rejects A2A when justification, risk controls, contracts, budget, aggregation, or synthesis contract are missing. | Missing control material must remain interruption/rejection evidence. |
| `phaseA2AEligibility` | Falls back to `local_phase_execution` when rejected reasons exist; returns `eligible` only when report-only policy evidence is complete. | Eligibility alone must not start runtime A2A execution. |
| `phase-collaboration-policy-snapshot.test.ts` | Tests local default, eligible report-only A2A, and rejected fallback. | Existing tests protect policy projection, not lifecycle execution. |
| `projectPromptRunInterruptionProjection` | Gateway can project runtime policy interruption as `gateway_internal_projection` with `owner: agent_runtime`. | Gateway may surface waiting/review state but must not own A2A behavior. |
| `runtimePolicyInterruptionSummary` | CLI harness evidence can summarize runtime policy interruption projections and report-only collaboration policy snapshots without raw policy summaries, and the hardening-intake runner can draft an `a2a_runtime_behavior` ask/defer decision. | Evidence visibility can improve hardening review, but it is not an A2A behavior contract. |
| Runtime collaboration/domain tests | Existing runtime collaboration logic has spawn budget and companion selection concepts. | These are not accepted as Phase A2A lifecycle roots without hardening. |

## Candidate Hardening Handoff If Evidence Appears

Do not open this handoff from the current packet. Use it only after repeated scenario evidence proves local phase execution is insufficient and hardening controls are accepted.

| Field | Candidate Value |
|---|---|
| `typescriptHandoffTarget` | `agent-runtime` |
| `changedArtifact` | Lifecycle hardening proposal first; only later consider runtime collaboration policy/execution ports, lifecycle root, runtime observation snapshot, or driver-facing diagnostics. |
| `moduleExecutionFlowBinding` | `collaboration policy selection -> lifecycle controlled runtime execution`, with gateway projection remaining read-only. |
| `runtimeImpact` | `lifecycle_hardening`; do not treat this as normal `runtime_preparation`. |
| `publicSurfaceImpact` | `none` unless lifecycle status must be public; any public payload change requires `public_contract_gate`. |
| `typescriptTestScope` | Focused `agent-runtime` lifecycle/policy tests plus patch scenario regression only after the hardening proposal is accepted. |

## Hardening Proposal Requirements

A future A2A runtime behavior proposal must include:

| Requirement | Required Evidence |
|---|---|
| role contracts | source role, target role/group, purpose, evidence refs, expected response contract |
| risk controls | budget, worker cap, stop condition, hidden-memory rule, tool-grant boundary |
| aggregation | synthesis contract, disagreement policy, revision cap |
| lifecycle | LoopRun/PhaseRun or equivalent lifecycle model, interruption/resume behavior, rollback path |
| validation | focused unit tests, scenario regression, quality observation, cost/latency observation |
| ownership | agent-runtime owns policy/execution; conversation owns route/coordination meaning; chat-gateway owns publication/projection only |

## Additional Information Needed

Before hardening can begin, capture these details:

| Needed Information | Why It Is Needed |
|---|---|
| Repeated local-execution failure | Proves A2A is necessary instead of merely attractive. |
| Role contract set | Prevents arbitrary agent messages outside the Phase policy. |
| Budget and worker cap | Bounds cost, latency, and runaway delegation. |
| Aggregation and synthesis rule | Defines how multiple outputs become one accepted Phase result. |
| Stop condition and rollback path | Prevents unresolved A2A work from becoming a hidden lifecycle root. |
| Tool-grant boundary | Ensures A2A does not widen tools beyond accepted runtime policy. |
| Observation plan | Records quality, cost, latency, disagreement, and governance evidence after execution. |

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not select runtime A2A execution or concrete runtime agents. |
| `chat-gateway` | Must not execute A2A, widen socket payloads for A2A, or bypass runtime policy. |
| `agent-runtime` | Must not execute A2A unless lifecycle hardening proposal and regression gates are accepted. |
| patch/support tooling | Must not treat multiple local review reports as A2A runtime behavior. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Collaboration policy keeps local execution default and rejects incomplete A2A. | `npm --prefix core-domain/agent-runtime test -- phase-collaboration-policy-snapshot.test.ts` | passed, 2026-07-09 |
| Phase requirement snapshot can record A2A interruption without lifecycle mutation. | `npm --prefix core-domain/agent-runtime test -- phase-requirement-snapshot.test.ts` | passed, 2026-07-09 |
| Gateway interruption projection remains projection-only for A2A policy evidence. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-interruption-projection.test.ts` | passed, 2026-07-09 |
| CLI evidence summarizes runtime policy interruption and collaboration policy snapshots without opening A2A behavior. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- chat-prompt-cli-runner.test.ts` | passed, 2026-07-09 |
| CLI A2A policy/interruption diagnostics can become validator-shaped ask/defer intake drafts without opening A2A behavior. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- a2a-runtime-policy-hardening-intake.test.ts chat-prompt-cli-runner.test.ts` | passed, 2026-07-09 |
| Plan-loop composition repeated local-execution failure can open a lifecycle hardening proposal intake without approving runtime execution. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-loop-composition-hardening/promotion-intake.json --plan-dir docs/plan/harness --format json` | passed, 2026-07-11 |
| This follow-up document has no broken links. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/a2a-runtime-behavior-hardening-follow-up.md` | passed, 2026-07-09 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `agent-runtime` owns A2A policy and any future runtime behavior. | satisfied |
| Contract impact is explicit. | No runtime A2A behavior or lifecycle contract change in this packet. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules prevent conversation/gateway/support execution ownership. | satisfied |
| Compatibility path exists. | Hardening proposal requirements are listed. | satisfied |
| Validation matches scope. | Focused runtime/gateway projection tests and link check passed on 2026-07-09. | satisfied |
| Patch regression need is decided. | Required before hardening runtime A2A behavior. | satisfied |
| Current state is synchronized. | README and feature addition plan link this packet. | satisfied |
| Guardrails are preserved. | No public contract, persisted lifecycle, A2A execution, or hard gate is introduced. | satisfied |

## Next Action

Keep A2A runtime behavior rejected for execution.

The plan-loop composition candidate at `tmp/harness/a2a-loop-composition-hardening/promotion-intake.json` now satisfies the intake gate for opening a lifecycle hardening proposal, because it records repeated `local_phase_execution` failure in composed harness packets plus the required lifecycle-control boundary. [A2A Plan-Loop Composition Lifecycle Hardening Proposal](./a2a-plan-loop-composition-lifecycle-hardening-proposal.md) is the bounded `agent-runtime` lifecycle/policy hardening proposal for reviewer collaboration.

This still does not approve runtime A2A execution. The next implementation slice must first name concrete `agent-runtime` artifacts, lifecycle owner/root, role contracts, worker cap, token/time budget, revision cap, aggregation/disagreement rule, stop condition, rollback to `local_phase_execution`, tool-boundary proof, and focused regression tests.

Latest selected stronger target result: [A2A Rollback Stronger Target Slice](./a2a-rollback-stronger-target-slice.md) records `validated_existing_rollback_stop` after `stronger rollback behavior` was selected as exactly one P4 target and validated against the filled intake plus focused lifecycle/boundary/driver/synthesis tests. Treat model/tool/MCP/hook invocation, public payload, socket projection, route ownership, raw reviewer detail, grant behavior, worker-budget behavior, rollback behavior, and distributed execution as separate future targets that remain closed unless a later filled intake selects exactly one of them with new evidence. Do not reopen the completed lifecycle, boundary, scheduler, preflight, bounded driver, synthesis, trace, CLI-summary, worker-budget, or rollback slices.

Use [A2A Runtime Policy CLI Evidence Summary Slice](./a2a-runtime-policy-cli-evidence-summary-slice.md) as evidence visibility and [A2A Runtime Policy Hardening Intake Slice](./a2a-runtime-policy-hardening-intake-slice.md) as the ask/defer decision bridge for that future decision, not as permission to execute A2A.
