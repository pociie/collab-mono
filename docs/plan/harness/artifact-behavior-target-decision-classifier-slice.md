# Artifact Behavior Target Decision Classifier Slice

## Purpose

This slice refines the P2 artifact promotion intake runner so observed artifact material cannot be mistaken for artifact behavior approval.

Goal:

```text
Separate artifact material observation from the implementation decision classification for P2 behavior promotion.
```

The runner may still emit `promotionDecision = ask_user_for_decision` when selected material is present. The new contract adds `decisionClassification = behavior_target_decision_required` for material-present evidence and `decisionClassification = material_absent` for material-absent evidence. This keeps the evidence useful while preventing the next loop from opening tool grants, hook loading, runtime policy, driver behavior, or public payload work without a named behavior target.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `artifact_behavior_target_decision_classifier` |
| `ownerModule` | `chat-gateway` |
| `acceptedBaseline` | [Artifact Manifest Promotion Intake Slice](./artifact-manifest-promotion-intake-slice.md), [Artifact Component Behavior Target Evidence Task](./artifact-component-behavior-target-evidence-task.md), [Harness Promotion Evidence Intake Slice](./harness-promotion-evidence-intake-slice.md) |
| `capabilityGap` | The P2 runner could generate validator-ready drafts for present/absent material, but downstream loops still had to infer from prose that material presence only opens a behavior-target decision and does not authorize artifact behavior. |
| `contractChange` | Add `decisionClassification` to `ArtifactManifestPromotionIntakeReport` and `ArtifactManifestPromotionIntakeDraft`. Map observed material to `behavior_target_decision_required`; map absent material to `material_absent`. Preserve the classification in the value-free artifact material evidence signal. |
| `nonOwnerRules` | `conversation` must not infer route meaning from artifact material. `chat-gateway` must not apply artifact policy, load hooks, grant tools, or change public payloads. `agent-runtime` must not enforce artifact diagnostics without a later owner policy slice. `resources/artifacts` package refs remain non-executable evidence. |
| `compatibilityPath` | Existing consumers can keep reading `promotionDecision`; new loops should prefer `decisionClassification` when deciding whether P2 can open behavior work. The new field is additive and intake validation still accepts the draft because the artifact material evidence signal is preserved. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | Uses the existing material-present and material-absent P2 intake evidence path; no new runtime behavior or scenario capture is introduced by this classifier. |
| `validationCommands` | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- artifact-manifest-promotion-intake.test.ts`; `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck`; `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate-runners --plan-dir docs/plan/harness --format json`; packet checker; link checks. |
| `regressionHandoff` | Future P2 work should inspect `decisionClassification` first: `behavior_target_decision_required` means choose exactly one behavior target, owner, flow, conflict rule, impact, and validation before product code. |

## Classification

| Classification | Decision |
|---|---|
| `projection_only` | selected; this is an evidence report/intake decision classification projection. |
| `needs_patch_evidence` | selected; a concrete behavior target and scenario evidence are still required before product behavior changes. |
| `module_feature_slice` | rejected; no artifact runtime behavior changes. |
| `public_contract_change` | rejected; no public socket event or payload shape changes. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle root, hard gate, or A2A behavior. |

## Contract

| Field | Meaning |
|---|---|
| `promotionDecision` | Raw promotion intake decision: material-present drafts ask for a targeted decision, material-absent drafts reject or defer. |
| `decisionClassification` | Implementation decision result. `behavior_target_decision_required` means material is observed but cannot authorize behavior work. `material_absent` means behavior work is deferred until material appears. |
| `artifact material evidence signal` | Value-free signal now includes `decisionClassification` so validators and reports can preserve the distinction between observation and implementation permission. |

## Changed TypeScript Artifacts

| Artifact | Change |
|---|---|
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/artifact-manifest-promotion-intake.ts` | Adds `ArtifactManifestPromotionDecisionClassification`, writes `decisionClassification` to the report and generated intake draft, and includes the decision classification in the artifact material evidence signal. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/artifact-manifest-promotion-intake.test.ts` | Verifies material-present drafts emit `behavior_target_decision_required`, material-absent drafts emit `material_absent`, and saved intake output preserves the decision classification. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Artifact intake focused tests preserve material observation and decision classification. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- artifact-manifest-promotion-intake.test.ts` | passed, 2026-07-09 |
| Chat gateway TypeScript surface remains valid. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | passed, 2026-07-09 |
| Generated P2 material-present intake remains validator-accepted. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run build`; `node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/artifact-manifest-promotion-intake.js --cli-evidence tmp/harness/artifact-component-consumer-chain/cli-evidence.json --material skill_packages --output tmp/harness/artifact-component-consumer-chain/promotion-intake.json`; `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/artifact-component-consumer-chain/promotion-intake.json --plan-dir docs/plan/harness --format json` | passed, 2026-07-09 |
| Runner guardrails remain visible to the harness validator. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate-runners --plan-dir docs/plan/harness --format json` | passed, 2026-07-09 |
| Harness packet shape remains synchronized. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-09 |
| This slice document has no broken links. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/artifact-behavior-target-decision-classifier-slice.md` | passed, 2026-07-09 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `chat-gateway` owns the evidence runner. | satisfied |
| Contract impact is explicit. | Additive report/intake field only; raw `promotionDecision` remains compatible. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules keep route meaning, runtime policy, tool grants, hook loading, public payloads, and package execution closed. | satisfied |
| Compatibility path exists. | Existing `promotionDecision` remains available while new loops can read `decisionClassification`. | satisfied |
| Validation matches scope. | Focused runner test, typecheck, build/regenerated intake validation, runner validation, packet checker, and link check passed. | satisfied |
| Patch regression need is decided. | Product behavior remains deferred until one behavior target and scenario are selected. | satisfied |
| Current state is synchronized. | README, current-state, and feature plan link this packet. | satisfied |
| Guardrails are preserved. | No public contract, runtime lifecycle, A2A execution, route meaning, runtime behavior, tool grant, or hook loading is introduced. | satisfied |

## Next Action

Use `decisionClassification` when selecting the next P2 action.

If `decisionClassification = behavior_target_decision_required`, do not open artifact behavior code. Choose exactly one behavior target beyond continuity, then name owner, changed TypeScript artifact, execution flow, conflict rule, runtime/public impact, acceptance scenario, and focused validation. If those cannot be named, keep P2 evidence-gated and proceed only to lower-priority patch evidence that has an explicit selected scenario.
