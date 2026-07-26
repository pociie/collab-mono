# Artifact Component Projection Slice

## Purpose

This slice executes the recommended next action from the Harness Loop Phase Module Feature Addition Plan.

Goal:

```text
Map artifact mechanics to module-owned responsibility before adding runtime behavior.
```

This is a `projection_only` / `support_only` slice. It does not add public socket payloads, persisted lifecycle roots, A2A execution, hard gates, or hidden runtime commands.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `artifact_component_projection` |
| `ownerModule` | `agent-runtime` |
| `supportLane` | `harness-phase-contract / harness-engineering` and `resources/artifacts` |
| `relatedModules` | `conversation`, `chat-gateway` |
| `acceptedBaseline` | [Harness Loop Phase Module Feature Addition Plan](./harness-loop-phase-module-feature-addition-plan.md), [Loop Phase Module Extension Reference](./loop-phase-module-extension-reference.md), [Loop Registry Binding Reference](./loop-registry-binding-reference.md) |
| `capabilityGap` | Artifact mechanics exist across vocabulary, examples, control-plane expectations, runtime artifact readiness, and runtime phase snapshots, but the module responsibility split needs one executable planning packet. |
| `contractChange` | No code contract change in this slice. Record responsibility mapping and validation evidence. |
| `nonOwnerRules` | Conversation owns route artifact meaning; chat-gateway mediates prompt-run readiness/projection; resources remain report-only; agent-runtime owns any future runtime policy. |
| `compatibilityPath` | Current callers remain unchanged. Future promotion must start with read-model projection, focused regression, and feature/patch gate. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `report_only` |
| `patchEvidenceDependency` | Not required before this packet; execution evidence is required only if a future slice promotes report-only artifact material into runtime decisions. |
| `validationCommands` | Focused agent-runtime, chat-gateway, conversation tests, artifact JSON validation, and link check. |
| `regressionHandoff` | Not applicable for this packet. Future runtime behavior promotion must return to patch/scenario regression. |

## Classification

| Classification | Decision |
|---|---|
| `module_feature_slice` | rejected for this slice; no module contract change is selected. |
| `projection_only` | selected for module-owned evidence mapping. |
| `support_only` | selected for vocabulary/example/artifact package material. |
| `needs_patch_evidence` | not selected; no behavior gap is being claimed. |
| `public_contract_change` | rejected; no socket or public payload shape change is allowed. |
| `runtime_lifecycle_hardening` | rejected; report-only artifact material must not become a hard gate here. |

## Module Responsibility Map

| Artifact Mechanic | Owner | Current Evidence | Boundary Rule |
|---|---|---|---|
| Artifact binding vocabulary and allowed fitness statuses | `harness-phase-contract / harness-engineering` | `artifacts/loop-architecture/package/harness-phase-contract/vocabularies/phase-artifact-integration-vocabulary.json` | Vocabulary is report-only and cannot create runtime behavior by itself. |
| Reusable package, skill, hook, and checker references | `resources/artifacts` plus support lane | `apps/components/core-domain/agent-runtime/test/fixtures/harness/runtime-preparation-artifact-integration-example.json` | Package references are evidence refs, not executable commands. |
| Runtime phase artifact binding snapshot | `agent-runtime` | `AgentRuntimePhaseArtifactBinding`, `AgentRuntimePhaseArtifactIntegrationSnapshot`, `projectAgentRuntimePhaseArtifactIntegrationSnapshot` | Runtime owns phase artifact interpretation as report-only preparation evidence. |
| Runtime phase requirement aggregation | `agent-runtime` | `projectAgentRuntimePhaseRequirementSnapshot` includes `artifactBindings` and decision escalation for advisory or missing evidence. | Advisory artifact status may produce `review_required`, not a hidden hard gate. |
| Runtime artifact bundle readiness for prompt runs | `chat-gateway` application workflow over runtime ports | `PromptRunRuntimeArtifactReadiness` reads approved bundles and approval pins, then settles team settings. | Gateway mediates readiness but does not own artifact package semantics. |
| Runtime artifact overlay/settlement | `chat-gateway` prompt-run domain | `PromptRunRuntimeArtifactSettlement` applies approved artifact overrides and emits diagnostics. | Settlement is bounded to prompt-run runtime material and must not choose route meaning. |
| Route-level artifact expectations | `conversation` | `composeWorkflowControlPlane` emits `artifactExpectations`; route workflow projection exposes `artifact_expectation`. | Conversation owns user-facing artifact expectation meaning, not runtime package loading. |
| Coordination artifact evidence | `conversation` | `projectConversationCoordinationEvidence` records `artifactExpectationCount` and resume refs. | Coordination evidence can resume conversation work but cannot grant runtime tool access. |
| Gateway route publication of artifact expectations | `chat-gateway` | Prompt-run route workflow expectation mirrors conversation output contract kinds. | Gateway preserves and projects route meaning; it does not recalculate artifact semantics. |

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not load artifact packages, approve MCP descriptors, select concrete runtime skills/tools, or mutate runtime settings. |
| `chat-gateway` | Must not recalculate route artifact meaning, execute artifact package refs, or change public socket payloads for artifact data without `public_contract_gate`. |
| `agent-runtime` | Must not own user-facing coordination settlement or socket publication. |
| `harness-phase-contract / harness-engineering` | Must not become hidden runtime policy. |
| `resources/artifacts` | Must not be treated as executable runtime commands without module-owned projection and policy. |

## Compatibility Path

Current callers remain compatible because this slice records responsibility only.

Future code slices should follow this path:

1. Keep vocabulary/examples as report-only evidence.
2. Add or update module read-model projection first.
3. Add focused regression for the owner module.
4. Promote to runtime behavior only through `feature_contract_gate`.
5. Use patch scenario regression if execution behavior changes.

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Agent runtime artifact integration remains report-only and clone-safe. | `npm --prefix core-domain/agent-runtime test -- phase-artifact-integration-snapshot.test.ts phase-requirement-snapshot.test.ts` | passed, 2 files / 5 tests |
| Chat gateway runtime artifact readiness still settles approved bundles without owning route meaning. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-runtime-artifact-readiness.test.ts prompt-run-routing-material-readiness.test.ts` | passed, 2 files / 2 tests |
| Conversation still owns route/control-plane artifact expectation evidence. | `npm --prefix core-domain/conversation test -- route-control-plane-domain-policy.test.ts coordination-evidence-read-model.test.ts route-execution-expectation-read-model.test.ts` | passed, 3 files / 14 tests |
| Artifact vocabulary and examples are valid JSON. | `python3 -m json.tool ...` for artifact vocabulary and three artifact integration examples | passed |
| This slice document has no broken links. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/artifact-component-projection-slice.md` | passed, 0 issues / 0 warnings |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `ownerModule` is `agent-runtime`; support lane is `harness-phase-contract / harness-engineering` and `resources/artifacts`. | satisfied |
| Contract impact is explicit. | `contractChange` is none; `runtimeBehaviorImpact` is `report_only`. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules are recorded for all involved modules. | satisfied |
| Compatibility path exists. | Five-step compatibility path is recorded above. | satisfied |
| Validation matches scope. | Focused module tests, JSON validation, and document link check passed. | satisfied |
| Patch regression need is decided. | Not applicable for this packet; future behavior promotion must return to patch/scenario regression. | satisfied |
| Current state is synchronized. | This slice document records status and next action; README and the feature addition plan link the accepted packet. | satisfied |
| Guardrails are preserved. | No public contract, persisted lifecycle, A2A behavior, or hard gate is selected. | satisfied |

## Next Action

Use this packet as the accepted responsibility baseline for future artifact-related harness feature additions.

Future work may open a code slice only when it records which artifact material is being promoted, which module owns the contract, and whether patch/scenario evidence is required.
