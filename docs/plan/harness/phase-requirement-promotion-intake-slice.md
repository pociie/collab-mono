# Phase Requirement Promotion Intake Slice

## Purpose

This slice extends the P1 phase requirement evidence path from [Runtime Phase Requirement CLI Evidence Summary Slice](./runtime-phase-requirement-cli-evidence-summary-slice.md).

Goal:

```text
Turn CLI phase requirement trace diagnostics into a validator-ready runtime phase requirement promotion intake draft without promoting runtime behavior.
```

`chat-gateway` CLI evidence can summarize emitted `phase_requirement` trace items. Before this slice, a worker still had to manually decide whether the evidence should become a targeted question or be rejected/deferred before direct `PrepareRuntimeExecution` consumption was considered.

This slice adds a TypeScript evidence runner only. It does not alter runtime preparation, manifests, guardrails, confidence decisions, dynamic workflow, driver behavior, lifecycle roots, hard gates, prompt requests, or public socket payloads.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `phase_requirement_promotion_intake` |
| `ownerModule` | `chat-gateway` |
| `acceptedBaseline` | [Runtime Phase Requirement Consumption Follow-Up](./runtime-phase-requirement-consumption-follow-up.md), [Runtime Phase Requirement CLI Evidence Summary Slice](./runtime-phase-requirement-cli-evidence-summary-slice.md), [Harness Promotion Evidence Intake Slice](./harness-promotion-evidence-intake-slice.md) |
| `capabilityGap` | CLI evidence could show phase requirement trace material, but no TypeScript runner converted presence/absence into a validator-ready promotion decision draft. |
| `contractChange` | Add `phase-requirement-promotion-intake.ts` as a report-only TypeScript evidence runner and focused tests. The runner carries observed phase ids, decision counts, trace totals, and additive `decisionClassification` into the generated intake draft so the next targeted question can name the missing runtime output gap. No runtime preparation contract, prompt request, public payload, manifest, guardrail, driver, lifecycle, or hard gate behavior changes. |
| `nonOwnerRules` | `chat-gateway` may inspect CLI evidence and produce an intake draft; `agent-runtime` owns future runtime preparation behavior; `conversation` must not construct phase requirement material. |
| `compatibilityPath` | Existing CLI evidence remains valid. The runner reads additive `capturedEvidence.phaseRequirementTraceSummary` and emits a separate draft. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | Required before direct runtime behavior promotion. This slice only decides whether to ask a targeted question or reject/defer because trace evidence is missing. |
| `validationCommands` | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- phase-requirement-promotion-intake.test.ts chat-prompt-cli-runner.test.ts`; `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck`; `npm --prefix apps/components/generic-sub-domain/chat-gateway run build`; harness packet checker and link checks. |
| `regressionHandoff` | Future direct consumption work should run this intake runner against CLI evidence before opening an `agent-runtime` feature slice. |

## Classification

| Classification | Decision |
|---|---|
| `projection_only` | selected; CLI phase requirement diagnostics are converted into an evidence decision draft. |
| `needs_patch_evidence` | selected for any future direct runtime consumption. |
| `module_feature_slice` | rejected; this runner does not change runtime preparation behavior. |
| `support_only` | rejected as the only classification because the changed artifact is a `chat-gateway` TypeScript evidence runner. |
| `public_contract_change` | rejected; no public socket payload changes. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle root, hard gate, or A2A behavior. |

## Changed TypeScript Artifacts

| Artifact | Role | Scope |
|---|---|---|
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/phase-requirement-promotion-intake.ts` | Reads CLI harness evidence, checks whether phase requirement trace material is present, carries the phase ids, decisions, totals, missing reason, and `decisionClassification` into the evidence search plan or rejected evidence, and emits a `runtime_phase_requirement_consumption` `promotionIntakeDraft`. | Evidence-to-decision runner only. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/phase-requirement-promotion-intake.test.ts` | Verifies trace-present, trace-absent, observation-signal preservation, output writing, and argument validation behavior. | Focused evidence runner tests. |

## Runner Contract

| Rule | Decision |
|---|---|
| Input evidence | Read a chat-gateway CLI evidence JSON file with `capturedEvidence.phaseRequirementTraceSummary`. |
| Trace present | Emit `ask_user_for_decision` with `decisionClassification = runtime_output_gap_decision_required` because the runtime output gap, phase material, acceptance scenario, and test scope are still required. |
| Trace absent | Emit `reject_or_defer` with `decisionClassification = phase_requirement_evidence_absent` because phase requirement trace evidence is missing. |
| Observation signal | Preserve `observedCount`, `decisionClassification`, sorted `phaseIds`, decision counts, trace totals, and missing reason in the draft evidence fields. |
| No behavior side effects | The runner does not alter runtime preparation, manifests, guardrails, driver behavior, lifecycle, or public payloads. |
| Promotion use | Validate the emitted draft with `harness_promotion_evidence_intake.py validate` before opening any direct consumption work. |

Example command after `npm --prefix apps/components/generic-sub-domain/chat-gateway run build`:

```sh
node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/phase-requirement-promotion-intake.js \
  --cli-evidence tmp/harness/runtime-phase-requirement/cli-evidence.json \
  --output tmp/harness/runtime-phase-requirement/promotion-intake.json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate \
  tmp/harness/runtime-phase-requirement/promotion-intake.json \
  --plan-dir docs/plan/harness \
  --format json
```

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not construct or reinterpret runtime phase requirement material. |
| `chat-gateway` | Must not inject phase requirements into prompt requests, runtime preparation input, or public payloads from this draft. |
| `agent-runtime` | Must not turn report-only phase requirement decisions into runtime gates without accepted evidence. |
| patch/support tooling | Must not treat trace presence as direct behavior approval. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Phase requirement promotion intake runner detects trace presence/absence, preserves observation signals, and writes validator-shaped drafts. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- phase-requirement-promotion-intake.test.ts chat-prompt-cli-runner.test.ts` | passed, 2026-07-09 |
| Chat gateway TypeScript surface remains valid. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | passed, 2026-07-09 |
| Runner compiles to the documented `dist` command path. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run build` | passed, 2026-07-09 |
| Generated `ask_user_for_decision` and `reject_or_defer` drafts validate through the promotion evidence intake validator. | Built runner generated present/absent trace drafts, then `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate <draft> --plan-dir docs/plan/harness --format json` returned `ok: true`. | passed, 2026-07-09 |
| Harness packet shape remains synchronized after adding this slice. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-09 |
| This slice document has no broken links. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/phase-requirement-promotion-intake-slice.md` | passed, 2026-07-09 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `chat-gateway` owns CLI evidence intake generation. | satisfied |
| Contract impact is explicit. | Adds an evidence runner only; no product/runtime contract changes. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules prevent gateway, conversation, support, and runtime boundary drift. | satisfied |
| Compatibility path exists. | Existing CLI evidence remains valid; the runner emits a separate draft. | satisfied |
| Validation matches scope. | Focused runner tests, chat-gateway typecheck/build, validator cross-check, packet checker, and link check passed. | satisfied |
| Patch regression need is decided. | Required only after a runtime output gap and behavior target are selected. | satisfied |
| Current state is synchronized. | README, current-state, and feature addition plan link this packet. | satisfied |
| Guardrails are preserved. | No public contract, lifecycle root, A2A execution, hard gate, manifest mutation, guardrail, driver, or runtime behavior is introduced. `decisionClassification` separates trace observation from implementation permission. | satisfied |

## Next Action

Keep direct `PrepareRuntimeExecution` phase requirement consumption in evidence mode.

Use this runner after CLI evidence exists for a selected scenario. If phase requirement trace material is present, read `decisionClassification = runtime_output_gap_decision_required` as a targeted runtime output gap question, not feature-code approval. If it is absent, reject or defer direct consumption until evidence appears.
