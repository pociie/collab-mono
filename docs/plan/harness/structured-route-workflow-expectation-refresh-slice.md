# Structured Route Workflow Expectation Refresh Slice

## Purpose

This slice promotes the next concrete feature from [Harness Next Feature Evidence Review](./harness-next-feature-evidence-review.md).

Goal:

```text
Refresh gateway route workflow expectation after structured route readiness selects the final routed prompt.
```

`PromptRunOpeningReadiness` prepares an initial route workflow expectation from the deterministic/opening route. Later, `PromptRunStructuredRouteReadiness` may replace that route with a structured route. Before this slice, the final `routedPrompt` could change while `routeWorkflowExpectation` still described the opening route.

That made downstream handoff, interruption projection, and diagnostic trace vulnerable to stale route id, kind, topology, coordination, and evidence refs.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `structured_route_workflow_expectation_refresh` |
| `ownerModule` | `chat-gateway` |
| `acceptedBaseline` | [Route Workflow Expectation Slice](./route-workflow-expectation-slice.md), [Harness Next Feature Evidence Review](./harness-next-feature-evidence-review.md) |
| `capabilityGap` | Final structured route selection could change the routed prompt without refreshing the gateway route workflow expectation. |
| `contractChange` | Add a `RoutedPromptRequest.routeContract()` read method and refresh `PromptRunRouteCollaborationReadiness.routeWorkflowExpectation` from the final structured route contract. |
| `nonOwnerRules` | `conversation` still owns route meaning; `chat-gateway` only reprojects the final route contract for handoff/trace consistency; `agent-runtime` does not recalculate route meaning. |
| `compatibilityPath` | Existing opening readiness remains valid. If structured route collaboration is unavailable, submission trace falls back to the opening expectation. |
| `publicSurfaceImpact` | `diagnostic_only` |
| `runtimeBehaviorImpact` | `runtime_preparation` |
| `patchEvidenceDependency` | Not required for this code slice; the gap is proven by local flow inspection and focused tests. |
| `validationCommands` | Focused chat-gateway tests plus chat-gateway typecheck and harness link check. |
| `regressionHandoff` | Future live socket/CLI parity capture can compare the final route workflow trace against this slice. |

## Classification

| Classification | Decision |
|---|---|
| `module_feature_slice` | selected; `chat-gateway` changes a real handoff/diagnostic projection artifact. |
| `projection_only` | selected; the feature refreshes gateway projection from the final route contract. |
| `patch_owned_drift` | not selected; no live drift capture is required before this bounded code change. |
| `public_contract_change` | rejected; no top-level socket payload or event name changes. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle root, hard gate, or A2A behavior is introduced. |

## Changed Artifacts

| Artifact | Change |
|---|---|
| `RoutedPromptRequest` | Exposes `routeContract()` so application projections can use the final structured route contract without recalculating route meaning. |
| `PromptRunRouteCollaborationReadiness` | Reprojects `routeWorkflowExpectation` after `structuredRouteReadiness.prepare(...)` returns the final routed prompt. |
| `PromptRunSubmissionWorkflow` | Publishes route workflow diagnostic trace from final route collaboration when available, and falls back to opening expectation when unavailable. |
| Focused tests | Cover final route reprojection, workflow refs/findings preservation, diagnostic nesting, and unavailable fallback. |

## Acceptance Scenario

Given:

- opening readiness classifies a request as `model_response`;
- workflow context contributes `workflowRefs` and `findings`;
- structured route readiness later selects a `workspace_edit_plan` with `orchestrator_worker` topology and approval required.

Then:

- route collaboration snapshot uses `routeWorkflowExpectation.routeKind = workspace_edit_plan`;
- coordination includes approval and multi-agent topology evidence from the final route contract;
- workflow refs and findings from opening workflow context are preserved;
- submission trace uses the final structured route expectation when collaboration is available;
- unavailable collaboration still emits the opening diagnostic trace;
- route workflow material remains nested under `chat_trace_event.event`.

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not publish prompt-run traces or own gateway handoff sequencing. |
| `chat-gateway` | Must not recalculate route meaning; it may only project the final `AgentWorkflowRouteContract` supplied by routed prompt material. |
| `agent-runtime` | Must not infer route workflow expectation or change runtime preparation based on stale gateway diagnostics. |
| patch/support tooling | Must not treat this diagnostic refresh as a public socket contract expansion. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Route collaboration refreshes expectation from final structured route and preserves workflow refs/findings. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-route-collaboration-readiness.test.ts` | passed, 2026-07-09 |
| Submission workflow publishes final structured route diagnostic trace and preserves unavailable fallback. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-submission-workflow.test.ts` | passed, 2026-07-09 |
| Route workflow projector and structured route readiness baseline still pass. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-route-workflow-expectation.test.ts prompt-run-structured-route-readiness.test.ts` | passed, 2026-07-09 |
| Execution preparation/handoff still receives route workflow expectation through existing handoff path. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-route-execution-preparation.test.ts prompt-run-route-execution-handoff.test.ts` | passed, 2026-07-09 |
| Chat gateway type surface remains valid. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | passed, 2026-07-09 |
| Harness planning links remain valid. | `for f in docs/plan/harness/*.md; do python3 artifacts/loop-architecture/scripts/check_loop_links.py "$f" || exit 1; done` | passed, 2026-07-09 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `chat-gateway` owns the changed projection and diagnostic handoff artifacts. | satisfied |
| Contract impact is explicit. | `RoutedPromptRequest.routeContract()` is a read method; projection refresh stays diagnostic/handoff scoped. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules preserve conversation route meaning and runtime policy boundaries. | satisfied |
| Compatibility path exists. | Opening expectation fallback remains when route collaboration is unavailable. | satisfied |
| Validation matches scope. | Focused gateway tests, chat-gateway typecheck, and harness link checks passed on 2026-07-09. | satisfied |
| Patch regression need is decided. | Live socket/CLI parity remains future patch evidence, not required for this code slice. | satisfied |
| Current state is synchronized. | README, feature addition plan, current-state, and evidence review link this packet. | satisfied |
| Guardrails are preserved. | No public contract, lifecycle root, A2A behavior, or hard gate is introduced. | satisfied |

## Next Action

Keep this slice as the implemented `chat-gateway` feature promotion baseline.

Return to [Harness Next Feature Evidence Review](./harness-next-feature-evidence-review.md) for the next remaining promotion decision.
