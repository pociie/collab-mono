# A2A Runtime Policy CLI Evidence Summary Slice

## Purpose

This slice continues the P4 priority path from [A2A Runtime Behavior Hardening Follow-Up](./a2a-runtime-behavior-hardening-follow-up.md) without opening A2A runtime behavior.

Goal:

```text
Make report-only A2A policy interruption evidence visible in chat-gateway CLI harness evidence before any lifecycle hardening proposal is considered.
```

`agent-runtime` can represent A2A eligibility and rejection as report-only collaboration policy material, and `chat-gateway` can project runtime policy interruptions as internal waiting state. Before this slice, CLI harness evidence did not summarize those emitted policy/interruption snapshots for priority review.

This slice adds evidence visibility only. It does not execute A2A, select concrete runtime agents, add lifecycle roots, change runtime preparation behavior, widen public socket payloads, or introduce hard gates.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `a2a_runtime_policy_cli_evidence_summary` |
| `ownerModule` | `chat-gateway` |
| `acceptedBaseline` | [A2A Runtime Behavior Hardening Follow-Up](./a2a-runtime-behavior-hardening-follow-up.md), [Remaining Feature Promotion Decision Follow-Up](./remaining-feature-promotion-decision-follow-up.md), [Harness Loop Phase Module Feature Addition Plan](./harness-loop-phase-module-feature-addition-plan.md) |
| `capabilityGap` | P4 policy and interruption projections can exist in emitted trace material, but CLI harness evidence did not summarize them for hardening decisions. |
| `contractChange` | Extend `runChatPromptCli` evidence generation so `capturedEvidence.runtimePolicyInterruptionSummary` summarizes gateway interruption projections and report-only collaboration policy snapshots. No prompt request, runtime preparation, public socket payload, lifecycle, or A2A behavior contract changes are made. |
| `nonOwnerRules` | `chat-gateway` may summarize emitted diagnostic evidence; `agent-runtime` owns A2A policy and any future runtime behavior; `conversation` must not select runtime A2A agents or policy. |
| `compatibilityPath` | Existing CLI evidence remains valid with an additive summary field. Runs without runtime policy interruption material produce zero-count summaries. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | Required before hardening: repeated local-execution failure evidence plus lifecycle, budget, aggregation, stop condition, rollback, and regression evidence. This slice only improves evidence visibility. |
| `validationCommands` | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- chat-prompt-cli-runner.test.ts`; `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck`; harness packet checker and link checks. |
| `regressionHandoff` | Future P4 hardening review should use CLI `runtimePolicyInterruptionSummary` together with scenario evidence before proposing lifecycle hardening or A2A runtime behavior. |

## Classification

| Classification | Decision |
|---|---|
| `projection_only` | selected; existing emitted interruption/policy material is summarized into CLI evidence. |
| `needs_patch_evidence` | selected for any future A2A hardening proposal. |
| `runtime_lifecycle_hardening` | rejected for this slice; hardening remains a future proposal after repeated scenario evidence. |
| `module_feature_slice` | rejected; no agent-runtime behavior or A2A execution contract is changed. |
| `public_contract_change` | rejected; no socket/public payload shape changes. |
| `support_only` | rejected as the only classification because this changes a TypeScript chat-gateway evidence projection. |

## Changed TypeScript Artifacts

| Artifact | Role | Scope |
|---|---|---|
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.ts` | Adds `runtimePolicyInterruptionSummary` to CLI harness evidence. | Evidence output only. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.test.ts` | Verifies runtime policy interruption and collaboration policy snapshots are summarized without copying raw policy summaries. | Focused evidence regression. |

## Evidence Summary Fields

| Field | Meaning |
|---|---|
| `runtimePolicyInterruptionSummary.interruptionProjectionCount` | Number of emitted gateway internal interruption projections. |
| `runtimePolicyInterruptionSummary.projectionStatusCounts` | Count by interruption projection status, such as `waiting`. |
| `runtimePolicyInterruptionSummary.interruptionCount` | Total projected interruption items. |
| `runtimePolicyInterruptionSummary.agentRuntimeInterruptionCount` | Projected interruptions owned by `agent_runtime`. |
| `runtimePolicyInterruptionSummary.interruptionKindCounts` | Count by interruption kind, such as `runtime_policy_interruption`. |
| `runtimePolicyInterruptionSummary.ownerCounts` | Count by projected owner. |
| `runtimePolicyInterruptionSummary.evidenceRefCount` | Total evidence refs without copying raw summaries. |
| `runtimePolicyInterruptionSummary.resumeRefCount` | Total resume refs. |
| `runtimePolicyInterruptionSummary.rejectedReasonCounts` | Rejected reason codes parsed from internal evidence refs. |
| `runtimePolicyInterruptionSummary.collaborationPolicySnapshotSummary` | Count summary of report-only collaboration policy snapshots, selected mode, A2A eligibility, rejected reasons, and totals. |

## Priority Decision

This work starts from the priority order without skipping risk gates:

| Priority Rule | Decision |
|---|---|
| P1 direct phase consumption | Still evidence-gated after trace and CLI summary. |
| P2 artifact behavior promotion | Still evidence-gated after manifest diagnostic and CLI summary. |
| P3 downstream websocket parity | Still patch-evidence-gated until production-like socket capture exists. |
| P4 A2A runtime behavior | Runtime behavior remains rejected; this slice only makes policy interruption evidence visible. |

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not infer route meaning, coordination settlement, or runtime agents from CLI policy summaries. |
| `chat-gateway` | Must not execute A2A, choose concrete runtime agents, widen public socket payloads, or turn the summary into prompt request metadata. |
| `agent-runtime` | Must not treat CLI evidence summaries as runtime gates, lifecycle roots, or driver inputs. |
| patch/support tooling | Must not treat summary presence as proof that A2A hardening is justified. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| CLI evidence summarizes runtime policy interruption and report-only collaboration policy snapshots without copying raw policy summaries. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- chat-prompt-cli-runner.test.ts` | passed, 2026-07-09 |
| Chat gateway TypeScript surface remains valid. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | passed, 2026-07-09 |
| Harness packet shape remains synchronized after adding this slice. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-09 |
| This slice document has no broken links. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/a2a-runtime-policy-cli-evidence-summary-slice.md` | passed, 2026-07-09 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `chat-gateway` owns CLI harness evidence projection. | satisfied |
| Contract impact is explicit. | Additive CLI evidence summary only; no runtime behavior, lifecycle, public payload, or prompt request contract change. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules keep A2A policy and future runtime behavior in `agent-runtime`. | satisfied |
| Compatibility path exists. | Existing evidence remains valid; absent policy material produces zero-count summary. | satisfied |
| Validation matches scope. | Focused CLI evidence test and typecheck cover the changed TypeScript projection. | satisfied |
| Patch regression need is decided. | Future hardening still requires repeated scenario evidence and regression plan. | satisfied |
| Current state is synchronized. | README, current-state, feature plan, remaining decision, and P4 follow-up link this slice. | satisfied |
| Guardrails are preserved. | No public contract, lifecycle root, A2A execution, hard gate, runtime preparation mutation, or driver behavior is introduced. | satisfied |

## Next Action

Keep `a2a_runtime_behavior` rejected for execution.

Use `runtimePolicyInterruptionSummary` only as hardening-decision evidence. [A2A Runtime Policy Hardening Intake Slice](./a2a-runtime-policy-hardening-intake-slice.md) can convert this summary into a validator-ready ask/defer intake draft, but a future P4 proposal must still name repeated local-execution failure, lifecycle owner, budget, aggregation rule, stop condition, rollback path, tool boundary, regression evidence, and focused validation before any A2A runtime behavior is implemented.
