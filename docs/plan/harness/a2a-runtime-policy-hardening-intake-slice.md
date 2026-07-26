# A2A Runtime Policy Hardening Intake Slice

## Purpose

This slice extends the P4 hardening evidence path from [A2A Runtime Policy CLI Evidence Summary Slice](./a2a-runtime-policy-cli-evidence-summary-slice.md).

Goal:

```text
Turn CLI A2A policy/interruption diagnostics into a validator-ready a2a_runtime_behavior intake draft without opening A2A runtime behavior.
```

This slice is intentionally report-only. It does not execute A2A, select runtime agents, create lifecycle roots, widen public socket payloads, or add hard gates. It only converts existing `runtimePolicyInterruptionSummary` evidence into either a targeted hardening question or a reject/defer draft.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `a2a_runtime_policy_hardening_intake` |
| `ownerModule` | `chat-gateway` |
| `acceptedBaseline` | [A2A Runtime Behavior Hardening Follow-Up](./a2a-runtime-behavior-hardening-follow-up.md), [A2A Runtime Policy CLI Evidence Summary Slice](./a2a-runtime-policy-cli-evidence-summary-slice.md), [Harness Promotion Evidence Intake Slice](./harness-promotion-evidence-intake-slice.md) |
| `capabilityGap` | P4 CLI evidence could summarize A2A policy/interruption material, but the loop still needed a TypeScript runner that converts that evidence into a promotion-intake decision without manual field translation. |
| `contractChange` | Add a chat-gateway CLI evidence runner that reads `capturedEvidence.runtimePolicyInterruptionSummary` and writes an `a2a_runtime_behavior` promotion intake draft. The runner preserves interruption counts, collaboration policy snapshot counts, selected/requested mode counts, A2A eligibility counts, rejected reason counts, totals, missing reason, `decisionClassification`, and `lifecycleControlBoundary` as draft evidence signals. `lifecycleControlBoundary` is explicit report-only proof that policy evidence is not runtime lifecycle permission. No prompt request, runtime preparation, runtime policy, lifecycle, driver, or public payload contract changes are made. |
| `nonOwnerRules` | `chat-gateway` may read CLI evidence and draft the hardening decision packet; `agent-runtime` owns any future A2A lifecycle behavior; `conversation` must not select runtime agents; support tooling must not treat evidence presence as A2A execution permission. |
| `compatibilityPath` | Evidence files without runtime policy material produce a `reject_or_defer` draft. Evidence with policy/interruption material produces `ask_user_for_decision`, not `open_lifecycle_hardening_proposal`. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | Required before behavior hardening: repeated local-execution failure scenario plus lifecycle, budget, aggregation, stop condition, rollback, tool boundary, cost, and regression evidence. |
| `validationCommands` | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- a2a-runtime-policy-hardening-intake.test.ts chat-prompt-cli-runner.test.ts`; `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck`; validator cross-check; harness packet checker and link checks. |
| `regressionHandoff` | Future P4 hardening work should run this intake after CLI evidence capture, then validate the generated draft before opening an `agent-runtime` lifecycle hardening proposal. |

## Classification

| Classification | Decision |
|---|---|
| `projection_only` | selected; the runner reads existing CLI evidence and emits a decision draft. |
| `needs_patch_evidence` | selected for any future A2A hardening proposal. |
| `runtime_lifecycle_hardening` | rejected for this slice; evidence may ask a hardening question but does not open hardening by itself. |
| `module_feature_slice` | rejected; no agent-runtime behavior or lifecycle contract changes. |
| `public_contract_change` | rejected; no socket/public payload shape changes. |
| `support_only` | rejected as the only classification because this adds a TypeScript chat-gateway evidence runner. |

## Changed TypeScript Artifacts

| Artifact | Role | Scope |
|---|---|---|
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/a2a-runtime-policy-hardening-intake.ts` | Reads CLI evidence, preserves value-free A2A policy/interruption observation signals, `decisionClassification`, and `lifecycleControlBoundary` in the draft, and writes a validator-shaped `a2a_runtime_behavior` intake draft. | Report-only evidence decision runner. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/a2a-runtime-policy-hardening-intake.test.ts` | Verifies trace-present, trace-absent, observation-signal preservation, decision classification preservation, and argument validation. | Focused evidence-runner regression. |

## Runner Contract

The runner accepts a chat-gateway CLI evidence JSON file:

```sh
node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/a2a-runtime-policy-hardening-intake.js \
  --cli-evidence tmp/harness/a2a/cli-evidence.json \
  --output tmp/harness/a2a/promotion-intake.json
```

Decision rules:

| Evidence | Draft Decision | Rule |
|---|---|---|
| `runtimePolicyInterruptionSummary` missing or zero-count | `reject_or_defer` | No lifecycle hardening question is justified. |
| runtime policy interruption, agent-runtime interruption, or collaboration policy snapshot observed | `ask_user_for_decision` | Evidence can open a targeted hardening question, but cannot open runtime behavior. |
| repeated local-execution failure plus accepted lifecycle controls | Not generated by this runner | Must be documented separately before `open_lifecycle_hardening_proposal`. |
| decision classification | `lifecycle_hardening_decision_required` for observed policy evidence; `policy_evidence_absent` for zero-count or missing evidence. |
| lifecycle control boundary | `decision_required; runtimePermission=not_selected` for observed policy evidence; `not_selected; fallback=local_phase_execution` for absent evidence. This field prevents a later loop from treating policy evidence as A2A runtime permission. |
| observation signal | Preserve interruption counts, requested/selected mode counts, A2A eligibility counts, rejected reason counts, totals, and missing reason in the draft evidence fields. |

## Information Needed Before Hardening

If the generated draft asks for a decision, collect these before opening `agent-runtime` code:

| Information | Required Evidence |
|---|---|
| repeated local-execution failure | At least one concrete prompt-run/phase scenario where local execution is insufficient. |
| lifecycle root | Start, stop, resume, rollback, and ownership model for A2A work. |
| role contracts | Source/target roles, purpose, evidence refs, and expected response contract. |
| budget controls | Worker cap, cost bound, revision cap, and stop condition. |
| aggregation rule | Synthesis contract, disagreement policy, rejection/escalation rule. |
| tool boundary | Proof that A2A does not widen runtime tool grants. |
| regression evidence | Scenario showing quality improvement without bypassing ownership or controls. |

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not select runtime A2A execution or concrete runtime agents. |
| `chat-gateway` | Must not execute A2A, widen public socket payloads, or turn CLI policy evidence into prompt request metadata. |
| `agent-runtime` | Must not execute A2A unless lifecycle hardening proposal and regression gates are accepted. |
| patch/support tooling | Must not treat policy/interruption evidence presence as runtime behavior permission. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| A2A policy evidence can produce ask/defer intake drafts with value-free policy/interruption observation signals and without behavior changes. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- a2a-runtime-policy-hardening-intake.test.ts` | passed, revalidated 2026-07-11 |
| Policy-absent and policy-present runner outputs validate while preserving `policy_evidence_absent`, `lifecycle_hardening_decision_required`, and `lifecycleControlBoundary` as evidence classifications, not runtime permission. | `node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/a2a-runtime-policy-hardening-intake.js --cli-evidence tmp/harness/a2a-policy-absent/cli-evidence.json --output tmp/harness/a2a-policy-absent/promotion-intake.json`; `node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/a2a-runtime-policy-hardening-intake.js --cli-evidence tmp/harness/a2a-policy-present/cli-evidence.json --output tmp/harness/a2a-policy-present/promotion-intake.json`; validator on both generated intakes | passed, 2026-07-11 |
| Live Codex P4 evidence preserves the lifecycle-control boundary while deferring runtime behavior. | `node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/a2a-runtime-policy-hardening-intake.js --cli-evidence tmp/harness/a2a/20260711-145000-p4-a2a-live-codex-policy-evidence/out/cli-evidence.json --output tmp/harness/a2a/20260711-145000-p4-a2a-live-codex-policy-evidence/out/promotion-intake.json`; validator on the generated intake | passed, 2026-07-11 |
| Chat gateway TypeScript surface remains valid. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | passed, revalidated 2026-07-11 |
| Generated drafts validate against promotion intake rules. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate <generated-intake.json> --plan-dir docs/plan/harness --format json` | passed for present/absent/live evidence, 2026-07-11 |
| Harness packet shape remains synchronized after adding this slice. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-09 |
| This slice document has no broken links. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/a2a-runtime-policy-hardening-intake-slice.md` | passed, 2026-07-09 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `chat-gateway` owns CLI evidence intake drafting. | satisfied |
| Contract impact is explicit. | Additive CLI evidence runner only; no runtime behavior, lifecycle, public payload, or prompt request contract change. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules keep future A2A lifecycle behavior in `agent-runtime`. | satisfied |
| Compatibility path exists. | Missing or zero-count evidence produces `reject_or_defer`; observed evidence produces `ask_user_for_decision`. | satisfied |
| Validation matches scope. | Focused runner tests, typecheck, validator check, packet checker, and link check cover the changed surface. | satisfied |
| Patch regression need is decided. | Future hardening requires repeated scenario evidence and regression plan. | satisfied |
| Current state is synchronized. | README, current-state, feature plan, remaining decision, and P4 follow-up link this slice. | satisfied |
| Guardrails are preserved. | No public contract, lifecycle root, A2A execution, hard gate, runtime preparation mutation, or driver behavior is introduced. | satisfied |

## Next Action

Use this runner only after CLI evidence capture:

```sh
node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/a2a-runtime-policy-hardening-intake.js --cli-evidence tmp/harness/a2a/cli-evidence.json --output tmp/harness/a2a/promotion-intake.json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a/promotion-intake.json --plan-dir docs/plan/harness --format json
```

If the draft asks for a decision, answer the targeted hardening questions before opening `agent-runtime` code. If the draft rejects or defers, keep A2A runtime behavior closed.
