# Chat Gateway Route Workflow Trace Publisher Boundary Slice

## Purpose

Implement the first bounded TypeScript slice found by [Chat Gateway Business Framework Plan Evidence Task](./chat-gateway-business-framework-plan-evidence-task.md).

The evidence pass compared `resources/plan/chat-gateway/` claims with the actual `apps/components/generic-sub-domain/chat-gateway/` source tree and found a real boundary drift: `PromptRunSubmissionWorkflow` published `chat_trace_event` directly with `client.emit(...)` from application code. The chat-gateway plans require application use cases to coordinate ports and domain objects while socket event names and payload envelopes stay owned by outbound publisher adapters.

This slice moves route workflow expectation trace publication behind the existing `TraceEventPublisher` port without changing the public socket event or payload shape.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `chat_gateway_route_workflow_trace_publisher_boundary` |
| `ownerModule` | `chat-gateway` |
| `acceptedBaseline` | [Chat Gateway Business Framework Plan Evidence Task](./chat-gateway-business-framework-plan-evidence-task.md), `resources/plan/chat-gateway/chat-gateway-composition-factory-migration-plan.md`, and `resources/plan/chat-gateway/prompt-run-submission-collaboration-refactor-plan.md`. |
| `capabilityGap` | Route workflow expectation trace publication was correct functionally, but application workflow code directly emitted the socket event instead of using the gateway publisher port. |
| `contractChange` | Add `tracePublisher: TraceEventPublisher` to `PromptRunSubmissionWorkflowCollaborators` and `PromptRunSubmissionCollaborations`; publish route workflow expectation traces through `TraceEventPublisher.traceEvent(...)`. |
| `nonOwnerRules` | `conversation` still owns route meaning; `agent-runtime` still owns runtime preparation/policy/driver behavior; `chat-gateway` only moves gateway diagnostic publication to its outbound port boundary. |
| `compatibilityPath` | Existing `ChatPromptClientPublisherService.traceEvent(...)` still emits `chat_trace_event` through `ChatReplySocketEvents.trace(...)`, preserving task status normalization and diagnostic nesting. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | The gap is proven by source-anchor evidence: `rg "client\\.emit|ctx\\.client\\.emit" apps/components/generic-sub-domain/chat-gateway/application -n --glob '!**/*.test.ts'` found the direct application emit before this slice and returns no production application matches after it. |
| `validationCommands` | Focused `chat-gateway` tests, direct-emit source search, chat-gateway typecheck, harness packet checker, and loop link check. |
| `regressionHandoff` | Future socket/CLI parity evidence should continue to compare `chat_trace_event.event.route_workflow_expectation`; this slice only changes the application-to-publisher boundary. |

## Classification

| Classification | Decision |
|---|---|
| `module_feature_slice` | selected; this changes `chat-gateway` TypeScript business-flow collaboration. |
| `projection_only` | selected; the route workflow expectation trace remains diagnostic projection. |
| `patch_owned_drift` | not selected; no live drift is required to fix a local source-boundary violation. |
| `public_contract_change` | rejected; no event name or top-level payload field changes. |
| `runtime_lifecycle_hardening` | rejected; no runtime policy, lifecycle, A2A, tool grant, or hook behavior changes. |

## Changed Artifacts

| Artifact | Change |
|---|---|
| `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-workflow.ts` | Replaces direct `client.emit('chat_trace_event', ...)` with `TraceEventPublisher.traceEvent(...)`. |
| `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-collaborators.ts` | Carries the trace publisher as an explicit submission collaboration dependency. |
| `apps/components/generic-sub-domain/chat-gateway/composition/prompt-run-submission.providers.ts` | Supplies the existing `ChatPromptClientPublisher` as the trace publisher. |
| Focused tests | Verify workflow code calls the publisher port and no longer emits directly while publisher tests preserve the socket envelope. |

## Acceptance Scenario

Given:

- prompt-run opening produces an initial route workflow expectation;
- route collaboration is either unavailable or returns a final structured route;
- `PromptRunSubmissionWorkflow` needs to publish the route workflow expectation diagnostic.

Then:

- the workflow calls `TraceEventPublisher.traceEvent(...)` with the route workflow expectation event;
- application code does not call `client.emit(...)` directly;
- `ChatPromptClientPublisherService.traceEvent(...)` remains the only socket envelope publisher for `chat_trace_event`;
- route workflow material remains nested under `chat_trace_event.event`;
- no public socket payload, runtime preparation, policy, tool grant, hook loading, lifecycle, or A2A behavior changes.

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not publish gateway diagnostic traces or own socket payload envelopes. |
| `chat-gateway` | Must not recalculate route meaning; it only projects the existing route workflow expectation through an outbound publisher port. |
| `agent-runtime` | Must not change runtime preparation, policy, driver, tool grant, hook, lifecycle, or A2A behavior from this diagnostic publication boundary change. |
| support/evidence tooling | Must not treat direct-emit cleanup as runtime behavior promotion. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Submission workflow delegates route workflow trace publication to the publisher port. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-submission-workflow.test.ts` | passed, 2026-07-11 |
| Submission collaborations carry the trace publisher dependency. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-submission-collaborators.test.ts` | passed, 2026-07-11 |
| Socket publisher still emits the stable `chat_trace_event` envelope. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- chat-prompt-client-publisher.service.test.ts` | passed, 2026-07-11 |
| Production application code no longer directly emits socket events. | `rg "client\\.emit|ctx\\.client\\.emit" apps/components/generic-sub-domain/chat-gateway/application -n --glob '!**/*.test.ts' \|\| true` | passed with no matches, 2026-07-11 |
| Chat-gateway type surface remains valid. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | passed, 2026-07-11 |
| Harness packet and links remain valid. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` and `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/chat-gateway-route-workflow-trace-publisher-boundary-slice.md` | passed, 2026-07-11 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `chat-gateway` owns prompt-run mediation and diagnostic publisher boundaries. | satisfied |
| Contract impact is explicit. | The changed contract is `TraceEventPublisher` collaboration wiring; no public payload contract changes. | satisfied |
| Wrong-owner risk is addressed. | Conversation route meaning and agent-runtime policy/runtime behavior remain unchanged. | satisfied |
| Compatibility path exists. | Existing `ChatPromptClientPublisherService.traceEvent(...)` and `ChatReplySocketEvents.trace(...)` preserve the socket envelope. | satisfied |
| Validation matches changed behavior. | Focused workflow/collaboration/publisher tests, direct-emit search, and typecheck passed. | satisfied |
| Patch regression need is decided. | No live parity capture is needed for this local source-boundary correction; future P3 parity remains separate. | satisfied |
| Current state is synchronized. | README, feature addition plan, current-state, and evidence task link this packet. | satisfied |
| Guardrails are preserved. | No public contract, runtime behavior, lifecycle root, A2A behavior, tool grant, hook loading, or hard gate introduced. | satisfied |

## Next Action

Do not continue the broad chat-gateway business-framework evidence pass by default. Reopen it only for a new `resources/plan/chat-gateway/` or cross-module plan claim that names a concrete source-boundary gap, patch scenario, or targeted question. Do not reopen this direct-emission boundary unless production application code again contains `client.emit(...)` or `ctx.client.emit(...)`.
