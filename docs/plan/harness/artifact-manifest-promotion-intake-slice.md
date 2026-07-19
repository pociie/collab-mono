# Artifact Manifest Promotion Intake Slice

## Purpose

This slice extends the P2 artifact evidence path from [Artifact Manifest CLI Evidence Summary Slice](./artifact-manifest-cli-evidence-summary-slice.md).

Goal:

```text
Turn CLI artifact manifest diagnostics into a validator-ready artifact promotion intake draft without promoting artifact behavior.
```

`chat-gateway` CLI evidence can now summarize artifact policy keys and asset counts. Before this slice, a worker still had to manually decide whether a named artifact material was present and how to fill the `artifact_component_promotion` evidence intake fields.

This slice adds a TypeScript evidence runner only. It does not apply artifact policy behavior, grant tools, load hooks, change routing context, change driver behavior, mutate prompt requests, or change public socket payloads.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `artifact_manifest_promotion_intake` |
| `ownerModule` | `chat-gateway` |
| `acceptedBaseline` | [Artifact Component Promotion Follow-Up](./artifact-component-promotion-follow-up.md), [Artifact Manifest CLI Evidence Summary Slice](./artifact-manifest-cli-evidence-summary-slice.md), [Harness Promotion Evidence Intake Slice](./harness-promotion-evidence-intake-slice.md) |
| `capabilityGap` | CLI evidence could show artifact policy and asset material, but no TypeScript runner converted selected material presence into a validator-ready promotion decision draft. |
| `contractChange` | Add and extend `artifact-manifest-promotion-intake.ts` as a report-only TypeScript evidence runner and focused tests. The runner carries the selected material, observed policy keys or asset counts, missing reason, `decisionClassification`, consumer-chain proof requirement, dynamic workflow/capability continuity boundary, optional `runtimeGrantSourceSummary`, and selected-agent capability/grant path requirement for tool-grant questions into the generated intake draft so the next targeted question can name the behavior target, owner, and TypeScript flow that must consume the material. No runtime manifest contract, prompt request, public payload, artifact behavior, tool grant, hook loading, or driver behavior changes. |
| `nonOwnerRules` | `chat-gateway` may inspect CLI evidence and produce an intake draft; `agent-runtime` owns future runtime policy; `conversation` owns route meaning; `resources/artifacts` material remains non-executable until a TypeScript owner accepts behavior. |
| `compatibilityPath` | Existing CLI evidence remains valid. The runner reads additive `runtimeManifestSummary.artifactPolicySummary` and `artifactAssetSummary` fields and emits a separate draft. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | Required before behavior promotion. This slice only decides whether to ask a targeted question or reject/defer because material evidence is missing. |
| `validationCommands` | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- artifact-manifest-promotion-intake.test.ts chat-prompt-cli-runner.test.ts`; `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck`; `npm --prefix apps/components/generic-sub-domain/chat-gateway run build`; harness packet checker and link checks. |
| `regressionHandoff` | Future artifact behavior promotion should run this intake runner against CLI evidence for a selected material before opening a module feature slice. |

## Classification

| Classification | Decision |
|---|---|
| `projection_only` | selected; CLI artifact diagnostics are converted into an evidence decision draft. |
| `needs_patch_evidence` | selected for future behavior promotion. |
| `module_feature_slice` | rejected; this runner does not change artifact behavior. |
| `support_only` | rejected as the only classification because the changed artifact is a `chat-gateway` TypeScript evidence runner. |
| `public_contract_change` | rejected; no public socket payload changes. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle root, hard gate, or A2A behavior. |

## Changed TypeScript Artifacts

| Artifact | Role | Scope |
|---|---|---|
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/artifact-manifest-promotion-intake.ts` | Reads CLI harness evidence, checks whether selected material is present, carries policy keys, asset counts, missing reason, `decisionClassification`, consumer-chain proof requirements, dynamic workflow/capability continuity boundary, optional `runtime grant source evidence signal`, and selected-agent capability/grant path requirement into the evidence search plan or rejected evidence, and emits an `artifact_component_promotion` `promotionIntakeDraft`. | Evidence-to-decision runner only. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/artifact-manifest-promotion-intake.test.ts` | Verifies material-present, material-absent, material observation-signal preservation, grant-source observation-signal preservation, decision classification preservation, assistant-hook, MCP-capability, output writing, argument validation, consumer-chain proof preservation, continuity-boundary preservation, and selected-agent capability/grant path preservation for future tool-grant questions. | Focused evidence runner tests. |

## Runner Contract

| Rule | Decision |
|---|---|
| Input evidence | Read a chat-gateway CLI evidence JSON file with `capturedEvidence.runtimeManifestSummary`. |
| Material selector | Accept one of `artifact_policies`, `skill_packages`, `assistant_hooks`, or `mcp_capability_snapshots`. |
| Material present | Emit `ask_user_for_decision` because behavior target, owner, consumer-chain proof, conflict rule, acceptance scenario, and test scope are still required. |
| Material absent | Emit `reject_or_defer` because named material evidence is missing. |
| Decision classification | Emit `behavior_target_decision_required` when material is present and `material_absent` when material is absent. This additive field is the implementation decision classification; `promotionDecision` remains the raw intake decision. |
| Observation signal | Preserve selected material, policy keys or asset counts, and missing reason in the draft evidence fields. |
| Grant source signal | Preserve optional `runtimeGrantSourceSummary` as `runtime grant source evidence signal` so a future tool-grant question can bind to the selected-agent capability/grant path without treating the signal as approval. |
| Consumer-chain proof | Preserve the requirement to prove that selected material must survive into the named TypeScript flow before changing `agent-runtime` or `chat-gateway` contracts; dynamic workflow/capability ref continuity is implemented, so future planning work must justify a decision change beyond preserving refs. |
| Selected-agent grant boundary | If the future behavior target is tool grant policy, preserve the requirement to bind the question to the selected-agent capability/grant path where `agent.skillRefs` become runtime `skillLoads` and `skill` grant sources. Candidate refs and continuity evidence are not permission to grant tools. |
| No behavior side effects | The runner does not apply policy, load hooks, grant tools, select route meaning, or mutate runtime preparation. |
| Promotion use | Validate the emitted draft with `harness_promotion_evidence_intake.py validate` before opening any artifact behavior work. |

Example command after `npm --prefix apps/components/generic-sub-domain/chat-gateway run build`:

```sh
node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/artifact-manifest-promotion-intake.js \
  --cli-evidence tmp/harness/artifact-promotion/cli-evidence.json \
  --material artifact_policies \
  --output tmp/harness/artifact-promotion/promotion-intake.json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate \
  tmp/harness/artifact-promotion/promotion-intake.json \
  --plan-dir docs/plan/harness \
  --format json
```

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not infer route meaning from artifact material presence. |
| `chat-gateway` | Must not apply artifact policy, load hooks, grant tools, or change public payloads from this draft. |
| `agent-runtime` | Must not enforce artifact diagnostics without a later owner policy slice. |
| `resources/artifacts` | Must not be treated as executable runtime commands from evidence presence alone. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Artifact manifest promotion intake runner detects material presence/absence, preserves selected material and grant-source observation signals, and writes validator-shaped drafts. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- artifact-manifest-promotion-intake.test.ts chat-prompt-cli-runner.test.ts` | passed, 2026-07-10 |
| Chat gateway TypeScript surface remains valid. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | passed, 2026-07-10 |
| Runner compiles to the documented `dist` command path. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run build` | passed, 2026-07-10 |
| Generated `ask_user_for_decision` and `reject_or_defer` drafts validate through the promotion evidence intake validator. | Built runner generated present/absent material drafts, then `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate <draft> --plan-dir docs/plan/harness --format json` returned `ok: true`. | passed, 2026-07-09 |
| Material-present drafts preserve selected-agent capability/grant path requirements for future tool-grant questions. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- artifact-manifest-promotion-intake.test.ts`; `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/artifact-component-consumer-chain/promotion-intake.json --plan-dir docs/plan/harness --format json` | passed, 2026-07-10 |
| Harness packet shape remains synchronized after adding this slice. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-09 |
| This slice document has no broken links. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/artifact-manifest-promotion-intake-slice.md` | passed, 2026-07-09 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `chat-gateway` owns CLI evidence intake generation. | satisfied |
| Contract impact is explicit. | Adds an evidence runner only; no product/runtime contract changes. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules prevent route, runtime policy, artifact package, and public payload drift. | satisfied |
| Compatibility path exists. | Existing CLI evidence remains valid; the runner emits a separate draft. | satisfied |
| Validation matches scope. | Focused runner tests, chat-gateway typecheck/build, validator cross-check, packet checker, and link check passed. | satisfied |
| Patch regression need is decided. | Required only after a material and behavior target are selected. | satisfied |
| Current state is synchronized. | README, current-state, and feature addition plan link this packet. | satisfied |
| Guardrails are preserved. | No public contract, lifecycle root, A2A execution, hard gate, tool grant, hook loading, or driver behavior is introduced. | satisfied |

## Next Action

Keep artifact behavior promotion in evidence mode.

Use this runner after CLI evidence exists for a selected artifact material. If the material is present, answer the targeted behavior question before opening feature code. If it is absent, reject or defer the promotion until evidence names a material.
