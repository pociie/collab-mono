# Route Workflow Expectation Slice

## Purpose

This slice executes the `route_workflow_expectation_single_source` queue item from the Harness Loop Phase Module Feature Addition Plan.

Goal:

```text
Keep gateway route workflow projection compatible with the conversation read-model projection without collapsing ownership prematurely.
```

This packet accepts `conversation` as the source of route workflow meaning and `chat-gateway` as a compatibility handoff projection. It does not change `AgentWorkflowRouteContract`, public socket payloads, runtime preparation, or prompt-run lifecycle state.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `route_workflow_expectation_single_source` |
| `ownerModule` | `conversation` for route workflow meaning |
| `projectionOwner` | `chat-gateway` for prompt-run handoff projection |
| `acceptedBaseline` | [Chat AI Response Flow Reference](./chat-ai-response-flow-reference.md), [Loop Phase Module Extension Reference](./loop-phase-module-extension-reference.md), [Harness Loop Phase Module Feature Addition Plan](./harness-loop-phase-module-feature-addition-plan.md) |
| `capabilityGap` | A duplicated gateway projector can drift from the conversation read-model projector unless compatibility is explicitly tested and documented. |
| `contractChange` | No model contract change in this slice. Keep gateway projection as compatibility bridge. |
| `nonOwnerRules` | `conversation` owns route workflow meaning; `chat-gateway` may only project compatibility handoff/trace material; `agent-runtime` must not recalculate route meaning. |
| `compatibilityPath` | Keep the gateway compatibility projection aligned with the conversation read model; promote a single-source change only after drift or dependency-boundary evidence appears. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | Not required for the code-level compatibility packet; patch evidence is required only if emitted trace or live scenario evidence shows drift. |
| `validationCommands` | Focused conversation route expectation tests, gateway projection/submission tests, and link check. |
| `regressionHandoff` | Future patch scenario should compare emitted route trace payload against this packet when live evidence is captured. |

## Classification

| Classification | Decision |
|---|---|
| `projection_only` | selected; gateway preserves conversation projection fields except source. |
| `module_feature_slice` | not selected; current contracts can express the evidence. |
| `patch_owned_drift` | not selected; no drift is currently proven. |
| `needs_patch_evidence` | reserved for future live trace mismatch. |
| `public_contract_change` | rejected; route workflow trace remains diagnostic. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle state changes. |

## Current Compatibility Baseline

| Surface | Owner | Current Evidence | Rule |
|---|---|---|---|
| Route workflow meaning | `conversation` | `projectConversationRouteWorkflowExpectation` in `core-domain/conversation/read-model.ts` | Owns route id, request ref, route kind, topology, route-level roles, evidence kinds, output contract kinds, coordination kinds, and findings. |
| Prompt-run route workflow handoff | `chat-gateway` | `projectPromptRunRouteWorkflowExpectation` in prompt-run readiness | May project the same fields for gateway handoff with `source: gateway_route_handoff_projection`. |
| Source distinction | both | Focused regression compares projections with `source` removed. | `source` is allowed to differ; all non-source fields must match. |
| Emitted diagnostic trace | `chat-gateway` | `PromptRunSubmissionWorkflow` emits `route_workflow_expectation` under `chat_trace_event.event`. | Trace publication must preserve the expectation as diagnostic material without top-level public route payload fields. |
| Artifact expectation output marker | `conversation` meaning, `chat-gateway` projection | Both projection functions include `artifact_expectation` when the route contract control plane has artifacts. | Gateway must not recalculate artifact meaning. |

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `chat-gateway` | Must not recalculate route meaning, change output contract kind semantics, or collapse to a new source without compatibility plan. |
| `conversation` | Must not publish socket events or own prompt-run handoff sequencing. |
| `agent-runtime` | Must not classify route workflow meaning or publish route workflow traces. |
| patch/support tooling | Must not treat trace emission differences as public contract changes before `public_contract_gate`. |

## Compatibility Path

1. Keep `conversation` read-model projection as the semantic source.
2. Keep `chat-gateway` projection as a bounded handoff bridge.
3. Require focused regression whenever either projector changes.
4. If drift appears, classify it first:
   - implementation drift: patch/gateway fix;
   - missing semantic field: conversation feature slice;
   - public trace payload change: `public_contract_gate`.
5. Promote to a single imported projector only if the dependency boundary, build graph, and compatibility path are explicitly accepted.

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Conversation route workflow expectation remains stable. | `npm --prefix core-domain/conversation test -- route-execution-expectation-read-model.test.ts` | passed, 1 file / 4 tests |
| Gateway handoff projection preserves all conversation projection fields except source. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-route-workflow-expectation.test.ts` | passed, 1 file / 1 test |
| Gateway submission trace still emits route workflow expectation as diagnostic material. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-submission-workflow.test.ts` | passed, 1 file / 2 tests |
| This slice document has no broken links. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/route-workflow-expectation-slice.md` | passed, 0 issues / 0 warnings |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `conversation` owns route workflow meaning; `chat-gateway` owns handoff projection. | satisfied |
| Contract impact is explicit. | No model, public socket, runtime, or lifecycle contract change. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules prevent gateway/runtimes from owning route meaning. | satisfied |
| Compatibility path exists. | Five-step compatibility path is recorded. | satisfied |
| Validation matches scope. | Focused conversation, gateway projection, and submission trace tests passed. | satisfied |
| Patch regression need is decided. | Future live trace mismatch requires patch scenario evidence; not needed for this packet. | satisfied |
| Current state is synchronized. | README and feature addition plan link this packet. | satisfied |
| Guardrails are preserved. | No public contract, lifecycle, A2A, hard gate, or runtime behavior change. | satisfied |

## Next Action

Keep the current compatibility bridge and do not open a single-source refactor until drift evidence or dependency-boundary review requires it.

The accepted baseline is:

- `conversation` remains the source of route workflow meaning;
- `chat-gateway` keeps a handoff projection with source-only divergence;
- route workflow trace publication remains diagnostic and nested under `chat_trace_event.event`.
