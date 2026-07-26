# Artifact Policy Manifest Diagnostic Slice

## Purpose

This slice promotes the safe P2 TypeScript handoff from [Artifact Component Promotion Follow-Up](./artifact-component-promotion-follow-up.md).

Goal:

```text
Expose approved artifact policy presence in agent-runtime runtime manifests without applying the policy as runtime behavior.
```

`FileRuntimeArtifactReader` already collects artifact policy snapshots from `.collab.artifact` and attaches them to approved agent entries. Gateway runtime preparation passes the claimed agent into `agent-runtime`, and `agent-runtime` already projects skill, MCP, assistant hook, and init script material into the runtime manifest.

Before this slice, artifact policy snapshots were collected but invisible in the runtime manifest. That made it hard to diagnose whether context, tool, or handoff policy material came from an approved artifact package.

This slice adds manifest-level diagnostic visibility only. It does not change tool grants, hook loading, context loading, handoff behavior, public socket payloads, lifecycle roots, or hard gates.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `artifact_policy_manifest_diagnostic` |
| `ownerModule` | `agent-runtime` with `chat-gateway` handoff preservation |
| `acceptedBaseline` | [Artifact Component Promotion Follow-Up](./artifact-component-promotion-follow-up.md), [Artifact Component Projection Slice](./artifact-component-projection-slice.md), [Harness Loop Phase Module Feature Addition Plan](./harness-loop-phase-module-feature-addition-plan.md) |
| `capabilityGap` | Approved artifact policy snapshots could be collected and carried on selected agents, but runtime manifests did not expose policy presence for diagnostics. |
| `contractChange` | Add optional `policies` to `ChatRuntimeManifestAgent` input and optional `artifactPolicies` key summary to `ChatRuntimeManifestSnapshot`; preserve gateway claimed-agent policies when building runtime preparation input. |
| `nonOwnerRules` | `chat-gateway` preserves approved agent policy material but does not interpret it; `agent-runtime` exposes policy keys diagnostically but does not apply behavior; `conversation` does not own artifact policy. |
| `compatibilityPath` | Policy diagnostic fields are optional. Existing agents without policies produce the same manifest shape except for absent `artifactPolicies`. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `report_only` |
| `patchEvidenceDependency` | Not required for manifest diagnostics. Required before artifact policies alter runtime preparation, tool grants, hook loading, or driver behavior. |
| `validationCommands` | Focused agent-runtime manifest tests, gateway runtime preparation request test, package typechecks, and harness document checks. |
| `regressionHandoff` | Future patch evidence must prove behavior drift before artifact policies become runtime behavior. |

## Classification

| Classification | Decision |
|---|---|
| `module_feature_slice` | selected; `agent-runtime` changes runtime manifest diagnostic contract and `chat-gateway` preserves the source material. |
| `projection_only` | selected; policy material is summarized as diagnostic key presence. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle root, hard gate, rollback, or A2A execution is introduced. |
| `public_contract_change` | rejected; no socket/public payload expansion. |
| `patch_owned_drift` | not selected; this is a local diagnostic visibility gap. |

## Changed Artifacts

| Artifact | Change |
|---|---|
| `ChatRuntimeManifestAgent` | Accepts optional `policies` with `context`, `tools`, and `handoff` policy records. |
| `ChatRuntimeManifestSnapshot` | Adds optional `artifactPolicies` with source and sorted context/tool/handoff policy keys. |
| `createChatRuntimeManifestSnapshot` | Projects policy key presence without copying raw policy values or applying behavior. |
| `runtimeExecutionPreparationInput` | Preserves claimed agent policies from gateway handoff into agent-runtime input. |
| `PromptRunTraceIntent` and runtime trace unions | Accept `phase_requirement` trace kind from the P1 runtime trace projection handoff. |
| Focused tests | Cover manifest policy diagnostics and gateway preservation of claimed agent policies. |

## Acceptance Scenario

Given:

- `.collab.artifact` supplies an approved personal agent with context, tools, and handoff policy snapshots;
- gateway selects that agent as the runtime claim;
- runtime preparation builds an agent-runtime manifest.

Then:

- gateway preserves the agent policy snapshot on `RuntimeExecutionPreparationInput.agent`;
- `ChatRuntimeManifestSnapshot.artifactPolicies` reports the source and sorted top-level policy keys;
- raw policy values are not used to change tool grants, context loading, handoff behavior, or driver execution;
- agents without policies continue to omit `artifactPolicies`.

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not interpret artifact policy as route meaning or coordination settlement. |
| `chat-gateway` | Must not apply artifact policy to public payloads, route selection, tool grants, or runtime behavior. |
| `agent-runtime` | Must not enforce artifact policy keys as runtime behavior without a later evidence-backed runtime policy slice. |
| `harness-phase-contract / harness-engineering` | Must not turn policy vocabulary into hidden runtime rules. |
| `resources/artifacts` | Must remain package material until a TypeScript owner projection or policy accepts behavior. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Agent-runtime manifest projects artifact policy diagnostics and existing manifest asset behavior remains valid. | `npm --prefix core-domain/agent-runtime test -- chat-runtime-context.test.ts runtime-agent-manifest-assets.test.ts` | passed, 2026-07-09 |
| Gateway runtime preparation preserves claimed agent policy material and runtime trace projection still accepts preparation traces. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- runtime-execution-preparation-request.test.ts prompt-run-runtime-preparation-projection.test.ts prompt-run-runtime-preparation-settlement.test.ts` | passed, 2026-07-09 |
| Agent-runtime type surface remains valid. | `npm --prefix core-domain/agent-runtime run typecheck` | passed, 2026-07-09 |
| Agent-runtime build updates package boundary types consumed by chat-gateway. | `npm --prefix core-domain/agent-runtime run build` | passed, 2026-07-09 |
| Chat-gateway type surface remains valid. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | passed, 2026-07-09 |
| Harness packet shape remains synchronized. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-09 |
| Harness planning links remain valid. | `for f in docs/plan/harness/*.md; do python3 artifacts/loop-architecture/scripts/check_loop_links.py "$f" || exit 1; done` | passed, 2026-07-09 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `agent-runtime` owns manifest diagnostic projection; `chat-gateway` only preserves the selected agent material. | satisfied |
| Contract impact is explicit. | Optional diagnostic key summary only; no runtime policy enforcement. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules prevent route, public payload, support, or artifact package behavior drift. | satisfied |
| Compatibility path exists. | Optional fields keep existing callers and agents without policy snapshots valid. | satisfied |
| Validation matches scope. | Focused manifest/request tests and typechecks passed on 2026-07-09. | satisfied |
| Patch regression need is decided. | Required only before policy keys affect runtime behavior. | satisfied |
| Current state is synchronized. | README, feature addition plan, current-state, and artifact promotion follow-up link this slice. | satisfied |
| Guardrails are preserved. | No public contract, lifecycle root, A2A execution, hard gate, tool grant, hook loading, or driver behavior is introduced. | satisfied |

## Next Action

Keep artifact policy behavior enforcement in evidence mode.

The next artifact promotion can open only after a named material and behavior target are selected, such as tool grant policy, hook loading policy, runtime preparation policy, or driver-facing behavior with patch evidence.
