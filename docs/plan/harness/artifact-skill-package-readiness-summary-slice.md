# Artifact Skill Package Readiness Summary Slice

## Purpose

Open one bounded P2 `artifact readiness` target for observed `skill_packages` material.

Goal:

```text
Let chat-gateway report approved skill package material as internal prompt-run artifact readiness without granting tools, executing hooks, changing runtime policy, changing route meaning, or exposing public payload.
```

This slice is narrower than runtime policy, selected-agent grants, assistant hook execution, routing projection behavior, lifecycle/A2A, or public payload changes. It records readiness-only artifact material on the `chat-gateway` prompt-run runtime material flow.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `artifact_skill_package_readiness_summary` |
| `ownerModule` | `chat-gateway` |
| `acceptedBaseline` | [Artifact Component Behavior Target Decision Follow-Up](./artifact-component-behavior-target-decision-follow-up.md), [Artifact Component Behavior Target Evidence Task](./artifact-component-behavior-target-evidence-task.md), [Artifact Component Promotion Follow-Up](./artifact-component-promotion-follow-up.md), [Harness Loop Phase Module Current State](./harness-loop-phase-module-current-state.md) |
| `capabilityGap` | `skill_packages` material was observed in CLI runtime manifest evidence and preserved through planning/diagnostic paths, but `PromptRunRuntimeMaterialReadiness` did not expose an internal readiness summary for approved skill package material. |
| `contractChange` | Add `PromptRunRuntimeMaterialReadinessSnapshot.artifactReadinessSummary` with safe counts and readiness status, and preserve it through `PromptRunRouteCollaborationReadiness`. |
| `nonOwnerRules` | `agent-runtime` grants, hooks, runtime policy, driver trace behavior, lifecycle, and A2A remain closed. `conversation` remains route-meaning owner. Public socket payload shape remains unchanged. |
| `compatibilityPath` | The summary is internal and count-only. Existing routing context, runtime artifact settlement, manifest diagnostics, route meaning, grants, hooks, and public events remain compatible. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `runtime_preparation` |
| `patchEvidenceDependency` | Existing material-present CLI evidence plus source inspection proved the readiness gap. No patch evidence is required because the change is an internal readiness summary covered by focused unit tests. |
| `validationCommands` | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-runtime-material-readiness.test.ts prompt-run-route-collaboration-readiness.test.ts`; historical gate validation: `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/artifact-component-artifact-readiness-filled/promotion-intake.json --plan-dir docs/plan/harness --format json` passed while P2 was `ready_for_intake`; packet/link checks. |
| `regressionHandoff` | Future P2 work for grants, hooks, runtime policy, routing projection behavior, lifecycle/A2A, or public payload must open a separate selected target and must not reuse this readiness summary as permission. |

## Classification

| Classification | Decision |
|---|---|
| `module_feature_slice` | selected; `chat-gateway` changes internal prompt-run readiness output. |
| `projection_only` | selected; summary is count/status readiness material only. |
| `needs_patch_evidence` | rejected; source evidence and focused tests bind the internal readiness behavior. |
| `public_contract_change` | rejected; no socket/public payload change. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle root, A2A execution, rollback, or stop condition is introduced. |
| `support_only` | rejected; this is a TypeScript module-owned feature slice. |

## Changed Artifacts

| Artifact | Change |
|---|---|
| `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/runtime/prompt-run-runtime-material-readiness.ts` | Adds `PromptRunRuntimeArtifactReadinessSummary`, computes safe skill package, MCP snapshot, and assistant hook counts from the approved artifact bundle, and exposes `artifactReadinessSummary` on runtime material readiness. |
| `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/route/prompt-run-route-collaboration-readiness.ts` | Preserves `artifactReadinessSummary` through the route collaboration handoff. |
| `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/runtime/prompt-run-runtime-material-readiness.test.ts` | Verifies skill package material produces `skill_package_material_observed` readiness summary with count-only fields. |
| `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/route/prompt-run-route-collaboration-readiness.test.ts` | Verifies route collaboration preserves the internal readiness summary. |

## Acceptance Scenario

```text
Given a prompt-run workspace has approved artifact skill package material,
when chat-gateway prepares runtime material,
then artifact readiness reports `skill_package_material_observed` with safe counts,
and route collaboration preserves that internal readiness summary,
without changing runtime policy, grants, hooks, route meaning, lifecycle/A2A, or public payload.
```

## Filled Intake

| Field | Value |
|---|---|
| `intakeDraft` | `tmp/harness/artifact-component-artifact-readiness-filled/promotion-intake.json` |
| `readinessGap` | Approved `skill_packages` material is observed and preserved, but `PromptRunRuntimeMaterialReadiness` cannot report it as an internal artifact readiness result. |
| `consumerFlow` | `PromptRunRuntimeMaterialReadiness` -> `PromptRunRouteCollaborationReadiness` readiness handoff. |
| `changedArtifact` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/runtime/prompt-run-runtime-material-readiness.ts` |
| `conflictRule` | Runtime policy wins over readiness; selected target gate wins over material presence; team/canonical package wins over personal overlay; `conversation` owns route expectations; plan wording is not permission. |
| `acceptanceScenario` | Approved `skill_packages` produce `skill_package_material_observed` readiness counts and route collaboration preserves the internal summary without policy, permission, extension execution, route-meaning, lifecycle/A2A, or public payload changes. |
| `validationCommands` | Focused `chat-gateway` readiness tests, promotion-intake validation, typecheck, packet check, and link check. |

## Boundary Decision

| Boundary | Decision |
|---|---|
| Artifact readiness | Selected. `skillPackages` readiness is represented as internal status plus counts. |
| Runtime policy | Not changed. Summary cannot enforce policy. |
| Grants | Not changed. Summary cannot approve or deny tools. |
| Hooks | Not changed. Hook trigger/path material stays count-only. |
| Route meaning | Not changed. `conversation` remains the owner. |
| Public payload | Not changed. Summary is not added to socket payloads. |
| Lifecycle/A2A | Not changed. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Runtime material readiness summarizes approved skill package material. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-runtime-material-readiness.test.ts prompt-run-route-collaboration-readiness.test.ts` | passed, 2026-07-11 |
| Chat-gateway TypeScript surface remains valid. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | passed, 2026-07-11 |
| Filled intake validates with one selected `artifact readiness` target. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/artifact-component-artifact-readiness-filled/promotion-intake.json --plan-dir docs/plan/harness --format json` | passed while P2 was `ready_for_intake`, 2026-07-11; current live board is closed after completion |
| Harness packet shape remains synchronized. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-11 |
| Harness planning links remain valid. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/artifact-skill-package-readiness-summary-slice.md` | passed, 2026-07-11 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `chat-gateway` owns prompt-run runtime material readiness. | satisfied |
| Changed artifact is named. | Runtime material readiness and route collaboration readiness artifacts are named. | satisfied |
| Execution flow is bound. | Approved artifact bundle -> `artifactReadinessSummary` -> route collaboration handoff. | satisfied |
| Runtime/public impact is explicit. | Runtime preparation readiness summary only; public impact none. | satisfied |
| Wrong-owner risk is addressed. | Grants, hooks, runtime policy, route meaning, lifecycle/A2A, and public payload remain closed. | satisfied |
| Validation matches behavior. | Focused chat-gateway tests and validator pass. | satisfied |

## Next Action

Keep stronger P2 targets gated.

This slice closes only the `artifact readiness` target for internal skill package readiness summary. It does not open runtime preparation policy, selected-agent grants, assistant hook execution, routing projection behavior, lifecycle/A2A, driver ref exposure, or public payload changes.
