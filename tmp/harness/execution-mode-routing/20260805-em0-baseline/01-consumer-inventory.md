# EM0 Consumer Inventory

## Search Summary

The broad route/mode/reasoning search matched these file counts:

| Boundary      | Files |
| ------------- | ----: |
| Conversation  |    14 |
| Chat Gateway  |   101 |
| Agent Runtime |    19 |
| React         |     8 |

`AgentWorkflowRouteContract` itself appears in 10 Conversation files and 29 Chat Gateway
files. Counts are discovery signals, not deletion targets.

## Conversation Owner Inventory

### Contract and compilation

- `domain/execution/agent-workflow-route-contract.ts`
- `domain/execution/llm-route-judgement.domain-policy.ts`
- `domain/execution/agent-workflow-route-governance.domain-policy.ts`
- `domain/execution/conversation-route-governance-posture.domain-policy.ts`
- `domain/execution/route-control-plane.domain-policy.ts`
- `application/use-cases/route-instruction-request-use-case.ts`
- `application/ports/inbound/route-instruction-request.ts`

### Public projection and tests

- `read-model.ts`
- `test/agent-workflow-route-contract.test.ts`
- `test/route-control-plane-domain-policy.test.ts`
- `test/route-execution-expectation-read-model.test.ts`
- `test/route-instruction-request-use-case.test.ts`

### Classification candidates

| Field/behavior                            | EM1 candidate                                      |
| ----------------------------------------- | -------------------------------------------------- |
| request/task/control/continuation meaning | keep in Conversation                               |
| primary purpose and confidence/evidence   | keep/narrow in Conversation                        |
| topology and selected agents              | move to Agent Runtime; Gateway maps purpose        |
| model tier/provider/model                 | move to Agent Runtime                              |
| runtime tool policy                       | move to Agent Runtime owner policy                 |
| approval/control conversation meaning     | keep narrow meaning; move execution decision       |
| design-specific automatic artifacts       | remove as route trigger                            |
| compatibility route output                | compatibility-only until Gateway consumers migrate |

## Chat Gateway Consumer Inventory

### Route and execution coordination

- prompt-run opening/readiness and structured route use cases;
- route collaboration, execution base handoff, context readiness, and continuation;
- status, model response, runtime text, workspace-edit planning, approval, and review;
- runtime claim, runtime settings, runtime preparation, and dynamic workflow materialization;
- run quality observations and route decision evidence.

### Static legacy selectors

- `domain/prompt-run/runtime/prompt-run-runtime-claim-projection.ts`
  - `status_query -> ['plan']`
  - `workspace_edit_plan -> ['front', 'back']`
  - matching agent plus team `autoRoute` flow selection
- Conversation target/route topology is consumed through the broad route contract.

### Gate, workspace, and lifecycle

- `composition/gate-enforcement.providers.ts`
  - missing workspace root forces effective `enforced`;
  - matched development-open posture carries an approved workspace-root array.
- `composition/workspace.providers.ts`
  - production/default source is `UnavailableWorkspaceWriteAuthoritySourceService`.
- prompt-run cancellation domain and submission workflow
  - cancellation stops participating runs;
  - runtime route session closes exactly once in tested branches.

### Public boundaries

- Socket and CLI event parity adapters;
- public route/reply/status/trace projections;
- orchestrator/sub-agent start/update, run trace, and status snapshot events;
- no effective execution-mode or loop/pattern observation DTO exists yet.

## Agent Runtime Inventory

### Existing owner-compatible material

- execution configuration and model selection;
- runtime driver and provider selection;
- runtime session and workflow interaction;
- dynamic workflow plan/materialization and phase requirement read models;
- hard enforcement posture and final-edge runtime policies.

### Legacy aliases

`dynamic-workflow-materialization.ts` converts `front`, `frontend`, `backend`,
`implementation`, `design`, `ui`, and related scope aliases to expected output kinds. EM1
must constrain this to capability normalization; it cannot select the new execution mode,
gate posture, topology, or authority.

## React Inventory

- `src/lib/chat-client/chat-session-contract.ts` duplicates Conversation route/topology DTO
  vocabulary and defines current run events.
- `src/lib/chat-client/chat-service-client.ts` subscribes to orchestrator, sub-agent, trace,
  and status snapshot events.
- `src/lib/chat-client/use-chat-session.ts` and `chat-runtime-store.ts` join those events.
- `MissionWorkflowNavigator.tsx` renders a live orchestrator-to-sub-agent graph when active
  and otherwise renders static goal-derived lanes and Spec/Design/Code/Review/QA nodes.

The React UI is not part of the first implementation slice. D5 must approve the public
observation contract before live mode/pattern/loop rendering becomes effective.

## Migration Categories

1. Conversation purpose/control projection.
2. Agent Runtime mode/profile/workstream contracts.
3. Gateway shadow mode selection and compatibility comparison.
4. Runtime claim and work-area migration.
5. Model/reasoning/context/workflow consumer migration.
6. Approval/permission/response/quality/CLI compatibility migration.
7. Legacy Conversation runtime-field and static design/front/back selector removal.
8. D5 workflow observation projection and React UI migration.
