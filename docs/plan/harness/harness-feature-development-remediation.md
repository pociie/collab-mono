# Harness Feature Development Remediation

## Purpose

This document corrects the current harness development workflow after a review found that some work repeated boundary checks instead of advancing harness functionality.

The goal is to prevent this loop:

```text
write packet
  -> add fixture-only or boundary-only test
  -> mark slice accepted
  -> update current state
  -> repeat without adding a module-owned capability
```

Feature development must move a module-owned contract, read model, projection, policy, or compatibility input forward. If it does not, it is an audit, support task, or patch evidence task, not feature work.

## Diagnosis

| Problem | Why It Is A Problem | Corrective Rule |
|---|---|---|
| Boundary-only tests were treated as feature evidence. | A test that proves an unchanged adapter still delegates to the same port does not add harness capability. | Count it as regression evidence only when a behavior change or bug fix exists. |
| Fixture-only parity was described as live evidence. | If both sides use the same fake event emitter, the test proves the fixture, not the real prompt-run path. | Do not call a test live unless it traverses the real module path being claimed. |
| Current state was closed while future work remained conditional. | Closing the queue hides unresolved feature decisions. | Keep the queue open until the next feature slice is either selected or explicitly waiting for user decisions. |
| Tests were added before a feature change existed. | This creates maintenance cost without proving new behavior. | Add tests only for changed behavior, changed contract, or accepted regression evidence. |
| Documentation updates substituted for implementation. | Link checks and packets can organize work, but they do not implement owner-module functionality. | A feature slice must name the concrete code artifact it will change before implementation starts. |
| Too many harness documents were treated as active instructions. | Completed slice records, references, follow-ups, and support packets can contradict or restate each other when they are all read as live queues. | Use the README, live board, one active packet, and cited evidence only. The live board overrides stale completed-packet `Next Action` text. |
| Parallel review produced more planning instead of a decision. | Subagent lanes improve speed only when each lane answers a bounded field. Broad reviewer narratives create another synthesis burden. | Require compact lane outputs: owner, changed artifact, flow, scenario, impact, conflict rule, validation, and stop/defer reason. |

## Document Sprawl Root Cause

The current no-progress pattern is not caused by a lack of plans. It is caused by too many documents claiming operational attention at the same time.

Use this root-cause map when the loop feels like it is spinning:

| Symptom | Likely Cause | Recovery |
|---|---|---|
| The agent keeps summarizing old packets. | Historical slices are being read as live work. | Return to the live board and active packet; cite old slices only for a named field. |
| The agent adds another report/checker/intake field. | The missing business or module decision is being postponed. | Ask the targeted question or accept safe defer unless the support field changes a failing reusable gate. |
| The agent opens tests without a behavior change. | Validation is replacing feature definition. | Stop product tests until a changed artifact or accepted regression is named. |
| The agent compares P1/P2/P3/P4 again. | The decision-state fingerprint is unchanged. | Record `rejected_repeated_no_progress`, `accepted_safe_defer`, or one targeted question. |
| Parallel lanes produce conflicting recommendations. | No synthesis owner or conflict rule was selected. | Serialize synthesis under one owner and convert unresolved conflict into a patch task, targeted question, or defer. |
| The same no-progress state appears three times. | The active problem statement is probably wrong or already solved. | Record the wrong problem, root cause, plan correction, and next allowed move before any more discovery. |

## Fast Recovery Runbook

When the harness loop starts repeating, do not add another planning layer. Run this sequence:

1. Read [README.md](./README.md) and [Harness Loop Phase Module Current State](./harness-loop-phase-module-current-state.md).
2. Identify the active priority and active packet.
3. Compare the current decision-state fingerprint with the previous result.
4. If the fingerprint is unchanged, select one of: accepted safe defer, targeted question, patch evidence task, module-owned feature slice, or repeated-no-progress rejection.
5. Use parallel reviewers only for independent evidence surfaces, and require the compact decision fields before synthesis.

Three-repeat recovery is stricter than ordinary repeat-stop. At the third repetition, do not merely choose another exit from the same framing. Write a correction record:

| Field | Required Meaning |
|---|---|
| `wrongProblem` | The stale or already-completed problem that the loop kept trying to solve. |
| `rootCause` | The document, gate, support tool, or evidence interpretation that made the loop repeat. |
| `planCorrection` | The exact live-board or active-packet update that removes the conflict. |
| `nextAllowedMove` | One targeted question, accepted safe defer, concrete patch evidence task, module-owned feature slice with filled fields, or stop. |

Parallel reviewer lanes are allowed for speed:

| Lane | Allowed Work | Forbidden Work |
|---|---|---|
| `agent-runtime` | Inspect runtime preparation, policy, driver diagnostic, lifecycle/A2A source anchors. | Approving tool grants, hook loading, lifecycle, A2A, or guardrail changes without a selected gate. |
| `chat-gateway` | Inspect prompt-run handoff, readiness/routing mediation, CLI/socket evidence. | Recalculating route meaning or changing public payload without a public contract gate. |
| `conversation` | Inspect route meaning and coordination evidence boundaries. | Selecting runtime tools, agents, or driver behavior. |
| patch/evidence | Inspect scenario availability and captured evidence quality. | Treating fixture/source-bound replay as product permission. |
| validation | Select focused commands tied to the changed artifact. | Adding tests for unchanged delegation or document wording. |

## Meaningful Feature Gate

A harness feature slice may enter implementation only when all of these are known:

| Gate | Required Answer |
|---|---|
| Capability | What new capability becomes possible after the change? |
| Owner | Which single module owns the contract change? |
| Code artifact | Which type, read model, port, projection, policy, or compatibility input will change? |
| Runtime effect | Is the impact `none`, `report_only`, `runtime_preparation`, `driver_behavior`, or `lifecycle_hardening`? |
| Acceptance example | What concrete before/after scenario proves the capability? |
| Non-owner rule | What must other modules not do? |
| Validation | Which existing tests are enough, and which new tests are justified by the code change? |

If any required answer is unknown, do not implement and do not add tests. Record the missing information in the current-state document and ask for it.

## Test Introduction Policy

Tests should be written only when functionality is added or behavior changes.

| Situation | Test Policy |
|---|---|
| New type, read model, projection, port, policy, or compatibility input is added. | Add focused tests for the new behavior. |
| Existing behavior changes intentionally. | Update or add focused tests for the changed behavior and compatibility path. |
| A bug or drift is proven by patch evidence. | Add a regression test that fails before the fix and passes after the fix. |
| Documentation-only change. | Do not add product tests; run link checks or document validators only. |
| Boundary audit with no code change. | Do not add new tests. Run existing tests if needed and record them as audit evidence. |
| Fixture-only comparison. | Keep outside product tests unless it guards a real changed contract. |
| Live scenario evidence. | Prefer scenario scripts or captured evidence files; promote to product tests only after the scenario exposes a stable contract or regression. |

New tests must point to the changed artifact. If the test cannot name the changed artifact, it is probably not justified.

## Information Needed Before Feature Work

When the feature evidence is insufficient, ask the user for the missing decision instead of filling the gap with tests or documents.

Before asking, run the evidence discovery pattern from [Harness Feature Evidence Discovery Pattern](./harness-feature-evidence-discovery-pattern.md). Ask only for decisions that remain unresolved after module, business-flow, runtime-policy, artifact/resource, patch, and validation evidence has been inspected.

| Candidate Feature | Information Needed From User |
|---|---|
| `PromptRunWorkflowContext` integration | Which prompt-run phases must share one context? Which fields are required? Should this replace existing readiness/handoff inputs or only wrap them? What scenario should fail today and pass after the change? |
| `RouteWorkflowExpectation` single source | Should `chat-gateway` import a conversation-owned projector, keep a compatibility mirror, or move the shared type to a new package? Is dependency direction allowed from gateway to conversation read model? |
| `RuntimePhaseRequirement` consumption | Should phase requirement remain report-only, appear in runtime trace, or affect runtime preparation? What evidence should cause `PrepareRuntimeExecution` to consume it? |
| artifact component promotion | Which artifact material should affect runtime behavior: vocabulary, package refs, approved bundles, capability bindings, or all of them? What must remain advisory only? |
| A2A runtime behavior | What concrete workflow needs multiple runtime agents? What budget, stop condition, aggregation rule, and failure behavior should apply? |
| websocket downstream parity | Should parity include real model/runtime adapters, or is transport-level parity enough? What provider/model and workspace scenario should be used? |

## Recovery Action

The current queue was reopened for feature selection and the first selected implementation slice is complete:

- [Structured Route Workflow Expectation Refresh Slice](./structured-route-workflow-expectation-refresh-slice.md)

Recommended next step:

```text
workItemId: select_remaining_feature_promotion_target
ownerModule: harness-plan-workflow
classification: targeted_decision_after_evidence_discovery
selectedPattern: fan_out_fan_in / expert_pool
communicationMode: local_phase_execution
goal: choose one remaining promotion target only after owner, changed artifact, scenario, runtime/public impact, and validation are named
```

Do not add new tests until the selected slice names the functionality being added.

If local evidence is still not enough after discovery, ask targeted questions with:

```text
workItemId: select_next_meaningful_feature_slice
classification: needs_user_decision
goal: choose among unresolved feature candidates using the discovery findings
```
