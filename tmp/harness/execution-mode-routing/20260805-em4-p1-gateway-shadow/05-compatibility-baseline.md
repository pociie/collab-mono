# EM4-P1 Chat Gateway Compatibility Baseline

## Verdict

`PASS-BASELINE` — revision `90b065e` is a clean, executable compatibility baseline for
the EM4-P1 private shadow implementation. Chat Gateway currently has no public execution
mode input or observation, the legacy Conversation route is the sole effective route, and
strict-unavailable workspace plus close-once runtime-session contracts pass.

This approves the baseline only. It does not approve P1 implementation, activate D1,
settle D2/D3, add D4 public mode input, or add D5 workflow observation/UI.

## Review Identity And Authority

- reviewed revision: `90b065e` (`feat(agent-runtime): expose inactive runtime mode ports`)
- worktree during baseline validation: clean
- reviewer: `/root/em4_p1_compat_baseline`
- product source modified: no
- commit created: no
- controlling inputs:
  - `../20260805-em4-shadow-boundary/20-gateway-shadow-integration-review.md`
  - `../20260805-em4-shadow-boundary/30-policy-security-compatibility-review.md`
  - `../20260805-em4-shadow-boundary/80-em4-shadow-boundary-fan-in.md`
  - `../20260805-em4-p0-runtime-surface/40-independent-re-review.md`

Where an earlier review and the later fan-in differ, the fan-in controls. Gateway must
extend the existing `application/ports/inbound/chat-runtime-use-case-ports.ts`; it must not
add the earlier proposed second outbound Runtime policy/profile port.

## Effective And Public Observables P1 Must Preserve

### 1. SubmitPromptRequest

Canonical file:
`application/ports/inbound/prompt-submission-use-case-ports.ts`.

Its exact field vocabulary is:

1. `teamId`
2. `userId`
3. `content`
4. `providerId?`
5. `model?`
6. `reasoningEffort?`
7. `attachments?`
8. `contextRefs?`
9. `workspacePath?`
10. `requestRef?`
11. `history`
12. `taskRef?`

P1 must not add `executionMode`, `mode`, workstreams, capabilities, posture, a profile,
transition, mismatch, or binding. `SubmittedPromptRequest` may only narrow the current
request with required `requestRef` and existing optional `workspacePath`.

Runtime nuance: `adapters/inbound/websocket/chat.gateway.ts` does not parse or strip unknown
keys. `handleSendChatPrompt()` forwards the object verbatim. P1 must not introduce a Socket
validator merely to reject `executionMode`; that would change current public behavior.
Compatibility means the TypeScript request stays unchanged and shadow never reads an
unrecognized transport key.

Direct baseline tests:

- `adapters/inbound/websocket/chat.gateway.test.ts`
- `adapters/inbound/cli/chat-prompt-cli-request.test.ts`
- `adapters/inbound/websocket/prompt-run-socket-evidence-capture.test.ts`

### 2. Socket inbound contract

Canonical file: `adapters/inbound/websocket/chat.gateway.ts`.

The namespace remains `/chat`. Existing messages and delegation remain unchanged:

- `open_session`, `publish_message`, `receive_instruction`
- `halt_execution`, `confirm_plan`, `submit_adjustment`, `close_discussion`
- `request_run_status`, `inspect_runtime`, `search_session`
- `settle_routing_recommendation`, `resolve_approval`
- `resolve_negotiation`, `resolve_coordination`, `submit_coordination_response`
- `cancel_run`, `parse_workflow_modification`, `send_chat_prompt`

P1 adds no mode message, request property, response, or publisher call.

### 3. CLI contract

Canonical files:

- `adapters/inbound/cli/chat-prompt-cli-request.ts`
- `adapters/inbound/cli/chat-prompt-cli-request.test.ts`

Accepted prompt flags remain `--content`, `--stdin`, `--team`, `--user`, `--provider`,
`--model`, `--reasoning-effort`, `--workspace`, `--file`, `--dir`, `--target-dir`,
`--attach`, `--history`, and `--task`. Existing evidence flags and `--json`/`--help` remain
unchanged. Unknown valued options are rejected by `assignOption()`.

P1 must not document or accept `--mode`, `--execution-mode`, or workstream/capability
flags. Provider/model/reasoning values remain effective legacy model inputs but are
forbidden shadow selector inputs.

Coverage gap: add a focused `--execution-mode` rejection assertion without changing parser
behavior.

### 4. RSC contract

Canonical files:

- `application/ports/inbound/chat-rsc-route-ports.ts`
- `adapters/inbound/rsc/server/chat-rsc.route.tsx`
- `adapters/inbound/rsc/server/chat-rsc-components.tsx`

The route remains `/chat.rsc`. Recognized views stay `run-status`, `trace-timeline`,
`approval`, `coordination`, and `workflow-modification`, with run status as default. P1
must not add a mode/shadow view or query field. No focused RSC route-contract test exists;
P1 review needs a source-negative or stable route/view test without modifying RSC source.

### 5. Events, traces, status, and inspection

Canonical files:

- `adapters/outbound/socket/chat-reply-socket-events.ts`
- `adapters/outbound/socket/chat-coordination-socket-events.ts`
- `adapters/outbound/socket/chat-component-socket-events.ts`
- `adapters/outbound/socket/chat-status-socket-events.ts`
- `adapters/outbound/socket/chat-prompt-client-publisher.service.ts`
- `adapters/outbound/socket/run-gateway-publisher.service.ts`

Current event vocabulary includes:

- reply/trace: `chat_reply_started`, `chat_reply_error`, `chat_reply_delta`,
  `chat_reasoning_delta`, `chat_trace_event`, `chat_reply`;
- coordination: `approval_requested`, `approval_updated`,
  `negotiation_session_started`, `negotiation_session_updated`,
  `coordination_requested`, `coordination_updated`, `coordination_resolved`;
- component/status: `chat_component_ready`, `chat_component_updated`,
  `chat_component_removed`, `run_status_snapshot`, `runtime_inspection`,
  `session_search_results`, `workflow_modification_proposed`;
- run: `orchestrator_run_started`, `orchestrator_run_updated`,
  `sub_agent_run_started`, `sub_agent_run_updated`, `run_trace_event`,
  `runtime_manifest_snapshot`.

Exact important envelopes remain:

- `chat_trace_event`: `{ event, requestRef, taskRef }`
- `run_trace_event`: `{ event: trace }`
- `run_status_snapshot`: `{ snapshot }`
- `runtime_inspection`: inspection value itself
- lifecycle: `{ run }`; manifest: `{ manifest }`

P1 adds no mode, profile, workstream, posture, capability, mismatch, policy, binding, or
shadow evidence to any payload. Generic trace types accept records, so TypeScript alone
will not prevent a leak; recursive payload-key negative tests are required.

Current status/inspection shapes are fixed by:

- `domain/prompt-run/reply/run-status-snapshot.ts`
- `domain/prompt-run/reply/prompt-run-public-status-view.ts`
- `domain/prompt-run/reply/prompt-run-runtime-inspection.ts`
- `application/use-cases/chat-prompt/run/run-status-workflow.service.ts`

The private recorder must not be reachable from status, inspection, component descriptors,
React, or a client read port. `RunGatewayPublisherService` lacks a direct unit test for its
six envelopes; P1 differential evidence must close that gap.

### 6. Legacy opening order and count

Canonical implementation:
`application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.ts`.

Effective order:

1. call `workspaceRootResolver.resolve()` once;
2. issue the server request identity once;
3. call `workspaceWriteAccessResolver.resolve()` once, unconditionally;
4. prepare workflow context using the returned evidence's workspace path;
5. call legacy `RouteInstructionRequest.conduct()` once;
6. construct the routed prompt and route workflow expectation;
7. remember the continuation snapshot once;
8. return the existing opening fields.

The returned fields remain exactly `workspacePath`, `workspaceWriteAccess`, `routedPrompt`,
`requestRef`, `workflowContext`, and `routeWorkflowExpectation`. Do not attach a shadow
result to this effective snapshot. Derive and record privately inside shadow readiness.

`prompt-run-opening-readiness.test.ts` proves one authority call and the relative order
`workspace-root -> request-ref -> workspace-write-access -> deterministic-route`. Extend
it to prove the same legacy input/order/count/output with shadow on/off. Shadow workspace
projection must not replace, skip, reorder, or duplicate the legacy call in P1.

### 7. Effective route/model/tool/workspace path

Anchors:

- `application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-workflow.ts`
- `application/use-cases/chat-prompt/prompt-run/route/prompt-run-route-collaboration-readiness.ts`
- `application/use-cases/chat-prompt/prompt-run/route/prompt-run-route-execution-preparation.ts`
- `application/use-cases/chat-prompt/prompt-run/prepared/prompt-run-prepared-route-execution.ts`
- `composition/prompt-run-submission.providers.ts`

Immutable P1 behavior:

- Conversation `RoutedPromptRequest` is the initial effective route;
- existing structured-route preparation is the only effective route refinement;
- request `providerId`, `model`, and `reasoningEffort` go unchanged to
  `modelReadiness.prepare()`;
- content, provider, model, workspace evidence, and routed prompt continue to structured
  route preparation;
- the effective route contract owns topology, selected agents, model tier, tool policy,
  approval policy, context plan, and control-plane material;
- the one legacy Runtime route session is the only execution session;
- strict-unavailable evidence is the only effective workspace access.

`prompt-run-route-collaboration-readiness.test.ts` is the main input-parity test. Do not add
a shadow value to runtime material preparation, model preparation, structured routing,
`PromptRouteCollaborationSnapshot`, or route execution. Effective call counts must match
with shadow on/off.

### 8. Legacy develop/front/back and auto-route behavior

Canonical file: `domain/prompt-run/runtime/prompt-run-runtime-claim-projection.ts`.

Current effective mapping:

- `status_query -> ['plan']`
- `workspace_edit_plan -> ['front', 'back']`
- other routes -> `[]`

Claim selection also reads assigned work areas and enabled declaration `autoRoute` values;
`prompt-run-runtime-claim-projection.test.ts` captures it. P1 must not delete or alter this
yet. It also must never feed route kind, front/back/design/develop/ui areas, assignment,
declaration flow, or `autoRoute` into shadow selection. They may be used only for one-way,
closed mismatch classification.

### 9. Strict-unavailable workspace

Anchors:

- `application/use-cases/chat-prompt/prompt-run/readiness/workspace-write-access-readiness.ts`
- `adapters/outbound/workspace-write-authority/unavailable-workspace-write-authority-source.service.ts`
- `composition/prompt-run.providers.test.ts`

Composition binds only the unavailable source. Effective evidence remains frozen,
`hasWriteAccess: false`, `source: 'unavailable'`, with no authority ref. Shadow state is
evidence only:

- no workspace capability -> `not_requested`, zero shadow authority calls;
- requested capability, no candidate -> `unavailable`;
- requested capability, candidate path -> `present_untrusted`.

Never store the path, call `bindRun`/`consume`, activate approval, mutate filesystem, or
interpret path presence as authority.

### 10. Runtime session and cancellation lifetime

Anchors:

- `prompt-run-submission-workflow.ts`
- `application/ports/outbound/run/prompt-run-cancellation-session-registry.ts`
- `adapters/outbound/memory/in-memory-prompt-run-cancellation-session-registry.ts`
- `application/use-cases/chat-prompt/run/run-cancellation-workflow.service.ts`
- `composition/prompt-run-terminal-lifetime.integration.test.ts`

P1 creates no binding cleanup lease; that is P2. Current behavior remains:

1. open exactly one Runtime route session;
2. after orchestrator preparation, register one cancellation record/AbortController;
3. pass its signal to effective execution;
4. cancel or terminal settle atomically claims and deletes the record;
5. abort and close the exact session once;
6. pre-registration failure directly closes that session once.

P1 shadow work must not create/close a route session, cancellation registry, or
AbortController; delay the cancellation reply; or alter public failure behavior.

### 11. Public surfaces and deep imports

`@collab/app-chat-gateway` is a private app package with no exports map or root/inbound/
read-model facade. P1 must not add one.

Permitted application feature boundaries are:

- Conversation through `chat-conversation-use-case-ports.ts`, importing only owner
  `/inbound` and `/read-model`;
- Runtime through `chat-runtime-use-case-ports.ts`, importing only owner `/inbound`.

Composition may import owner `/composition` paths. A composition-only provider may call
`runtimeModeUseCases()` once and inject its port facades. Domain/application code must not
deep-import Runtime/Conversation domain, application, read-model, policy/catalog, or source
paths. Do not add a second Gateway-owned Runtime policy/profile port.

## Required P1 Differential

For one identical request with shadow enabled and disabled, compare exactly:

1. effective opening fields/values;
2. legacy root/access/route calls, inputs, order, and count;
3. effective route contract, topology, selected agents, tools, and approval policy;
4. runtime material input;
5. provider/model/reasoning/model-client input and count;
6. structured-route input and count;
7. provider/model/tool/worker/MCP/shell/network/filesystem/mutation counts;
8. Runtime session open/close count and identity;
9. cancellation register/cancel/settle and public cancellation reply;
10. public Socket event order, names, and recursive payload key sets;
11. status/inspection/trace/run/component/CLI/RSC contracts;
12. legacy success/error/cancel result.

Required negatives:

- no public execution mode field or CLI flag;
- untyped Socket `executionMode` is not shadow authority;
- selector has no content/history/attachment/provider/model/reasoning/path/route/target/
  work-area/posture input;
- `deep loop`, high reasoning, front/develop/design wording cannot elevate selection;
- legacy changes affect mismatch category only;
- shadow/recorder failure changes no effective/public result;
- results preserve zero-grant, hard-safety, and final-edge-required markers;
- recorder is bounded, deeply frozen, value-free, and private;
- no prompt/path/principal/provider/model/credential/authority/gate/tool value is recorded;
- no public event/component/status/inspection/trace/CLI/RSC/package/React delta exists.

## Executed Baseline Commands

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.test.ts \
  application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-workflow.test.ts \
  adapters/inbound/websocket/chat.gateway.test.ts \
  adapters/inbound/cli/chat-prompt-cli-request.test.ts \
  adapters/outbound/socket/chat-prompt-client-publisher.service.test.ts \
  adapters/outbound/workspace-write-authority/unavailable-workspace-write-authority-source.service.test.ts \
  composition/prompt-run.providers.test.ts \
  composition/conversation-gate-envelope-boundary.test.ts \
  composition/gate-enforcement-rollback.integration.test.ts \
  composition/prompt-run-terminal-lifetime.integration.test.ts \
  composition/runtime-collaboration.providers.test.ts
```

Result: `PASS` — 11 files, 44 tests.

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
node governance/hexagonal-architecture/chat-gateway-port-boundary-fitness.mjs
node governance/public-surfaces/package-export-surface-fitness.mjs --strict
node governance/public-surfaces/root-facade-fitness.mjs --strict
node governance/public-surfaces/package-public-import-fitness.mjs --strict
node governance/public-surfaces/feature-composition-surface-fitness.mjs --strict
```

Result: `PASS` for typecheck and all fitness checks.

## Minimum P1 Review Commands

Run new shadow tests plus the baseline suite, then:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run lint
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
npm --prefix apps/components/core-domain/conversation run typecheck
npm --prefix apps/components/core-domain/agent-runtime run typecheck
node governance/hexagonal-architecture/chat-gateway-port-boundary-fitness.mjs
node governance/public-surfaces/package-export-surface-fitness.mjs --strict
node governance/public-surfaces/root-facade-fitness.mjs --strict
node governance/public-surfaces/package-public-import-fitness.mjs --strict
node governance/public-surfaces/feature-composition-surface-fitness.mjs --strict
node governance/governance-fitness.mjs
git diff --check
```

Source-negative scans, excluding tests/reports as appropriate:

```sh
rg -n "executionMode|shadow.*(chat_trace_event|run_trace_event|run_status_snapshot|runtime_inspection)" \
  apps/components/generic-sub-domain/chat-gateway/adapters \
  apps/components/generic-sub-domain/chat-gateway/application/ports/inbound

rg -n "@collab/feature-agent-runtime/(domain|application|read-model)|@collab/feature-conversation/(domain|application)" \
  apps/components/generic-sub-domain/chat-gateway/domain \
  apps/components/generic-sub-domain/chat-gateway/application

rg -n "runtimeModeUseCases" apps/components/generic-sub-domain/chat-gateway
```

The first two scans must find no prohibited production contract/import. The last may find
only the composition provider and focused tests.

## Implementation Traps

1. Socket unknown-key rejection is not the baseline; adding validation changes behavior.
2. Adding shadow fields to `PromptRunOpeningSnapshot` risks downstream trace/execution
   leakage. Record privately and keep its effective field set.
3. Never attach shadow to route collaboration; it feeds model, provider, tools, execution,
   and public trace material.
4. Do not reuse legacy route/front/back/autoRoute material as trusted shadow evidence.
5. Do not add the obsolete second Runtime port; use the existing inbound boundary.
6. Candidate path is `present_untrusted`, never authority and never observation content.
7. Do not reuse Socket patch evidence capture: it stores provider/model/workspace values.
8. Generic trace records can accept shadow data; enforce recursive negative payload scans.
9. Shadow failure must not enter `PromptRunFailureCollaboration` or effective cleanup.
10. Do not start P2 binding/cancellation lease work in P1.
11. RSC and run publisher direct coverage is weak; add evidence rather than overclaiming.

## Stop Conditions And Handoff

Return P1 if any public request/event/status/UI changes; shadow influences effective route,
provider, model, tool, workspace, approval, cancellation, or lifetime; a deep import or
Gateway policy table appears; legacy material elevates shadow state; positive authority or
value-bearing evidence is accepted; or P2/D1-D5 scope is pulled forward.

EM4-P1 may proceed against this baseline with additive private, zero-grant selection,
profile derivation, mismatch classification, and bounded recording only. It needs the
missing differential/negative coverage and an independent compatibility review before P2.
