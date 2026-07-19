# Chat Gateway Composition Factory Migration Plan

## Purpose

This document describes the next refactor step for `apps/components/chat-gateway`
after the current boundary cleanup.

The target is to move NestJS-specific use-case wiring out of
`apps/components/chat-gateway/application/**` and into the composition layer while
preserving the module's current behavior.

This is a model change, not a cosmetic rename.
Application use cases will become plain TypeScript classes, and Nest provider
factories will become responsible for injecting ports, adapters, registries, and
workflow collaborators.

## Current State

The following boundary improvements are already in place:

- production application code no longer calls `client.emit` directly;
- production application code no longer imports `adapters/**` or `composition/**`;
- socket-specific event names are owned by publisher adapters;
- gateway domain import restrictions are enforced by governance fitness;
- gateway governance currently passes.

Resolved pressure:

- application use cases no longer import `@nestjs/common` or `@nestjs/cqrs`;
- application use cases no longer use `@Injectable()` or `@Inject(...)`;
- constructor dependency wiring no longer depends on Nest metadata inside the
  application layer;
- `chat-gateway-port-boundary-fitness` now fails if production application
  files import `@nestjs/*` or use Nest decorators.

## Target Model

Application classes should be framework-independent.

Allowed in application use cases:

- constructor parameters typed as ports, registries, domain services, or
  application collaborators;
- plain methods that coordinate domain objects and ports;
- request, command, ref, snapshot, record, and port model objects that represent
  gateway application capabilities.

Not allowed in application use cases after migration:

- `@Injectable()`;
- `@Inject(...)`;
- direct import from `@nestjs/common`;
- direct import from `@nestjs/cqrs`;
- direct references to Nest provider tokens except through composition-owned
  factory functions.

Nest-specific concerns should move to:

- `apps/components/chat-gateway/composition/**`;
- `apps/components/chat-gateway/app.module.ts`;
- inbound adapters when they are true transport handlers.

## Provider Factory Shape

Preferred provider shape:

```ts
{
  provide: SomeApplicationUseCase,
  inject: [PORT_A, PORT_B, SomeRegistry],
  useFactory: (portA: PortA, portB: PortB, registry: SomeRegistry) =>
    new SomeApplicationUseCase(portA, portB, registry),
}
```

When the class is used directly as a token, the class remains the provider token
but no longer carries Nest metadata.

For large use cases, prefer extracting a named factory function in composition:

```ts
export const chatPromptWorkflowProvider = {
  provide: ChatPromptWorkflowService,
  inject: [CHAT_PROMPT_CLIENT_PUBLISHER, PromptRunSubmissionWorkflows],
  useFactory: (
    publisher: ChatPromptClientPublisher,
    submissionWorkflows: PromptRunSubmissionWorkflows,
  ) => new ChatPromptWorkflowService(publisher, submissionWorkflows),
};
```

## Migration Order

### Phase 1. Small Workflow Services

Status: completed.

Start with services that have few dependencies and already communicate through
ports:

- `RoutingRecommendationWorkflowService`;
- `RunCancellationWorkflowService`;
- `SessionSearchWorkflowService`;
- `WorkspaceApprovalResolutionWorkflowService`.

Acceptance criteria:

- application file has no `@nestjs/common` import;
- provider factory exists in composition or `app.module.ts`;
- existing tests pass without behavior changes;
- `governance-fitness` still passes.

### Phase 2. Approval And Negotiation Workflows

Status: completed.

Move medium-sized orchestration workflows:

- `WorkspaceApprovalWorkflowService` - completed;
- `WorkspaceApprovalDecisionWorkflowService` - completed;
- `NegotiationResolutionWorkflowService` - completed;
- `CoordinationWorkflowService` - completed.

Applied decision:

- `WorkspaceApprovalDecisionWorkflowService` depends on an
  application-facing `WorkspaceApprovalResolutionRequester`.
- Nest CQRS `CommandBus` stays in composition through
  `createWorkspaceApprovalResolutionRequester`.
- Existing CQRS handler behavior and emitted events are preserved by focused
  smoke tests.

### Phase 3. Prompt Run Registry And Status Projection

Status: completed.

Move:

- `RunRegistryService`;
- `RunStatusWorkflowService`.

Special care:

- `RunRegistryService` is a gateway state/projection collaborator with multiple
  outbound ports.
- Keep cancellation, quality observation, trace recording, persistence, and
  publisher behavior covered by focused tests.

### Phase 4. Prompt Submission Composition

Status: completed with composition-owned factories.

Move the broad orchestration surface last:

- `ChatPromptWorkflowService`;
- `PromptRunSubmissionWorkflows`;
- `WorkflowModificationService`.

Special care:

- `PromptRunSubmissionWorkflows` has many runtime, conversation, workspace,
  context, and session collaborators.
- Do not inline this factory into `app.module.ts` if it becomes unreadable.
  Prefer composition provider modules grouped by responsibility.

Follow-up completed:

- `PromptRunSubmissionWorkflows` is now plain TypeScript.
- Gateway workflow providers were extracted from `app.module.ts` into
  responsibility-focused composition files:
  - `composition/chat-workflow-support.providers.ts`;
  - `composition/workspace-approval.providers.ts`;
  - `composition/coordination.providers.ts`;
  - `composition/prompt-run.providers.ts`;
  - `composition/workflow-modification.providers.ts`.
- `composition/chat-workflow.providers.ts` now only aggregates those provider
  groups.
- `app.module.ts` now only declares the Nest module, websocket gateway,
  gateway-wide providers, and CQRS handlers.
- Composition factories with important boundary semantics are named and covered
  by focused tests:
  - `createWorkspaceApprovalResolutionRequester`;
  - `createWorkspaceApprovalResolutionEvents`;
  - `createPromptRunSubmissionWorkflows`.

## Current Verification

Completed after the factory migration batch:

- `npm --workspace @collab/app-chat-gateway run typecheck`;
- `npm --workspace @collab/app-chat-gateway run test -- --run`;
- `npm run fitness`.
- `chat-gateway-port-boundary-fitness` now also fails when
  `app.module.ts` contains direct provider bindings or imports provider
  implementation details from application use-cases, application ports, or
  outbound adapters.
- `chat-gateway-port-boundary-fitness` also rejects production application
  imports from `@nestjs/*` and Nest decorators such as `@Injectable()` or
  `@Inject(...)`, keeping Nest wiring at the composition or inbound adapter
  edge.

Current remaining production application framework dependency:

- none.

## Completed Model Decision: Workspace Approval Command Execution

`WorkspaceApprovalDecisionWorkflowService` currently performs two roles:

1. translate a websocket approval decision into `ResolveWorkspaceApprovalCommand`;
2. execute that command through an application-facing executor, then apply the
   resulting approval resolution to run projections.

The executor is bound to Nest CQRS `CommandBus` in composition so the existing
handler path, coordination approval resolution, and `EventBus` publications stay
unchanged.

Applied model:

- introduce `WorkspaceApprovalResolutionRequester`;
- keep `ResolveWorkspaceApprovalCommand` and its handler unchanged;
- bind the requester to Nest `CommandBus` in
  `composition/workspace-approval.providers.ts`;
- inject the requester into `WorkspaceApprovalDecisionWorkflowService`;
- preserve the current handler path so coordination approval resolution and
  `EventBus` publications keep the same behavior.

The service would depend on:

```ts
interface WorkspaceApprovalResolutionRequester {
  resolve(request: WorkspaceApprovalResolutionCommandRequest): Promise<ApprovalResolution>;
}
```

Composition would adapt Nest:

```ts
{
  provide: WORKSPACE_APPROVAL_RESOLUTION_REQUESTER,
  inject: [CommandBus],
  useFactory: (commandBus: CommandBus): WorkspaceApprovalResolutionRequester => ({
    resolve: request => commandBus.execute(new ResolveWorkspaceApprovalCommand(request)),
  }),
}
```

Guardrail:

- Do not replace `CommandBus` with direct registry calls unless the model is
  explicitly changed. Direct registry calls would bypass the existing CQRS
  handler and could change coordination event publication semantics.

## Required Fitness Change

Status: completed.

After all application use cases are migrated, update
`fitness/governance/hexagonal-architecture/layer-dependency-fitness.mjs`:

- set `applicationAllowsNest: false` for `app-chat-gateway`;
- convert the current Nest decorator warning into a hard failure.

Do this only after:

- `rg "@nestjs/common|@nestjs/cqrs|@Injectable|@Inject\\(" apps/components/chat-gateway/application --glob '!**/*.test.ts'`
  returns no production application matches;
- `npm --workspace @collab/app-chat-gateway run typecheck` passes;
- `npm --workspace @collab/app-chat-gateway run test` passes;
- `node fitness/governance/governance-fitness.mjs` passes.

## Stop Conditions

Stop and explain the model impact before continuing if any of these appear:

- a use case needs to expose new public behavior to make factory wiring possible;
- Nest lifecycle hooks are required inside an application class;
- a singleton stateful registry would change lifecycle scope under factory
  wiring;
- an inbound adapter would need to own business decisions again;
- a command bus replacement would alter CQRS event publication semantics.

## Non-Goals

This migration does not:

- rename application capabilities;
- change socket event names or payloads;
- change CQRS command behavior;
- change run registry state semantics;
- move domain decisions into composition;
- replace existing outbound adapters.

The purpose is only to make framework wiring explicit at the composition
boundary and keep application use cases as framework-independent orchestration
objects.
