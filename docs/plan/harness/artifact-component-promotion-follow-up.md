# Artifact Component Promotion Follow-Up

## Purpose

This follow-up packet executes the P2 priority item from the Remaining Feature Promotion Decision Follow-Up.

Goal:

```text
Decide whether artifact component material has enough evidence to move beyond report-only projection into a TypeScript runtime behavior slice.
```

This packet starts with local evidence inspection. It does not promote `harness-phase-contract / harness-engineering` vocabulary, `resources/artifacts` package refs, skill packages, assistant hooks, MCP descriptors, or policy files into runtime behavior by itself.

The safe policy diagnostic handoff is implemented in [Artifact Policy Manifest Diagnostic Slice](./artifact-policy-manifest-diagnostic-slice.md), CLI patch evidence visibility is implemented in [Artifact Manifest CLI Evidence Summary Slice](./artifact-manifest-cli-evidence-summary-slice.md), selected material presence/absence can generate a promotion-intake draft through [Artifact Manifest Promotion Intake Slice](./artifact-manifest-promotion-intake-slice.md), and the first `skill_packages` continuity handoff is implemented in [Artifact Skill Package Dynamic Workflow Continuity Slice](./artifact-skill-package-dynamic-workflow-continuity-slice.md). Selected-agent grant narrowing, count-only diagnostics, canonical planning evidence, advisory runtime preparation conditions, structured policy input, review-required package decisions, and internal gateway artifact readiness are now completed bounded targets. Stronger runtime policy, hook loading boundary, routing mediation, ref-valued diagnostics, lifecycle/A2A, public payload, and new artifact-readiness scenarios remain evidence-gated. Selected `agent.skillRefs` already have an existing runtime capability load/grant-source path, so future grant changes must be explicit policy work rather than an inference from candidate continuity.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `artifact_component_promotion` |
| `ownerModule` | `agent-runtime` plus `chat-gateway` mediation evidence |
| `supportLane` | `harness-phase-contract / harness-engineering` and `resources/artifacts` |
| `relatedModules` | `conversation`, `chat-gateway` |
| `acceptedBaseline` | [Artifact Component Projection Slice](./artifact-component-projection-slice.md), [Harness Next Feature Evidence Review](./harness-next-feature-evidence-review.md), [Remaining Feature Promotion Decision Follow-Up](./remaining-feature-promotion-decision-follow-up.md) |
| `capabilityGap` | Artifact material is collected and projected, but no named artifact material has been accepted to change runtime behavior beyond approved bundle routing context and artifact override diagnostics. |
| `contractChange` | None in this follow-up packet. The accepted report-only policy diagnostic contract change is recorded in [Artifact Policy Manifest Diagnostic Slice](./artifact-policy-manifest-diagnostic-slice.md), CLI evidence summary projection is recorded in [Artifact Manifest CLI Evidence Summary Slice](./artifact-manifest-cli-evidence-summary-slice.md), evidence-to-intake drafting is recorded in [Artifact Manifest Promotion Intake Slice](./artifact-manifest-promotion-intake-slice.md), and `skill_packages` planning/capability continuity is recorded in [Artifact Skill Package Dynamic Workflow Continuity Slice](./artifact-skill-package-dynamic-workflow-continuity-slice.md). |
| `nonOwnerRules` | `chat-gateway` may mediate approved artifact bundles for prompt-run readiness; `agent-runtime` owns future runtime policy; `conversation` owns route artifact meaning; resources remain report-only evidence. |
| `compatibilityPath` | Keep current approved bundle routing behavior unchanged. Future promotion must name one artifact material, one TypeScript owner, one execution flow, and one focused behavior test. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `report_only` |
| `patchEvidenceDependency` | Required before code if the promoted material changes runtime readiness, driver-facing diagnostics, or artifact package behavior. |
| `validationCommands` | Harness packet checker and harness document link checks. Product tests are not added because no product behavior changes in this packet. |
| `regressionHandoff` | Future runtime behavior promotion must record a patch or focused regression scenario for the selected artifact material. |

## Classification

| Classification | Decision |
|---|---|
| `needs_patch_evidence` | selected; no named artifact material and acceptance scenario are sufficient for implementation. |
| `support_only` | selected for this decision packet. |
| `projection_only` | selected for current artifact read-model and diagnostic evidence. |
| `module_feature_slice` | selected only for the report-only policy manifest diagnostic in [Artifact Policy Manifest Diagnostic Slice](./artifact-policy-manifest-diagnostic-slice.md); behavior promotion remains rejected. |
| `public_contract_change` | rejected; no public socket payload shape is changed. |
| `runtime_lifecycle_hardening` | rejected; artifact material must not become a hard gate here. |

## P2 Priority Inspection

This item is second in the priority order because artifact promotion can affect runtime readiness, but it has more ambiguous ownership than P1 unless one artifact material is named.

| Anchor | Local Finding | Consequence |
|---|---|---|
| `PromptRunRuntimeArtifactReadiness` | Reads an artifact bundle and MCP descriptor approval pins, then settles approved bundle material into `teamSettings`. | Approved bundle mediation already exists in `chat-gateway`; do not duplicate it in `agent-runtime`. |
| `PromptRunRuntimeArtifactSettlement` | Applies approved artifact overlays and emits artifact override diagnostic input. | Override diagnostics are a current diagnostic surface, not a general policy execution surface. |
| `PromptRunRoutingMaterialReadiness` | Passes the approved artifact bundle into `PromptRunRoutingContextProjection`. | Routing context is an existing consumer, but only for route selection material. |
| `PromptRunRoutingContextProjection` | Uses artifact entries for available agents and artifact MCP servers for tool capability descriptors. | `entries` and `mcpServers` already influence prompt-run routing context. |
| `RuntimeArtifactBundle` | Carries `skillPackages`, `mcpCapabilitySnapshots`, `assistantHooks`, and `policies` in addition to entries and MCP servers. | Policy key presence is now visible in runtime manifests; behavior enforcement still needs evidence. |
| `FileRuntimeArtifactReader` | Collects skill refs, MCP refs, assistant hook refs, and policy snapshots from `.collab.artifact`. | Policy snapshots can supply diagnostic manifest material, but collection alone does not prove runtime behavior promotion. |
| `createChatRuntimeManifestSnapshot` | Projects selected agent skills, MCP refs, assistant hooks, init scripts, and artifact policy key presence into runtime manifest material. | Manifest diagnostics are implemented without applying artifact policy behavior. |
| `runtimeExecutionPreparationInput` and `DynamicWorkflowMaterializationAgentCandidate` | The claimed agent can carry rich artifact refs into manifest preparation, and gateway dynamic workflow candidates plus `agent-runtime` candidate/capability contracts now preserve optional `skillRefs`, `mcpRefs`, and `assistantHookRefs`. Selected-agent `skillRefs` also flow through runtime capability load planning into `skillLoads` and `skill` grant sources through existing `agent-runtime` assembly. | The P2 contract-continuity slice is implemented as planning/capability evidence only. Do not infer new selected-agent tool grant policy, hook loading boundary, policy enforcement, or driver-facing diagnostics from candidate ref preservation. If grant behavior changes, bind the slice to the selected-agent capability/grant policy path. |
| `runChatPromptCli` harness evidence | Summarizes runtime manifest artifact policy keys and artifact asset counts from emitted manifest events. | Patch evidence can inspect artifact material presence without applying policy, loading hooks, granting tools, or copying raw values. |
| `artifact-manifest-promotion-intake` | Reads CLI evidence for a selected material and emits `ask_user_for_decision` or `reject_or_defer` promotion-intake drafts with selected material policy keys, asset counts, or missing reason preserved as the next decision signal. | `skill_packages` material presence has a validator-accepted `ask_user_for_decision` draft, but material presence is still not behavior approval. |
| `projectAgentRuntimePhaseArtifactIntegrationSnapshot` | Counts accepted, advisory, and missing-evidence artifact bindings as report-only phase evidence. | `agent-runtime` already has report-only artifact integration evidence; promotion still needs behavior target. |
| `conversation` route artifact expectations | Route/control-plane artifact expectations remain user-facing route meaning. | Artifact promotion must not recalculate route meaning from runtime package refs. |

## Candidate TypeScript Handoff If Evidence Appears

Do not open this handoff from the current packet. Use it only after a named artifact material and acceptance scenario are captured.

| Field | Candidate Value |
|---|---|
| `typescriptHandoffTarget` | Implemented for policy diagnostics in `agent-runtime` and CLI evidence projection in `chat-gateway`; future behavior work may target `agent-runtime` runtime policy or `chat-gateway` artifact readiness/routing context mediation. |
| `changedArtifact` | Implemented: `ChatRuntimeManifestAgent`, `ChatRuntimeManifestSnapshot`, `createChatRuntimeManifestSnapshot`, gateway `runtimeExecutionPreparationInput` preservation, CLI `runtimeManifestSummary` artifact evidence, and dynamic workflow/capability continuity through `DynamicWorkflowMaterializationAgentCandidate` and `DynamicWorkflowAgentCapabilityCard`. Future behavior work must name a separate policy, grant, hook, diagnostic, or driver artifact. |
| `moduleExecutionFlowBinding` | Implemented: `runtime preparation -> manifest diagnostic -> CLI patch evidence summary -> promotion intake draft`, selected-agent capability load/grant-source observation, selected-agent grant narrowing, planning/capability ref continuity, canonical planning evidence, advisory runtime preparation readiness conditions, structured runtime preparation policy input, review-required package decisions, count-only diagnostics, and internal artifact-readiness summary. Future behavior work may bind to a new artifact-readiness scenario, routing-context mediation, stronger runtime policy beyond review-required package decisions, hook loading boundary, or ref-valued diagnostics. |
| `runtimeImpact` | Start as `report_only`; promote to `runtime_preparation` only after selected artifact material has an accepted policy boundary. |
| `publicSurfaceImpact` | `none` unless the selected material must leave diagnostic trace internals and become public socket payload, which requires `public_contract_gate`. |
| `typescriptTestScope` | Focused TypeScript tests around the selected owner artifact only. Do not add tests for unchanged artifact collection or unchanged routing context. |

## Promotion Candidates Not Yet Selected

| Artifact Material | Current Status | Missing Decision |
|---|---|---|
| `entries` | Already influence prompt-run routing context through approved artifact bundle overlay. | Need evidence only if route/routing behavior is insufficient today. |
| `mcpServers` capability snapshots | Already produce runtime-artifact tool capability descriptors in routing context. | Need policy decision if capability snapshots should affect runtime tool grants beyond routing context. |
| `skillPackages` | Collected by file artifact reader, attached to runtime artifact bundle, observed in CLI material-present evidence, preserved through dynamic workflow/capability continuity, and available on selected agents for the existing runtime capability load/grant-source path. | Need named skill package and target runtime behavior before any promotion beyond continuity. Grant changes require an `agent-runtime` policy decision against the selected-agent capability/grant path. |
| `assistantHooks` | Collected by file artifact reader and also represented on agent entries. | Need accepted hook timing/policy before promotion into runtime preparation or driver-facing diagnostics. |
| `policies` | Collected from artifact policy files, preserved on selected agents, and projected as runtime manifest diagnostic key presence. | Need owner policy boundary and conflict rule before changing runtime behavior. |
| `harness-phase-contract / harness-engineering` vocabulary and examples | Report-only evidence and validation material. | Must not become hidden runtime policy. |
| `resources/artifacts` package refs | Evidence refs and package structure candidates. | Need module-owned projection/policy before runtime use. |

## Additional Information Needed

Before implementation, capture these details from local scenario evidence or a user-provided acceptance scenario:

| Needed Information | Why It Is Needed |
|---|---|
| Named artifact material | `skill_packages` is the current material candidate after local CLI runtime manifest evidence observed `skillPackageRefCount = 1`. |
| Runtime behavior target | Manifest diagnostic, dynamic workflow/capability continuity, selected-agent grant narrowing, canonical planning evidence, advisory runtime preparation readiness conditions, structured runtime preparation policy input, review-required package decisions, count-only diagnostics, and internal artifact-readiness summary are selected and implemented for their current scenarios. Future behavior work must decide whether `skill_packages` changes a new artifact-readiness scenario, routing-context mediation, stronger runtime policy beyond review-required package decisions, hook loading boundary, or ref-valued diagnostics. |
| Advisory-vs-runtime policy | Separates evidence refs from behavior-changing policy. |
| Conflict rule | Defines what happens when artifact material conflicts with team settings, route expectations, or runtime policy. |
| Owner module | Keeps `chat-gateway` mediation, `conversation` route meaning, and `agent-runtime` policy responsibilities separate. |
| Acceptance scenario | Names what fails or cannot be represented today and what should pass after the feature. |
| Focused TypeScript test | Ties tests to changed behavior rather than unchanged artifact collection. |

## Evidence Required For Promotion

A future code slice may open only if at least one of these is captured:

| Evidence | Promotion Signal |
|---|---|
| Approved artifact policy should change runtime preparation manifest or driver-facing diagnostic material. | Open `agent-runtime` policy/projection slice. |
| Approved artifact skill refs must remain visible to dynamic workflow planning/capability material. | Implemented in [Artifact Skill Package Dynamic Workflow Continuity Slice](./artifact-skill-package-dynamic-workflow-continuity-slice.md). |
| Approved artifact skill or assistant hook refs must affect stronger runtime policy beyond review-required package decisions, hook loading, or ref-valued diagnostics. | Open a separate `agent-runtime` policy/projection slice with scenario evidence. Grant behavior must use the selected-agent capability/grant path and must not be inferred from dynamic workflow candidate refs, advisory readiness conditions, structured policy inputs, or review-required package decisions. |
| Approved bundle routing context omits a concrete artifact capability needed for route selection. | Open `chat-gateway` routing-context mediation slice with route-meaning guardrails. |
| Existing approved-bundle behavior diverges between CLI/socket or workspace scenarios. | Open patch evidence before feature code. |
| Public client must consume artifact promotion material. | Run `public_contract_gate` before implementation. |

## Artifact Readiness Promotion Candidate

The selected next P2 continuation narrows `skill_packages` promotion to `artifact readiness`.

This candidate asks whether the `chat-gateway` prompt-run path can determine that approved artifact skill package material is ready enough for the requested workflow. The readiness result may affect gateway-side prompt-run preparation, evidence reporting, or stop/defer behavior. It must not change runtime policy, selected-agent tool grant approval, assistant hook loading, route meaning, lifecycle/A2A behavior, or public socket payloads.

| Field | Required Value |
|---|---|
| `selectedMaterial` | `skill_packages` |
| `behaviorTarget` | `artifact readiness` |
| `ownerModule` | `chat-gateway` |
| `typescriptHandoffTarget` | `apps/components/generic-sub-domain/chat-gateway` |
| `runtimeImpact` | `none` or `runtime_preparation_readiness_only`; no runtime policy enforcement. |
| `publicSurfaceImpact` | `none` |

The filled intake or follow-up slice must name these target-specific fields:

| Required Field | Meaning |
|---|---|
| `readinessGap` | What current gateway readiness cannot determine from observed `skill_packages`. |
| `consumerFlow` | Which prompt-run flow consumes the readiness result: artifact/runtime readiness, preparation readiness, settlement, projection, CLI evidence, or stop/defer handling. |
| `changedArtifact` | One exact `chat-gateway` TypeScript artifact selected from the readiness flow. |
| `conflictRule` | What wins if skill package material conflicts with team settings, route expectations, runtime policy, selected-agent policy, or plan wording. |
| `acceptanceScenario` | One prompt-run scenario where current readiness is insufficient and should produce a clearer stop, defer, or readiness report. |
| `validationCommands` | Focused `chat-gateway` tests plus promotion-intake, packet, and link checks. |

Candidate source anchors include the prompt-run runtime artifact readiness, runtime preparation readiness, settlement, projection, and CLI evidence summary surfaces under `apps/components/generic-sub-domain/chat-gateway`. The final changed artifact must be selected by intake evidence rather than static source inspection alone.

The first filled ask-decision draft is now:

| Field | Value |
|---|---|
| `intakeDraft` | `tmp/harness/artifact-component-artifact-readiness/promotion-intake.json` |
| `promotionDecision` | `ask_user_for_decision` |
| `decisionClassification` | `artifact_readiness_gap_decision_required` |
| `changedArtifact` | `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/runtime/prompt-run-runtime-preparation-readiness.ts` as the current candidate artifact. |
| `remainingGap` | Name the concrete readiness gap and prompt-run consumer flow before opening a `chat-gateway` feature slice. |

This draft validates as decision evidence only. It does not open product code or product tests.

The next executable step is a filled intake, not implementation. Product code can open only after the filled intake names `readinessGap`, `consumerFlow`, `changedArtifact`, `conflictRule`, `acceptanceScenario`, and `validationCommands`, and `harness_promotion_evidence_intake.py validate` accepts it as `open_module_feature_slice`.

Stop if the proposed readiness behavior needs any of these:

- selected-agent tool grant approval or denial;
- assistant hook loading or dispatch timing;
- runtime policy enforcement;
- conversation route meaning changes;
- lifecycle/A2A execution;
- new public socket payload fields;
- more than one changed owner module.

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not load artifact packages, select runtime skills/tools, approve MCP descriptors, or apply artifact policy files. |
| `chat-gateway` | Must not turn artifact package refs into runtime policy or public socket payloads without owner gate. |
| `agent-runtime` | Must not recalculate route artifact meaning or assume unapproved artifact bundle material is executable. |
| `harness-phase-contract / harness-engineering` | Must not make vocabulary statuses behave like runtime policy. |
| `resources/artifacts` | Must not be treated as executable runtime commands without TypeScript owner projection and policy. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Harness packet shape remains synchronized after adding this follow-up. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-09 |
| This follow-up document has no broken links. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/artifact-component-promotion-follow-up.md` | passed, 2026-07-09 |
| Policy diagnostic feature tests pass. | `npm --prefix core-domain/agent-runtime test -- chat-runtime-context.test.ts runtime-agent-manifest-assets.test.ts` and `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- runtime-execution-preparation-request.test.ts prompt-run-runtime-preparation-projection.test.ts prompt-run-runtime-preparation-settlement.test.ts chat-prompt-cli-runner.test.ts` | passed, 2026-07-09 |
| Product behavior enforcement remains unchanged. | Policy material is diagnostic only; product behavior tests are scoped to changed manifest/request projection. | satisfied |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `agent-runtime` owns future runtime policy; `chat-gateway` owns current artifact readiness mediation. | satisfied |
| Contract impact is explicit. | Report-only policy manifest diagnostic is implemented in a dedicated slice; behavior promotion remains rejected here. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules separate route meaning, gateway mediation, runtime policy, and support evidence. | satisfied |
| Compatibility path exists. | Candidate handoff keeps current approved bundle routing behavior unchanged. | satisfied |
| Validation matches scope. | Harness packet and link checks are the correct validation for this decision packet. | satisfied |
| Patch regression need is decided. | Required only if future promotion changes runtime behavior or artifact package behavior. | satisfied |
| Current state is synchronized. | README, current-state, and feature addition plan link this packet. | satisfied |
| Guardrails are preserved. | No public contract, lifecycle root, A2A behavior, product behavior, or hard gate is introduced. | satisfied |

## Next Action

Keep this item in `needs_patch_evidence`.

Use [Artifact Manifest Promotion Intake Slice](./artifact-manifest-promotion-intake-slice.md) and the selected `artifact readiness` target to continue from the validator-ready readiness ask draft at `tmp/harness/artifact-component-artifact-readiness/promotion-intake.json` before opening product code.

Do not open another product implementation slice for artifact behavior until the selected readiness intake records one named artifact material, one owner TypeScript artifact, one readiness gap, one consumer flow, one acceptance scenario, one conflict boundary, one runtime/public impact decision, and focused validation.
