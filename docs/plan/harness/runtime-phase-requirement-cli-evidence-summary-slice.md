# Runtime Phase Requirement CLI Evidence Summary Slice

## Purpose

This slice extends the safe P1 trace-only handoff from [Runtime Phase Requirement Trace Projection Slice](./runtime-phase-requirement-trace-projection-slice.md).

Goal:

```text
Make report-only phase requirement trace evidence visible in chat-gateway CLI harness evidence without making phase requirements affect runtime behavior.
```

`agent-runtime` can now project `phase_requirement` trace items during runtime preparation. Before this slice, `chat-gateway` CLI evidence captured event labels and broad runtime summaries, but it did not summarize the phase requirement trace material that would help decide whether direct runtime consumption is actually needed.

This slice adds CLI evidence summary only. It does not add phase requirement fields to prompt requests, runtime preparation requests, public socket payloads, manifests, guardrails, driver behavior, lifecycle roots, or hard gates.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `runtime_phase_requirement_cli_evidence_summary` |
| `ownerModule` | `chat-gateway` |
| `acceptedBaseline` | [Runtime Phase Requirement Consumption Follow-Up](./runtime-phase-requirement-consumption-follow-up.md), [Runtime Phase Requirement Trace Projection Slice](./runtime-phase-requirement-trace-projection-slice.md), [Harness Loop Phase Module Feature Addition Plan](./harness-loop-phase-module-feature-addition-plan.md) |
| `capabilityGap` | Runtime preparation can emit `phase_requirement` trace items, but CLI harness evidence did not summarize them for patch or promotion review. |
| `contractChange` | Extend `runChatPromptCli` evidence generation so `capturedEvidence.phaseRequirementTraceSummary` summarizes emitted phase requirement trace items. No runtime preparation contract, prompt request, public payload, or runtime behavior is changed. |
| `nonOwnerRules` | `chat-gateway` may summarize emitted diagnostic trace evidence; `agent-runtime` owns phase requirement material and future runtime behavior; `conversation` must not construct runtime phase requirements. |
| `compatibilityPath` | Existing CLI evidence remains valid with an additive summary field. Runs without phase requirement trace items produce `observedCount: 0`. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | Required before direct phase requirement consumption. This slice only improves evidence visibility. |
| `validationCommands` | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- chat-prompt-cli-runner.test.ts`; `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck`; harness packet checker and link checks. |
| `regressionHandoff` | Future P1 promotion evidence should use CLI `phaseRequirementTraceSummary` to decide whether the trace-only path is insufficient before selecting runtime behavior work. |

## Classification

| Classification | Decision |
|---|---|
| `projection_only` | selected; existing `phase_requirement` trace material is summarized into CLI evidence. |
| `needs_patch_evidence` | selected for any future direct runtime consumption. |
| `module_feature_slice` | rejected; no agent-runtime contract or runtime behavior changes. |
| `public_contract_change` | rejected; no socket or public payload shape changes. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle root, hard gate, or A2A behavior. |
| `support_only` | rejected as the only classification because this changes a TypeScript chat-gateway evidence projection. |

## Changed TypeScript Artifacts

| Artifact | Role | Scope |
|---|---|---|
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.ts` | Summarizes emitted `phase_requirement` trace items into CLI evidence. | Evidence output only. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.test.ts` | Verifies phase requirement trace decisions, statuses, sources, and count totals are summarized without copying raw trace detail values. | Focused evidence regression. |

## Evidence Summary Fields

| Field | Meaning |
|---|---|
| `phaseRequirementTraceSummary.observedCount` | Number of emitted `phase_requirement` trace items. |
| `phaseRequirementTraceSummary.phaseIds` | Sorted phase ids seen in trace detail. |
| `phaseRequirementTraceSummary.decisions` | Count by report-only phase requirement decision. |
| `phaseRequirementTraceSummary.statusCounts` | Count by emitted trace status. |
| `phaseRequirementTraceSummary.sourceCounts` | Count by trace material source, such as `report_only`. |
| `phaseRequirementTraceSummary.totals.agentRoleCount` | Sum of role counts across phase requirement trace items. |
| `phaseRequirementTraceSummary.totals.artifactBindingCount` | Sum of artifact binding counts. |
| `phaseRequirementTraceSummary.totals.interruptionCount` | Sum of interruption counts. |
| `phaseRequirementTraceSummary.totals.findingCount` | Sum of finding counts. |
| `phaseRequirementTraceSummary.totals.validationRefCount` | Sum of validation ref counts. |

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not construct or reinterpret runtime phase requirement evidence from CLI summaries. |
| `chat-gateway` | Must not inject phase requirements into prompt requests, runtime preparation input, public socket payloads, or route meaning from this summary. |
| `agent-runtime` | Must not treat CLI evidence summaries as runtime gates or driver inputs. |
| patch/support tooling | Must not convert the summary into hidden lifecycle or hard gate behavior. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| CLI evidence summarizes phase requirement trace decisions and totals without copying raw detail values. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- chat-prompt-cli-runner.test.ts` | passed, 2026-07-09 |
| Chat gateway TypeScript surface remains valid. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | passed, 2026-07-09 |
| Harness packet shape remains synchronized after adding this slice. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-09 |
| This slice document has no broken links. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/runtime-phase-requirement-cli-evidence-summary-slice.md` | passed, 2026-07-09 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `chat-gateway` owns CLI harness evidence projection. | satisfied |
| Contract impact is explicit. | Additive CLI evidence summary only; no runtime preparation contract or behavior change. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules keep phase requirement ownership in `agent-runtime`. | satisfied |
| Compatibility path exists. | Existing evidence remains valid; absent phase requirement traces produce zero-count summary. | satisfied |
| Validation matches scope. | Focused CLI evidence test and typecheck cover the changed TypeScript projection. | satisfied |
| Patch regression need is decided. | Future direct consumption still requires scenario evidence. | satisfied |
| Current state is synchronized. | README, current-state, feature plan, and P1 follow-up link this slice. | satisfied |
| Guardrails are preserved. | No public contract, lifecycle root, A2A execution, hard gate, manifest mutation, or driver behavior is introduced. | satisfied |

## Next Action

Keep direct `PrepareRuntimeExecution` phase requirement consumption in evidence mode.

Future P1 work can use CLI `phaseRequirementTraceSummary` to decide whether trace-only visibility is insufficient, but must still record a separate owner TypeScript artifact, execution flow, acceptance scenario, and runtime/public impact before changing behavior.
