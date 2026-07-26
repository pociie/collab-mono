# A2A Reviewer Lifecycle CLI Evidence Summary Slice

## Purpose

Implement the bounded `chat-gateway` projection selected by [A2A CLI Evidence Summary Decision Follow-Up](./a2a-cli-evidence-summary-decision-follow-up.md).

This slice adds count-only CLI harness evidence for internal `agent-runtime` `a2a_reviewer_lifecycle` runtime preparation traces. It does not execute A2A, start reviewer workers, call models, call tools, use MCP, load hooks, change route behavior, alter runtime policy, widen tool grants, or expose public socket payloads.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `a2a_reviewer_lifecycle_cli_evidence_summary` |
| `ownerModule` | `chat-gateway` |
| `acceptedBaseline` | [A2A CLI Evidence Summary Decision Follow-Up](./a2a-cli-evidence-summary-decision-follow-up.md), [A2A Plan-Loop Composition Lifecycle Hardening Proposal](./a2a-plan-loop-composition-lifecycle-hardening-proposal.md), [Harness Promotion Evidence Intake Slice](./harness-promotion-evidence-intake-slice.md) |
| `capabilityGap` | CLI evidence could see runtime policy interruption and collaboration policy snapshots, but could not summarize internal `a2a_reviewer_lifecycle` trace material after the `agent-runtime` trace projection slice. |
| `contractChange` | Add `capturedEvidence.a2aReviewerLifecycleTraceSummary` to CLI evidence JSON as count-only internal harness evidence. |
| `nonOwnerRules` | `chat-gateway` must not execute A2A, select reviewer agents, reinterpret route meaning, alter runtime policy, expose raw lifecycle details, or widen grants. |
| `compatibilityPath` | Existing CLI evidence remains additive; absence of `a2a_reviewer_lifecycle` traces produces zero-count summary fields. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | `tmp/harness/a2a-cli-evidence-summary-filled/promotion-intake.json` validated as `open_module_feature_slice` while P4 was `projection_ready`. |
| `validationCommands` | Focused `chat-gateway` CLI test, `chat-gateway` typecheck, intake validation, packet checker, link checks, and harness support tests. |
| `regressionHandoff` | `chat-prompt-cli-runner.test.ts` verifies count-only summary and raw-detail exclusion. |

## Classification

| Classification | Decision |
|---|---|
| `module_feature_slice` | selected; one `chat-gateway` CLI evidence artifact changed. |
| `projection_only` | selected; evidence JSON projection only. |
| `needs_patch_evidence` | rejected; the filled intake and focused test are sufficient for the bounded projection. |
| `public_contract_change` | rejected. |
| `runtime_lifecycle_hardening` | rejected for this slice; lifecycle hardening remains owned by `agent-runtime`. |

## Implemented Change

| Artifact | Change |
|---|---|
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.ts` | Adds `a2aReviewerLifecycleTraceSummary` under `capturedEvidence`. The summary scans captured CLI events for `a2a_reviewer_lifecycle` trace items and records count-only fields. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.test.ts` | Adds a focused test proving the summary counts decisions, statuses, modes, stop reasons, aggregation rule, synthesis owner, rollback mode, boundary conflicts, worker/review/fingerprint/revision controls, and excludes raw reviewer/lifecycle detail. |

Count-only fields:

| Field | Meaning |
|---|---|
| `observedCount` | Number of `a2a_reviewer_lifecycle` trace items observed. |
| `decisions`, `statusCounts`, `modeCounts` | Classification counts only. |
| `stopReasonCounts` | Stop reason counts without raw findings. |
| `aggregationRuleCounts`, `synthesisOwnerCounts`, `rollbackModeCounts` | Lifecycle-control classification counts. |
| `totals` | Role count, evidence ref count, rejected reason count, boundary conflict count, worker cap total, review round total, fingerprint limit/count totals, and revision cap total. |
| `runtimeBehaviorDecision`, `publicPayloadDecision` | Always `not_selected` for this projection. |

Forbidden data:

| Data | Boundary |
|---|---|
| Raw reviewer purposes/findings/problem/root cause | Not copied into CLI evidence. |
| Raw fingerprint values, token budget labels, time budget labels | Not copied into CLI evidence. |
| Runtime A2A execution permission | Not represented; `runtimeBehaviorDecision = not_selected`. |
| Public payload permission | Not represented; `publicPayloadDecision = not_selected`. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Filled P4 projection intake validates while P4 is `projection_ready`. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-cli-evidence-summary-filled/promotion-intake.json --plan-dir docs/plan/harness --format json` | passed, 2026-07-11 before closing the projection gate. |
| CLI evidence summary is count-only and excludes raw lifecycle detail. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- chat-prompt-cli-runner.test.ts` | passed, 2026-07-11 |
| `chat-gateway` types remain valid. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | passed, 2026-07-11 |
| Intake support tests accept the bounded P4 projection rule. | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/package/harness-engineering/scripts/test_harness_promotion_evidence_intake.py` | passed, 2026-07-11 |
| Priority gate support tests include `projection_ready`. | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/package/harness-engineering/scripts/test_harness_priority_gate_policy.py` | passed, 2026-07-11 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `chat-gateway`. | satisfied |
| Changed artifact is concrete. | `chat-prompt-cli-runner.ts`. | satisfied |
| Runtime behavior remains closed. | `runtimeBehaviorImpact = none`; summary emits `runtimeBehaviorDecision = not_selected`. | satisfied |
| Public surface remains closed. | `publicSurfaceImpact = none`; summary emits `publicPayloadDecision = not_selected`. | satisfied |
| Raw detail is excluded. | Focused test verifies raw reviewer purpose, problem, root cause, fingerprint, and budget labels are absent from evidence JSON. | satisfied |
| Validation matches scope. | Focused CLI test and typecheck pass. | satisfied |

## Next Action

```text
Close the P4 non-owner projection gate. Keep runtime A2A behavior lifecycle-gated and reopen only with a new repeated local-execution failure or insufficiency scenario plus lifecycle controls.
```
