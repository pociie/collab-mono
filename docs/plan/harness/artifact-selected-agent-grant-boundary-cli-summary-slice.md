# Artifact Selected-Agent Grant Boundary CLI Summary Slice

## Purpose

This slice extends the P2 artifact evidence path with a value-free selected-agent grant boundary summary.

Goal:

```text
Make the selected-agent skill ref -> runtime skill load -> skill grant source boundary visible in chat-gateway CLI harness evidence without approving tool grants.
```

`skill_packages` material is already observable in runtime manifest diagnostics, and dynamic workflow/capability continuity is implemented. The remaining risk is that a future tool-grant question can confuse candidate continuity with the existing selected-agent capability/grant path. This slice adds a report-only CLI evidence summary so the next intake can preserve that boundary explicitly.

This slice does not grant tools, load hooks, apply artifact policy, change driver behavior, mutate prompt requests, change public socket payloads, or open lifecycle behavior.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `artifact_selected_agent_grant_boundary_cli_summary` |
| `ownerModule` | `chat-gateway` |
| `acceptedBaseline` | [Artifact Component Behavior Target Evidence Task](./artifact-component-behavior-target-evidence-task.md), [Artifact Manifest Promotion Intake Slice](./artifact-manifest-promotion-intake-slice.md), [Artifact Skill Package Dynamic Workflow Continuity Slice](./artifact-skill-package-dynamic-workflow-continuity-slice.md), [Remaining Feature Promotion Decision Follow-Up](./remaining-feature-promotion-decision-follow-up.md) |
| `capabilityGap` | P2 tool-grant questions require selected-agent capability/grant boundary evidence, but CLI harness evidence previously exposed artifact material counts without a dedicated `runtimeGrantSourceSummary`. |
| `contractChange` | Add additive `capturedEvidence.runtimeGrantSourceSummary` to `runChatPromptCli` evidence and preserve it in `artifact-manifest-promotion-intake` drafts as `runtime grant source evidence signal`. |
| `nonOwnerRules` | `chat-gateway` may summarize emitted runtime material for evidence; it must not grant tools, load hooks, choose runtime policy, or expose public payload fields. `agent-runtime` remains owner of capability/grant policy. |
| `compatibilityPath` | Existing CLI evidence remains valid; when `runtimeGrantSourceSummary` is absent, P2 intake drafts record a missing summary rather than failing. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | Not required for this projection; behavior promotion still requires a selected target, scenario, conflict rule, and focused validation. |
| `validationCommands` | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- chat-prompt-cli-runner.test.ts artifact-manifest-promotion-intake.test.ts`; `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck`; `npm --prefix apps/components/generic-sub-domain/chat-gateway run build`; harness intake/report tests; packet and link checks. |
| `regressionHandoff` | Future P2 tool-grant work must open an `agent-runtime` selected-agent capability/grant policy slice with approval/denial/conflict behavior. |

## Classification

| Classification | Decision |
|---|---|
| `projection_only` | selected; existing emitted runtime material is summarized into CLI evidence. |
| `module_feature_slice` | selected only as a `chat-gateway` evidence projection; no runtime behavior changes. |
| `needs_patch_evidence` | rejected for this slice; required for future behavior beyond evidence projection. |
| `public_contract_change` | rejected; no socket payload or external contract change. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle root, hard gate, rollback, or A2A behavior. |
| `support_only` | rejected as the only classification because TypeScript evidence projection code changes. |

## Changed TypeScript Artifacts

| Artifact | Change |
|---|---|
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.ts` | Adds `capturedEvidence.runtimeGrantSourceSummary` with selected-agent boundary counts and `toolGrantPolicyDecision = not_selected`. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.test.ts` | Verifies the summary is value-free and does not copy raw skill or policy material. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/artifact-manifest-promotion-intake.ts` | Reads optional `runtimeGrantSourceSummary` and preserves it as a `runtime grant source evidence signal` in material-present and material-absent drafts. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/artifact-manifest-promotion-intake.test.ts` | Verifies P2 intake drafts keep grant-boundary evidence while still asking for a behavior target. |

## Evidence Summary Fields

| Field | Meaning |
|---|---|
| `runtimeGrantSourceSummary.observed` | Whether a runtime manifest summary was available for grant-boundary evidence. |
| `runtimeGrantSourceSummary.boundary` | Fixed value naming the evidence boundary: selected agent skill refs to runtime skill loads to skill grant sources. |
| `runtimeGrantSourceSummary.selectedAgentBoundaryObserved` | True when the summary sees selected skill load, skill package ref, or selected skill count evidence. |
| `runtimeGrantSourceSummary.skillLoadCount` | Count of runtime skill loads visible in the manifest summary. |
| `runtimeGrantSourceSummary.skillPackageRefCount` | Count of skill package refs visible in artifact asset diagnostics. |
| `runtimeGrantSourceSummary.skillDescriptorPathCount` | Count of descriptor paths visible in artifact asset diagnostics. |
| `runtimeGrantSourceSummary.selectedSkillCount` | Count of selected skill names in assembly diagnostics. |
| `runtimeGrantSourceSummary.requiredApprovalCount` | Count of required approvals in assembly diagnostics. |
| `runtimeGrantSourceSummary.skillSourceCounts` | Count of skill refs by source; raw skill names and descriptors are not copied into the boundary decision. |
| `runtimeGrantSourceSummary.toolGrantPolicyDecision` | Always `not_selected` in this slice; the summary is evidence, not grant approval. |

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not infer route meaning or user-facing coordination from grant-boundary evidence. |
| `chat-gateway` | Must not grant tools, load hooks, apply runtime policy, or publish the summary as public socket payload. |
| `agent-runtime` | Must not treat CLI evidence as policy input; a future grant policy slice must own behavior. |
| `harness-phase-contract / harness-engineering` | Must not treat `runtimeGrantSourceSummary` as behavior approval. |
| `resources/artifacts` | Must not become executable grant commands from this summary. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| CLI evidence emits selected-agent grant boundary summary without behavior permission. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- chat-prompt-cli-runner.test.ts artifact-manifest-promotion-intake.test.ts` | passed, 2026-07-10 |
| Chat gateway TypeScript surface remains valid. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | passed, 2026-07-10 |
| Dist evidence runners are rebuilt for harness commands. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run build` | passed, 2026-07-10 |
| Harness promotion intake runner validation remains valid. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate-runners --plan-dir docs/plan/harness --format json` | passed, 2026-07-10 |
| Harness packet shape remains synchronized after adding this slice. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-10 |
| Harness planning links remain valid. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness --strict` | passed, 2026-07-10 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `chat-gateway` owns CLI harness evidence projection. | satisfied |
| Contract impact is explicit. | Additive CLI evidence summary and intake draft signal only. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules preserve route meaning, runtime policy ownership, public payload boundary, and artifact advisory status. | satisfied |
| Compatibility path exists. | Existing evidence remains valid; missing `runtimeGrantSourceSummary` is recorded as missing evidence. | satisfied |
| Validation matches scope. | Focused CLI/intake tests, typecheck, and build cover the changed TypeScript projection. | satisfied |
| Patch regression need is decided. | Future behavior still requires a selected P2 target, scenario, conflict rule, and validation. | satisfied |
| Current state is synchronized. | README, current-state, and remaining follow-up link this packet. | satisfied |
| Guardrails are preserved. | No public contract, lifecycle root, A2A execution, hard gate, tool grant, hook loading, or driver behavior is introduced. | satisfied |

## Next Action

Keep broader P2 behavior evidence-gated.

If a future answer selects `tool grant policy`, the next slice must target the `agent-runtime` selected-agent capability/grant path and name approval, denial, conflict rule, runtime impact, and focused validation. This CLI summary is only the evidence boundary needed to ask that question precisely.
