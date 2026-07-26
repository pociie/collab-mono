# A2A CLI Evidence Summary Decision Follow-Up

## Purpose

Convert the current P4 non-owner blocker into a targeted decision packet.

The `agent-runtime` lifecycle hardening lane has implemented report-only A2A reviewer lifecycle policy, read-model evaluation, and internal runtime preparation trace projection for `a2a_reviewer_lifecycle`. The remaining question is narrower: whether `chat-gateway` may summarize that internal trace in CLI evidence as count-only diagnostics.

This packet does not authorize runtime A2A execution, reviewer workers, route behavior changes, public socket payload changes, tool grants, hook loading, MCP use, model calls, or raw reviewer detail exposure.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `a2a_cli_evidence_summary_decision` |
| `ownerModule` | `harness-plan-workflow` |
| `acceptedBaseline` | [A2A Plan-Loop Composition Lifecycle Hardening Proposal](./a2a-plan-loop-composition-lifecycle-hardening-proposal.md), [Remaining Feature Promotion Decision Follow-Up](./remaining-feature-promotion-decision-follow-up.md), [Harness Promotion Evidence Intake Slice](./harness-promotion-evidence-intake-slice.md), [Harness Next Action Report Slice](./harness-next-action-report-slice.md) |
| `capabilityGap` | The internal `agent-runtime` `a2a_reviewer_lifecycle` trace exists, but the project has not decided whether non-owner `chat-gateway` CLI evidence may summarize it. |
| `contractChange` | Decision packet only. A future implementation, if selected, must be a separate count-only `chat-gateway` evidence projection slice. |
| `nonOwnerRules` | `chat-gateway` may not execute A2A, select reviewer agents, alter runtime preparation policy, widen public payloads, reinterpret route meaning, expose raw reviewer findings, or change tool grants. |
| `compatibilityPath` | If not selected, keep the existing `agent-runtime` trace projection as internal report-only material and leave CLI evidence unchanged. If selected, add count-only evidence summary fields only in the CLI evidence artifact. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | `tmp/harness/a2a-loop-composition-cli-evidence-summary/promotion-intake.json` validates as `ask_user_for_decision`. |
| `validationCommands` | Validate the P4 intake draft, packet checker, link checks, next-action report, and focused `chat-gateway` tests only if implementation is explicitly selected later. |
| `regressionHandoff` | Not applicable for this decision packet. A future implementation slice must name the exact CLI evidence summary test. |

## Classification

| Classification | Decision |
|---|---|
| `support_only` | selected; this packet records the non-owner decision and keeps product code closed. |
| `needs_patch_evidence` | rejected for this packet; the required draft already exists as an ask-decision record. |
| `module_feature_slice` | rejected for this packet; no `chat-gateway` TypeScript artifact is selected yet. |
| `projection_only` | possible only after the decision selects count-only CLI evidence summary. |
| `public_contract_change` | rejected. |
| `runtime_lifecycle_hardening` | rejected for `chat-gateway`; lifecycle hardening remains owned by `agent-runtime`. |

## Current Decision State

| Field | Current State |
|---|---|
| Selected candidate | P4 `a2a_runtime_behavior` |
| Implemented owner work | `agent-runtime` report-only lifecycle policy, read-only evaluation use case, and internal runtime preparation trace projection are implemented. |
| Internal trace kind | `a2a_reviewer_lifecycle` |
| Active decision draft | `tmp/harness/a2a-loop-composition-cli-evidence-summary/promotion-intake.json` validates as `ask_user_for_decision`. |
| Current owner boundary | `agent-runtime` owns lifecycle hardening and trace material; `chat-gateway` may only request permission to summarize emitted evidence. |
| Product-code gate | Consumed by `tmp/harness/a2a-cli-evidence-summary-filled/promotion-intake.json` and [A2A Reviewer Lifecycle CLI Evidence Summary Slice](./a2a-reviewer-lifecycle-cli-evidence-summary-slice.md). Closed again after completion. |
| Safe fallback | Keep the trace internal to `agent-runtime` and keep P4 report-only with `local_phase_execution`. |

## Selected Answer

| Field | Value |
|---|---|
| `answer` | `allow count-only CLI evidence summary` |
| `filledIntake` | `tmp/harness/a2a-cli-evidence-summary-filled/promotion-intake.json` |
| `validatedDecision` | `open_module_feature_slice` while P4 was `projection_ready` |
| `implementation` | [A2A Reviewer Lifecycle CLI Evidence Summary Slice](./a2a-reviewer-lifecycle-cli-evidence-summary-slice.md) |
| `postCompletionGate` | P4 returns to `lifecycle_hardening_required`; runtime A2A remains closed. |

## Decision Question

```text
Should `chat-gateway` CLI evidence summarize internal `agent-runtime` `a2a_reviewer_lifecycle` traces as count-only diagnostics for harness evidence, while keeping runtime A2A execution, public payloads, route meaning, tool grants, hook loading, and raw reviewer detail closed?
```

Valid answers are exactly one of:

| Answer | Decision Meaning |
|---|---|
| `allow count-only CLI evidence summary` | A later `chat-gateway` projection-only slice may open after a filled intake names the changed artifact, fields, scenario, conflict rule, and focused validation. |
| `keep internal trace only` | No `chat-gateway` code opens. The existing `agent-runtime` trace remains internal report-only lifecycle evidence. |
| `ask for narrower summary fields` | Stay in decision mode and define the allowed counts before implementation. |

## Allowed Future Slice Shape

If the answer is `allow count-only CLI evidence summary`, the next filled intake must use this shape:

| Required Field | Required Value |
|---|---|
| `ownerModule` | `chat-gateway` |
| `changedArtifact` | `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.ts` or the nearest existing CLI evidence summary artifact that owns prompt-run evidence assembly. |
| `typescriptHandoffTarget` | `apps/components/generic-sub-domain/chat-gateway` |
| `moduleExecutionFlowBinding` | Runtime preparation trace evidence -> CLI evidence JSON summary -> harness promotion/intake review. |
| `acceptanceScenario` | A prompt-run emits internal `a2a_reviewer_lifecycle` trace material after `agent-runtime` lifecycle hardening, and CLI evidence needs count-only visibility to stop repeated local-execution loop diagnosis without exposing raw lifecycle detail. |
| `runtimeImpact` | `none`; evidence projection only. |
| `publicSurfaceImpact` | `none`; no socket payload or request contract change. |
| `conflictRule` | Runtime owner boundary wins: `agent-runtime` lifecycle hardening state > public/runtime/tool boundary > CLI evidence summary request > plan wording. |
| `allowedSummaryFields` | Counts and classifications only: observed count, decision/status counts, mode counts, stop-reason counts, boundary-conflict count, worker-cap/review-round/fingerprint/revision control totals, aggregation-rule count, synthesis-owner count, and rollback-mode count. |
| `forbiddenFields` | Raw reviewer findings, evidence text, prompt text, file contents, model/tool requests, selected agents, route meaning, public payload fields, tool grants, hook refs, MCP refs, and runtime execution commands. |
| `validationCommands` | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- chat-prompt-cli-runner.test.ts`, `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck`, intake validation, packet checker, and link checks. |

## Stop Rules

| Stop Condition | Required Action |
|---|---|
| The proposed change needs reviewer execution, model calls, tool calls, MCP calls, hooks, route ownership, runtime driver execution, or public payload fields. | Stop and keep `local_phase_execution`; do not open `chat-gateway` implementation. |
| The proposed summary includes raw lifecycle/reviewer detail. | Stop and ask for narrower count-only fields. |
| The change would treat trace presence as permission for runtime A2A behavior. | Stop and return to `agent-runtime` lifecycle hardening gates. |
| The changed artifact is not owned by `chat-gateway`. | Stop and create an owner-specific packet instead. |
| Validation cannot name a focused CLI evidence summary test. | Keep this packet in `ask_user_for_decision`. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Original P4 non-owner ask draft validates and remains decision-only historical evidence. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-loop-composition-cli-evidence-summary/promotion-intake.json --plan-dir docs/plan/harness --format json` | passed, 2026-07-11 |
| Filled projection intake validates while P4 is `projection_ready`. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-cli-evidence-summary-filled/promotion-intake.json --plan-dir docs/plan/harness --format json` | passed, 2026-07-11 before closing the projection gate |
| Harness packets accept this decision packet and synchronized references. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-11 |
| Harness plan links remain valid. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness` | passed, 2026-07-11 |
| Next-action report keeps product code closed after completion and excludes this consumed decision from `activeDecisionPackets`. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_next_action_report.py --plan-dir docs/plan/harness --format json` | passed, 2026-07-11 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `harness-plan-workflow` owns this decision packet; any later implementation must name `chat-gateway`. | satisfied |
| Contract impact is explicit. | Decision packet only; no TypeScript, runtime, or public contract change is authorized. | satisfied |
| Non-owner boundary is explicit. | `chat-gateway` is limited to possible count-only CLI evidence summary and cannot execute A2A or expose raw lifecycle detail. | satisfied |
| Product behavior remains closed. | Runtime behavior impact is `none`; public surface impact is `none`; implementation requires a later filled intake. | satisfied |
| Validation matches scope. | Intake validation, packet checker, link checks, and next-action report are the required support-lane validation for this packet. | satisfied |
| Safe fallback exists. | Keep the trace internal to `agent-runtime` and keep P4 report-only with `local_phase_execution`. | satisfied |

## Next Action

```text
Use [A2A Reviewer Lifecycle CLI Evidence Summary Slice](./a2a-reviewer-lifecycle-cli-evidence-summary-slice.md) as the completed implementation record, then close the non-owner projection gate.
```

Do not reopen `chat-gateway` evidence summary from this packet alone. Any further projection requires a new filled intake with owner, changed artifact, allowed fields, forbidden fields, scenario, conflict rule, and focused validation.
