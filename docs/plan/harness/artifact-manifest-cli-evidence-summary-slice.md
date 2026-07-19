# Artifact Manifest CLI Evidence Summary Slice

## Purpose

This slice extends the safe P2 artifact diagnostic path from [Artifact Policy Manifest Diagnostic Slice](./artifact-policy-manifest-diagnostic-slice.md).

Goal:

```text
Make approved artifact policy and asset diagnostics visible in chat-gateway CLI harness evidence without promoting artifact material into runtime behavior.
```

`agent-runtime` runtime manifests can now expose artifact policy key presence and artifact asset refs. Before this slice, `chat-gateway` CLI evidence reduced runtime manifest material to coarse counts and did not preserve the artifact diagnostic keys needed for future P2 evidence review.

This slice adds CLI evidence summary only. It does not apply artifact policy behavior, grant tools, load hooks, change driver behavior, mutate prompt requests, or change public socket payloads.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `artifact_manifest_cli_evidence_summary` |
| `ownerModule` | `chat-gateway` |
| `acceptedBaseline` | [Artifact Component Promotion Follow-Up](./artifact-component-promotion-follow-up.md), [Artifact Policy Manifest Diagnostic Slice](./artifact-policy-manifest-diagnostic-slice.md), [Harness Loop Phase Module Feature Addition Plan](./harness-loop-phase-module-feature-addition-plan.md) |
| `capabilityGap` | Runtime manifests exposed artifact policy diagnostics, but CLI harness evidence did not summarize artifact policy keys or artifact asset provenance/counts for patch review. |
| `contractChange` | Extend `runChatPromptCli` evidence generation so `runtimeManifestSummary` includes `artifactPolicySummary` and `artifactAssetSummary`. No runtime manifest contract, prompt request, public socket payload, or runtime behavior is changed. |
| `nonOwnerRules` | `chat-gateway` may summarize diagnostics from emitted runtime manifest events; `agent-runtime` owns manifest construction and future runtime policy; `conversation` owns route meaning; resources remain report-only evidence. |
| `compatibilityPath` | Existing CLI evidence remains valid with additive summary fields. Missing artifact policy or asset material produces absent or zero-count diagnostics. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | Required before behavior promotion. This slice only improves evidence visibility for future P2 decisions. |
| `validationCommands` | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- chat-prompt-cli-runner.test.ts`; `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck`; harness packet checker and link checks. |
| `regressionHandoff` | Future artifact promotion evidence should use CLI `runtimeManifestSummary.artifactPolicySummary` and `artifactAssetSummary` to decide whether a named material is present before selecting behavior work. |

## Classification

| Classification | Decision |
|---|---|
| `projection_only` | selected; existing runtime manifest diagnostic material is summarized into CLI evidence. |
| `needs_patch_evidence` | selected for any future artifact behavior promotion. |
| `module_feature_slice` | rejected; no runtime behavior or agent-runtime contract changes. |
| `public_contract_change` | rejected; no public socket payload changes. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle root, hard gate, or A2A behavior. |
| `support_only` | rejected as the only classification because this changes a TypeScript chat-gateway evidence projection. |

## Changed TypeScript Artifacts

| Artifact | Role | Scope |
|---|---|---|
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.ts` | Summarizes emitted runtime manifest artifact diagnostics into CLI evidence. | Evidence output only. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.test.ts` | Verifies artifact policy key summaries, artifact asset counts, and redaction of raw policy/instruction material. | Focused evidence regression. |

## Evidence Summary Fields

| Field | Meaning |
|---|---|
| `artifactPolicySummary.source` | Manifest material source, such as `compiled-artifact` or `team-settings`. |
| `artifactPolicySummary.contextPolicyKeys` | Sorted context policy keys only; raw policy values are not copied. |
| `artifactPolicySummary.toolPolicyKeys` | Sorted tool policy keys only; no tool grants are changed. |
| `artifactPolicySummary.handoffPolicyKeys` | Sorted handoff policy keys only; no handoff behavior is changed. |
| `artifactAssetSummary.skillSourceCounts` | Counts skill refs by manifest source. |
| `artifactAssetSummary.assistantHookSourceCounts` | Counts assistant hook refs by manifest source. |
| `artifactAssetSummary.skillPackageRefCount` | Counts skill refs with package refs without copying package paths into summary logic. |
| `artifactAssetSummary.skillDescriptorPathCount` | Counts skill refs with descriptor paths. |
| `artifactAssetSummary.mcpCapabilitySnapshotCount` | Counts MCP refs with capability snapshots. |
| `artifactAssetSummary.assistantHookTriggerCount` | Counts assistant hook refs with triggers. |
| `artifactAssetSummary.assistantHookPathCount` | Counts assistant hook refs with paths. |
| `artifactAssetSummary.initScriptsCount` | Counts init script placeholders already present in the manifest. |

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not infer route meaning from CLI artifact evidence summaries. |
| `chat-gateway` | Must not apply artifact policies, load hooks, grant tools, or change public socket payloads from this evidence summary. |
| `agent-runtime` | Must not treat CLI evidence summaries as runtime policy inputs. |
| `harness-phase-contract / harness-engineering` | Must not turn evidence key presence into a hidden hard gate. |
| `resources/artifacts` | Must not be treated as executable runtime commands from summary fields alone. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| CLI evidence summarizes artifact policy keys and asset counts without copying raw policy or instruction values. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- chat-prompt-cli-runner.test.ts` | passed, 2026-07-09 |
| Chat gateway TypeScript surface remains valid. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | passed, 2026-07-09 |
| Harness packet shape remains synchronized after adding this slice. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-09 |
| This slice document has no broken links. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/artifact-manifest-cli-evidence-summary-slice.md` | passed, 2026-07-09 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `chat-gateway` owns CLI harness evidence projection. | satisfied |
| Contract impact is explicit. | Additive CLI evidence summary only; no runtime manifest contract or behavior change. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules separate route meaning, runtime policy, and support evidence. | satisfied |
| Compatibility path exists. | Existing evidence remains valid; new fields are additive and absent/zero when artifact diagnostics are absent. | satisfied |
| Validation matches scope. | Focused CLI evidence test and typecheck cover the changed TypeScript projection. | satisfied |
| Patch regression need is decided. | Future behavior promotion still requires named material and scenario evidence. | satisfied |
| Current state is synchronized. | README, current-state, feature plan, and artifact follow-up link this slice. | satisfied |
| Guardrails are preserved. | No public contract, lifecycle root, A2A execution, hard gate, tool grant, hook loading, or driver behavior is introduced. | satisfied |

## Next Action

Keep artifact behavior promotion in evidence mode.

Future P2 work can use CLI `artifactPolicySummary` and `artifactAssetSummary` to decide whether a named material is present, but must still record one owner TypeScript artifact, one execution flow, one acceptance scenario, and one runtime/public impact before changing behavior.
