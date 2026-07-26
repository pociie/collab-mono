# Runtime Phase Requirement Handoff Preservation Slice

## Purpose

Preserve already-owned `agent-runtime` phase requirement material when `chat-gateway` builds a runtime preparation handoff.

The P1 evidence loop showed a structural reason why local CLI evidence keeps reporting `phaseRequirementTraceSummary.observedCount = 0`: `agent-runtime` already accepts optional report-only `phaseRequirements`, but the `chat-gateway` runtime preparation request did not carry that optional material through `runtimeExecutionPreparationInput`.

This slice does not make `chat-gateway` construct phase requirements. It only preserves caller-provided, runtime-owned `AgentRuntimePhaseRequirementSnapshot` material so the accepted report-only trace projection can be exercised by a real handoff path.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `runtime_phase_requirement_handoff_preservation` |
| `ownerModule` | `chat-gateway` |
| `acceptedBaseline` | [Runtime Phase Requirement Trace Projection Slice](./runtime-phase-requirement-trace-projection-slice.md), [Runtime Phase Requirement CLI Evidence Summary Slice](./runtime-phase-requirement-cli-evidence-summary-slice.md), [Runtime Phase Requirement Consumption Follow-Up](./runtime-phase-requirement-consumption-follow-up.md) |
| `capabilityGap` | `agent-runtime` accepted optional report-only phase requirement snapshots, but the gateway handoff request dropped that material before calling `PrepareRuntimeExecution`. |
| `contractChange` | Add optional `phaseRequirements` preservation to `PromptRunRuntimePreparationInput` and `RuntimePreparationRequest`, then forward it into `RuntimeExecutionPreparationInput`. |
| `nonOwnerRules` | `chat-gateway` may preserve runtime-owned snapshots but must not construct, reinterpret, gate, publish, or mutate phase requirement decisions. |
| `compatibilityPath` | The field is optional. Existing callers continue to omit it and produce the same runtime preparation handoff. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `report_only` |
| `patchEvidenceDependency` | Not required for preservation of an accepted optional input. Still required before phase requirements affect manifest assembly, guardrails, confidence, driver behavior, lifecycle, or hard gates. |
| `validationCommands` | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-runtime-preparation.test.ts runtime-execution-preparation-request.test.ts`; `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck`; packet checker and link checks. |
| `regressionHandoff` | Future P1 evidence can pass runtime-owned phase requirements through the gateway handoff and then use CLI `phaseRequirementTraceSummary`; direct behavior promotion still needs a runtime output gap. |

## Classification

| Classification | Decision |
|---|---|
| `module_feature_slice` | selected; `chat-gateway` changes a TypeScript handoff contract. |
| `projection_only` | selected; the material remains report-only and is forwarded without interpretation. |
| `needs_patch_evidence` | selected for any future direct consumption beyond trace visibility. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle root, hard gate, or A2A execution is introduced. |
| `public_contract_change` | rejected; no socket or public payload shape changes. |

## Changed TypeScript Artifacts

| Artifact | Change |
|---|---|
| `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/runtime/prompt-run-runtime-preparation.ts` | Adds optional `phaseRequirements` to the prompt-run runtime preparation input and forwards it into manifest preparation. |
| `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/runtime/prompt-run-runtime-preparation.test.ts` | Verifies the prompt-run runtime preparation entry point preserves runtime-owned phase requirement snapshots. |
| `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/runtime-manifest/runtime-execution-preparation-request.ts` | Adds optional `phaseRequirements` to the gateway runtime preparation request and forwards it to `RuntimeExecutionPreparationInput`. |
| `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/runtime-manifest/runtime-execution-preparation-request.test.ts` | Verifies runtime-owned phase requirement snapshots are preserved without gateway construction or behavior promotion. |

## Acceptance Scenario

Given:

- an upstream caller already has an `AgentRuntimePhaseRequirementSnapshot`;
- `chat-gateway` prepares a runtime manifest for a sub-agent run;
- the snapshot is report-only phase requirement material.

Then:

- `runtimeExecutionPreparationInput` forwards `phaseRequirements` to `PrepareRuntimeExecution`;
- existing callers that omit the field behave as before;
- no prompt request, public socket payload, manifest policy, guardrail, confidence, driver behavior, lifecycle root, or hard gate changes.

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not construct runtime phase requirement snapshots for this handoff. |
| `chat-gateway` | Must not create, reinterpret, publish, or gate on phase requirement decisions. |
| `agent-runtime` | Remains the owner of phase requirement read models and any future runtime behavior decision. |
| patch/support tooling | Must not treat preserved phase requirements as direct behavior promotion evidence. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Prompt-run and manifest-preparation handoff paths preserve runtime-owned phase requirement snapshots and keep omission compatibility. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-runtime-preparation.test.ts runtime-execution-preparation-request.test.ts` | passed, 2026-07-09 |
| Chat gateway TypeScript surface remains valid. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | passed, 2026-07-09 |
| Harness packet shape remains synchronized after adding this slice. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-09 |
| This slice document has no broken links. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/runtime-phase-requirement-handoff-preservation-slice.md` | passed, 2026-07-09 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `chat-gateway` owns the runtime preparation handoff request. | satisfied |
| Contract impact is explicit. | Optional handoff preservation only; no public or driver contract change. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules prevent gateway construction or runtime gating. | satisfied |
| Compatibility path exists. | The field is optional and existing omitted-field callers are covered by the focused test. | satisfied |
| Validation matches scope. | Focused handoff test and typecheck cover the changed TypeScript artifact. | satisfied |
| Patch regression need is decided. | Future direct behavior still requires P1 runtime output gap evidence. | satisfied |
| Current state is synchronized. | README, current-state, and feature addition plan link this packet. | satisfied |
| Guardrails are preserved. | No public contract, lifecycle root, A2A execution, hard gate, manifest mutation, or driver behavior is introduced. | satisfied |

## Next Action

Use this handoff only to preserve runtime-owned phase requirement evidence for future P1 capture.

Do not promote direct `PrepareRuntimeExecution` behavior until the generated CLI evidence and intake identify a concrete runtime output gap, changed `agent-runtime` artifact, acceptance scenario, runtime/public impact, and focused validation.
