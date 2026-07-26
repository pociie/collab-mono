# A2A Reviewer Worker Synthesis CLI Evidence Summary Slice

## Purpose

Implement the bounded `chat-gateway` projection selected by `tmp/harness/a2a-reviewer-worker-synthesis-cli-evidence-summary/promotion-intake.json`.

This slice adds count-only CLI harness evidence for internal `agent-runtime` `a2a_reviewer_worker_synthesis` runtime preparation traces. It does not execute A2A, start reviewer workers, call models, call tools, use MCP, load hooks, change route behavior, alter runtime policy, widen tool grants, expose raw reviewer detail, or expose public socket payloads.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `a2a_reviewer_worker_synthesis_cli_evidence_summary` |
| `ownerModule` | `chat-gateway` |
| `acceptedBaseline` | [A2A Plan-Loop Composition Lifecycle Hardening Proposal](./a2a-plan-loop-composition-lifecycle-hardening-proposal.md), [Harness Promotion Evidence Intake Slice](./harness-promotion-evidence-intake-slice.md) |
| `capabilityGap` | `agent-runtime` can now preserve internal `a2a_reviewer_worker_synthesis` trace material, but CLI harness evidence did not summarize it for P4 hardening review. |
| `contractChange` | Add `capturedEvidence.a2aReviewerWorkerSynthesisTraceSummary` to CLI evidence JSON as count-only internal harness evidence. |
| `nonOwnerRules` | `chat-gateway` must not execute A2A, select reviewer agents, reinterpret route meaning, alter runtime policy, expose raw synthesis detail, or widen grants. |
| `compatibilityPath` | Existing CLI evidence remains additive; absence of `a2a_reviewer_worker_synthesis` traces produces zero-count summary fields. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | `tmp/harness/a2a-reviewer-worker-synthesis-cli-evidence-summary/promotion-intake.json` validated as `open_module_feature_slice` while P4 was `projection_ready`. |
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
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.ts` | Adds `a2aReviewerWorkerSynthesisTraceSummary` under `capturedEvidence`. The summary scans captured CLI events for `a2a_reviewer_worker_synthesis` trace items and records count-only fields. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.test.ts` | Adds a focused test proving the summary counts decisions, statuses, synthesis states, stop reasons, aggregation rule, synthesis owner, rollback mode, worker/finding/budget/boundary totals, and excludes raw reviewer/synthesis detail. |

Count-only fields:

| Field | Meaning |
|---|---|
| `observedCount` | Number of `a2a_reviewer_worker_synthesis` trace items observed. |
| `decisions`, `statusCounts`, `synthesisStateCounts` | Classification counts only. |
| `stopReasonCounts` | Stop reason counts without raw findings. |
| `aggregationRuleCounts`, `synthesisOwnerCounts`, `rollbackModeCounts` | Synthesis-control classification counts. |
| `totals` | Completed worker, accepted/disagreed/unresolved finding, boundary conflict, worker budget, and unchanged fingerprint limit totals. |
| `runtimeBehaviorDecision`, `publicPayloadDecision` | Always `not_selected` for this projection. |

Forbidden data:

| Data | Boundary |
|---|---|
| Raw reviewer findings, targeted questions, route details, problem/root-cause text | Not copied into CLI evidence. |
| Raw fingerprint values, token budget labels, time budget labels | Not copied into CLI evidence. |
| Runtime A2A execution permission | Not represented; `runtimeBehaviorDecision = not_selected`. |
| Public payload permission | Not represented; `publicPayloadDecision = not_selected`. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Filled P4 projection intake validates while P4 is `projection_ready`. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-reviewer-worker-synthesis-cli-evidence-summary/promotion-intake.json --plan-dir docs/plan/harness --format json` | passed, 2026-07-11 before closing the projection gate. |
| CLI evidence summary is count-only and excludes raw synthesis detail. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- chat-prompt-cli-runner.test.ts` | passed, 2026-07-11 |
| `chat-gateway` types remain valid. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | passed, 2026-07-11 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `chat-gateway`. | satisfied |
| Changed artifact is concrete. | `chat-prompt-cli-runner.ts`. | satisfied |
| Runtime behavior remains closed. | `runtimeBehaviorImpact = none`; summary emits `runtimeBehaviorDecision = not_selected`. | satisfied |
| Public surface remains closed. | `publicSurfaceImpact = none`; summary emits `publicPayloadDecision = not_selected`. | satisfied |
| Raw detail is excluded. | Focused test verifies raw targeted question, raw reviewer finding, raw fingerprint, and budget labels are absent from evidence JSON. | satisfied |
| Validation matches scope. | Focused CLI test and typecheck pass. | satisfied |

## Next Action

```text
Close the P4 non-owner projection gate. Keep runtime A2A behavior lifecycle-gated and reopen only with a new stronger target plus lifecycle controls.
```
