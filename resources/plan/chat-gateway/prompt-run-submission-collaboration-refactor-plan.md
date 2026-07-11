# Prompt Run Submission Collaboration Refactor Plan

## Purpose

This document describes the next refactor step after the chat-gateway
composition factory migration.

The target is `PromptRunSubmissionWorkflows` and its collaboration graph:

- `apps/components/chat-gateway/application/use-cases/chat-prompt/prompt-run-submission-workflows.service.ts`
- `apps/components/chat-gateway/application/use-cases/chat-prompt/prompt-run-submission-collaborators.ts`
- `apps/components/chat-gateway/application/use-cases/chat-prompt/prompt-run-submission-workflow.ts`
- `apps/components/chat-gateway/application/use-cases/chat-prompt/prompt-run-submission-workflow-factory.ts`

This is a model change, not a mechanical provider cleanup.

The current behavior must stay intact:

- prompt intake still opens a request/task-bound run;
- route collaboration still uses `features/conversation` route decisions;
- runtime preparation still uses `features/agent-runtime` ports;
- workspace edit still goes through approval and coordination paths;
- client-visible status, trace, waiting, failure, and final-answer projection
  must not change;
- session continuation and handoff reload behavior must remain compatible.

## Current State

`PromptRunSubmissionWorkflows` is already a plain TypeScript class and no
longer depends on Nest.

However, it still holds a very broad dependency set:

- approval registry;
- negotiation registry;
- run registry;
- model settings reader;
- model client factory;
- runtime driver factory;
- runtime profile reader;
- runtime artifact reader;
- runtime execution environment;
- MCP descriptor approval cache;
- client publisher;
- context reviewer factory;
- workspace document reader;
- workspace edit applier;
- workspace root resolver;
- workspace context loader;
- routing knowledge retriever;
- session persistence resolver;
- handoff reload request store;
- conversation route instruction use case;
- runtime execution preparation use cases;
- dynamic companion preparation use cases;
- dynamic workflow consensus merger;
- negotiation session runner;
- runtime model interaction provider.

`PromptRunSubmissionCollaborators` then reshapes those dependencies into five
workflow collaborators:

- `openingReadiness`;
- `routeCollaborationReadiness`;
- `routeExecutionPreparation`;
- `preparedRouteExecution`;
- `failureResponse`.

This is better than one massive method, but the application object still acts
as a broad dependency bucket. The design documents call for reusable gateway
collaboration around prompt run, prompt route, routing context,
pre-execution interruption, workspace approval, negotiation, run status, prompt
reply, and session continuation.

## Design Gap

The current class does not clearly express the gateway collaboration domains
from `chat-gateway-domain-collaboration-interface-draft.md`.

The main symptoms are:

- prompt run lifecycle, route collaboration, runtime execution, workspace
  approval, session continuation, and failure projection are all assembled by
  one constructor;
- dependency groups are implicit positional constructor arguments;
- `PromptRunSubmissionCollaboratorsInput` mirrors infrastructure needs more
  than gateway domain collaboration;
- route execution preparation owns workspace/session/runtime material at once;
- read objects such as prompt run opening state, route execution authority, and
  execution readiness are partially present as snapshots but not yet named as
  gateway domain concepts.

## Target Model

Split the current broad submission collaborator into named collaboration
bundles that map to chat-gateway responsibilities.

### 1. Prompt Run Opening

Owns:

- workspace root resolution;
- route instruction request;
- continuable request recovery;
- request ref and task ref binding.

Candidate object:

```ts
class PromptRunOpening {
  prepare(request: SubmitPromptRequest): PromptRunOpeningSnapshot;
}
```

The existing `PromptRunOpeningReadiness` can either become this object or be
wrapped by it. The first step should preserve the current class and introduce a
thin grouping boundary around it.

### 2. Prompt Route Collaboration

Owns:

- route material readiness;
- route judgement/collaboration availability;
- runtime profile and artifact evidence;
- model client and context reviewer availability;
- routing knowledge evidence.

Candidate object:

```ts
class PromptRouteCollaboration {
  readiness(input: PromptRouteCollaborationInput): Promise<PromptRouteCollaborationAvailability>;
}
```

This object should not classify user intent itself. It should keep using
`RouteInstructionRequest` from `features/conversation`.

### 3. Prompt Route Execution Preparation

Owns:

- session persistence resolver;
- handoff reload request store;
- workspace document and context loading;
- workspace edit access surface;
- runtime execution environment;
- run hot-cache lookup.

Candidate object:

```ts
class PromptRouteExecutionPreparation {
  prepare(input: PromptRouteExecutionPreparationInput): Promise<PromptRouteExecutionPreparationSnapshot>;
}
```

The existing class already exists and should be preserved. The refactor should
focus on how it is assembled and named in the submission collaboration graph.

### 4. Prompt Run Execution

Owns:

- prepared route execution start;
- orchestrator/sub-agent run registration;
- runtime driver selection;
- dynamic companion execution;
- negotiation session opening;
- approval and coordination waiting transitions.

Candidate object:

```ts
class PromptRunExecution {
  start(input: PromptRunExecutionStart): Promise<void>;
}
```

The current `PromptRunPreparedRouteExecution` is the nearest existing object.
The first refactor step should not change behavior; it should introduce
collaboration grouping and leave method semantics unchanged.

### 5. Prompt Run Failure Projection

Owns:

- failure response publication;
- failed run patch;
- trace emission.

Candidate object:

```ts
class PromptRunFailureProjection {
  publish(input: PromptRunFailureProjectionInput): void;
}
```

The current `PromptRunFailureResponse` can remain the implementation.

### 6. Prompt Run Quality View

Owns:

- reading current run status snapshot quality;
- using pending approvals only as a read input.

Candidate object:

```ts
class PromptRunQualityView {
  current(): RunQualityProjectedSnapshot;
}
```

This avoids leaving an anonymous closure inside the submission workflow
collaborator graph.

## Proposed Refactor Phases

### Phase 1. Introduce Collaboration Bundles

Status: completed.

Create small grouping objects without changing behavior:

- `PromptRunOpeningCollaboration` - introduced;
- `PromptRouteCollaboration` - introduced;
- `PromptRouteExecutionCollaboration` - introduced;
- `PromptRunExecutionCollaboration` - introduced;
- `PromptRunFailureCollaboration` - introduced;
- `PromptRunQualityView` - introduced and covered by focused test.

Each grouping object should wrap existing classes and ports. It should not
change public socket events, DTOs, route decisions, runtime preparation, or run
state transitions.

Acceptance criteria:

- existing tests pass;
- `PromptRunSubmissionWorkflow.send(...)` behavior is unchanged;
- no new framework imports appear in `application/**`;
- no direct Socket.IO emit appears in `application/**`.

Current verification:

- `npm --workspace @collab/app-chat-gateway run typecheck`;
- `npm --workspace @collab/app-chat-gateway run test -- --run`;
- `npm run fitness`;
- application boundary scan for Nest/CQRS and direct Socket.IO emit returns no
  production matches.

### Phase 2. Replace Broad Input With Named Dependency Groups

Status: completed.

Replace `PromptRunSubmissionCollaboratorsInput` with named groups:

```ts
type PromptRunSubmissionCollaborations = {
  readonly opening: PromptRunOpeningCollaboration;
  readonly route: PromptRouteCollaboration;
  readonly routeExecution: PromptRouteExecutionCollaboration;
  readonly runExecution: PromptRunExecutionCollaboration;
  readonly failure: PromptRunFailureCollaboration;
  readonly quality: PromptRunQualityView;
};
```

This should be a structural refactor only.

Acceptance criteria:

- `PromptRunSubmissionWorkflows` no longer has 20+ constructor parameters;
- composition factory creates named groups;
- targeted tests cover collaborator grouping;
- full chat-gateway tests pass.

Completed implementation:

- introduced `PromptRunSubmissionCollaborations` as the named group object;
- introduced `PromptRunOpeningCollaborationFactory` so request-scoped
  `ContinuablePromptRequests` can still be supplied per prompt run;
- changed `PromptRunSubmissionWorkflows` to depend on
  `PromptRunSubmissionCollaborations` instead of low-level collaborators;
- changed composition factory to create the named group through
  `PromptRunSubmissionCollaborations.from(...)`.
- changed `PromptRunSubmissionCollaborationInput` from a flat dependency bucket
  into named collaboration inputs:
  - `opening`;
  - `route`;
  - `routeExecution`;
  - `runExecution`;
  - `failure`;
  - `quality`.
- each collaboration wrapper now receives only the grouped dependency surface it
  owns, while composition remains responsible for wiring the same concrete
  services into multiple groups when needed.

Current verification:

- `npm --workspace @collab/app-chat-gateway run typecheck`;
- `npm --workspace @collab/app-chat-gateway run test -- --run`;
- `npm run fitness`;
- application boundary scan for Nest/CQRS and direct Socket.IO emit returns no
  production matches.

### Phase 3. Promote Reused Read Results Into Domain-Named Objects

Status: completed.

Only after Phase 1 and Phase 2 are stable, review repeated snapshots and
primitive decisions.

Candidate promotions:

- prompt run opening snapshot -> `PromptRunOpeningSnapshot` - introduced and
  reused by `PromptRunSubmissionWorkflow`;
- route collaboration readiness snapshot -> `PromptRouteCollaborationSnapshot`
  - introduced and reused by route execution preparation/context;
- route collaboration availability -> route readiness/readiness denial object;
- quality closure -> `PromptRunQualityView`;
- run hot-cache lookup -> `PromptRunHotCache` - introduced and covered by
  focused test.

Current implementation note:

- `PromptRouteCollaborationSnapshot` now names the prepared route collaboration
  evidence passed from route readiness into route execution preparation.
- `PromptRouteCollaborationInput` and `PromptRouteCollaborationAvailability`
  now name the submission workflow's route collaboration contract without
  making `PromptRunSubmissionWorkflow` inspect implementation method
  signatures.
- `PromptRunRouteExecutionPreparationInput`, `PromptRunExecutionStart`, and
  `PromptRunFailurePublication` now name the route execution preparation, run
  execution start, and failure publication contracts used by the submission
  workflow.
- `WorkspaceEditAccessBoundaryResolutionInput`,
  `WorkspaceEditPlanningPreparationInput`, and
  `WorkspaceEditApprovalReviewInput` now name the workspace edit approval
  mediation contracts used by `WorkspaceEditApprovalContext`.
- `WorkspaceEditRunOpeningInput`,
  `WorkspaceEditRouteControlNegotiationInput`,
  `WorkspaceEditRuntimePreparationInput`,
  `WorkspaceEditPreExecutionInterruptionInput`, and
  `WorkspaceEditPlanCreationInput` now name the workspace edit planning
  contracts used by `WorkspaceEditPlanningContext`.
- Workspace edit planning now uses the concrete `PromptRunLookup` read type
  instead of deriving it from `PromptRunLookupReader['promptRunLookup']`.
- `ModelReplyRunOpeningInput`, `ModelReplyRouteControlNegotiationInput`,
  `ModelReplyRuntimePreparationInput`,
  `ModelReplyPreExecutionInterruptionInput`, and
  `ModelReplyAnswerGenerationInput` now name the model reply execution context
  contracts.
- `StatusReportRunOpeningInput`, `StatusReportRuntimePreparationInput`,
  `StatusReportPreExecutionInterruptionInput`, and
  `StatusReportAnswerGenerationInput` now name the status report execution
  context contracts.
- `RuntimeTextResponseGenerationInput`, `UnifiedRuntimeTextStreamInput`, and
  `RuntimeTextCompletionInput` now name the runtime text streaming and
  completion contracts.
- `PromptRunContextReadinessInput`,
  `PromptRunOrchestratorRunOpeningInput`, and
  `PromptRunOrchestratorContextTraceRecordingInput` now name the prompt run
  context opening and trace recording contracts.
- `PromptRunRuntimeClaimBindingInput` and
  `PromptRunRuntimeClaimBindingResult` now name runtime claim binding
  collaboration without method-signature extraction.
- `PromptRunRuntimeArtifact`, `PromptRunLookup`,
  `RuntimeExecutionPreparation`, `DynamicWorkflowConsensusMergeDecision`,
  `CoordinationNegotiationSessionRecord`, `ConversationRequestRef`, and
  `PromptRunHandoffReloadLoad` are now used directly where those read/decision
  concepts already exist.
- `PromptRunContextAssemblyTracesInput` was introduced in the prompt-run domain
  so application trace recording no longer extracts partial input types from a
  static method signature.
- Production `apps/components/chat-gateway/application/**` now has no remaining
  `Parameters<>` or `ReturnType<>` method-signature extraction.
- Production `apps/components/chat-gateway/application/**` now has no remaining
  `type X = typeof implementationFunction` collaboration aliases. Function
  overrides used by prompt route answering, status/model reply generation,
  structured route resolution, runtime manifest preparation, workspace edit
  planning, dynamic workflow review, negotiation opening, and pre-execution
  interruption resolution now use named input/command types and role
  interfaces instead.
- Model reply, status report, and workspace edit orchestration now name their
  child workflow roles directly instead of depending on
  `Pick<ConcreteStep, 'method'>` contracts for run opening, runtime
  preparation, route-control negotiation, pre-execution interruption,
  answer generation, access-boundary resolution, planning preparation, and
  approval review. This keeps the orchestration objects aligned with gateway
  collaboration roles while preserving the same concrete default
  implementations.
- Prompt-run route collaboration and route execution now name their internal
  child workflow roles directly:
  - `PromptRunRuntimeMaterialPreparer`;
  - `PromptRunModelPreparer`;
  - `PromptRunStructuredRoutePreparer`;
  - `PromptRunExecutionContextOpener`;
  - `PromptRunRuntimeClaimSelector`;
  - `PromptRunRouteExecutionReadinessPreparer`;
  - `PromptRunStartedPublisher`;
  - `PromptRunRouteAnswerer`.
- Prompt-run execution context and runtime material readiness now avoid
  partial concrete-class contracts by using role interfaces:
  - `PromptRunRuntimeArtifactPreparer`;
  - `PromptRunRoutingMaterialPreparer`;
  - `PromptRunContextPreparer`;
  - `PromptRunOrchestratorOpener`;
  - `PromptRunContextHydrator`;
  - `RuntimeClaimReadiness`;
  - `PromptRunRuntimeClaimBinder`.
- Model reply, status report, and workspace edit runtime preparation now share
  `PromptRunRuntimePreparer`, and workspace edit pre-execution interruption
  now uses `PromptRunPreExecutionInterruptionPublisher`. These contracts keep
  wrapper objects tied to gateway roles instead of depending on
  `Pick<PromptRun..., 'prepare' | 'publish'>` method slices.
- Pre-execution interruption resolution now names its child roles with
  `PreExecutionInterruptionReplyPublisher` and
  `PreExecutionInterruptionNegotiationOpener` instead of depending on
  concrete reply-delivery or negotiation-opening method slices.
- Status report answer generation now uses `StatusReportResponseCompleter`
  and `StatusReportPublicStatusReader` to express completion and status-view
  collaboration without extracting methods from concrete helper objects.
- Runtime manifest recording now names the required settlement read surface as
  `RuntimePreparationSettlement`, preserving the same domain settlement reads
  without using `Pick<PromptRunRuntimePreparationSettlement, ...>`.
- Workspace edit approval review collaborator overrides now use role
  interfaces for planning review publication, dynamic workflow review,
  consensus gate publication, approval negotiation opening, approval gate
  publication, and approval waiting publication. Test override points remain
  available, but they no longer expose `Pick<WorkspaceEdit..., 'method'>`
  contracts.
- Chat prompt client projection dependencies now use named publisher roles
  from the outbound publisher port instead of `Pick<ChatPromptClientPublisher,
  ...>` capability slices. The role surface includes reply start/error/stream
  completion, negotiation and coordination start, approval request trace, and
  run projection publishing where needed. This keeps client-visible projection
  dependencies aligned with the gateway collaboration language while
  preserving the same socket event names and payloads.
- Production application use cases no longer depend on the full
  `ChatPromptClientPublisher` surface. Prompt-run, runtime text, workspace
  edit, approval, negotiation, cancellation, routing recommendation, and
  coordination workflows now depend on narrow domain collaboration roles such
  as `RouteAnswerPublisher`, `WorkspaceEditApprovalPublisher`,
  `RuntimeAnswerPublisher`, `RuntimeTextStreamPublisher`,
  `WorkspaceEditPlanningPublisher`, `RunCancellationPublisher`,
  `RoutingRecommendationPublisher`, `WorkspaceApprovalConclusionPublisher`,
  `NegotiationResolutionPublisher`, and `CoordinationWorkflowPublisher`.
  Composition can still bind the same concrete socket publisher, but each
  application object now declares only the client projection behavior it owns.
- `ApprovalRequests`, `ApprovalQueue`, `NegotiationSessions`,
  `PromptRunIdentities`, and `PromptRunStatuses` now name the registry-backed
  collaboration roles used by prompt run application flows. Chat-prompt
  collaborators no longer expose `ApprovalRegistryService`,
  `NegotiationRegistryService`, or `RunRegistryService` in their production
  input contracts.
- Chat-gateway port boundary fitness now enforces the same rule for production
  application use cases: production workflows must not reference
  `*RegistryService` implementation types outside the registry implementation
  files themselves. They must depend on registry role interfaces instead.
- `CoordinationSessions`, `CoordinationRuns`, `WorkspaceApprovalRuns`,
  `RunStatusApprovals`, `RunStatusNegotiations`, `RunStatusRuns`,
  `RunCancellationRuns`, `RunCancellationApprovals`,
  `RunCancellationPromptRefs`, `RoutingRecommendationDecisions`, and
  `RoutingRecommendationRunStatus` now narrow workflow service constructor
  dependencies to the gateway role each service actually needs.
- `PromptRunSubmissionWorkflow` and its collaboration wrappers no longer use
  implementation method `Parameters<>`/`ReturnType<>` extraction for prompt run
  opening, route collaboration, route execution preparation, run execution, or
  failure publication.
- Production `apps/components/chat-gateway/application/**` now has no remaining
  prompt-run or workspace-edit implementation method-slice contracts such as
  `Pick<PromptRun..., 'prepare'>`, `Pick<PromptRun..., 'open'>`,
  `Pick<PromptRun..., 'select'>`, `Pick<PromptRun..., 'publish'>`, or
  `Pick<PromptRun..., 'hydrate'>`, nor workspace review method slices such as
  `Pick<WorkspaceEdit..., 'publish'>`, `Pick<WorkspaceEdit..., 'open'>`, or
  `Pick<WorkspaceEdit..., 'conduct'>`.
- Production chat-prompt use cases now have no remaining
  `Pick<ChatPromptClientPublisher, ...>` dependencies. Remaining `Pick` usage
  in that area is limited to DTO/read-object narrowing such as prompt route
  answer target, context-readiness input, and runtime claim settings.
- The remaining prompt-run read-surface `Pick` usage was promoted into named
  domain or gateway read contracts:
  - `PromptRouteAnswerTargetSource`;
  - `PromptRunContextRequest`;
  - `PromptRunContinuationSignalSource`;
  - `PromptRunContextEvidenceSettings`;
  - existing domain `PromptRunRuntimeClaimSettings`.
- `apps/components/chat-gateway/domain/prompt-run/**` no longer uses
  `Pick<>`, `ReturnType<>`, or `Parameters<>` to derive reusable domain read
  surfaces or method inputs. The affected surfaces now use explicit domain
  names such as `PromptRunCompletionDecision`,
  `PromptRunContinuationLoadedTraceInput`,
  `RuntimePreparationInterruptionProjection`, and
  `RuntimePreparationContextReviewProjection`.
- route collaboration readiness compatibility aliases were removed after
  internal consumers moved to `PromptRouteCollaborationSnapshot` and
  `PromptRouteCollaborationInput`.
- The availability step is still provided by the existing domain
  `PromptRunRouteCollaborationAvailability`; do not replace it until the ready
  and unavailable cases can be named without changing runtime behavior.

Current verification:

- `npm --workspace @collab/app-chat-gateway run typecheck`;
- `npm --workspace @collab/app-chat-gateway run test -- --run`;
- `npm run fitness`;
- application boundary scan for Nest/CQRS and direct Socket.IO emit returns no
  production matches.

Stop before this phase if the object names would alter public DTOs or runtime
behavior.

### Phase 4. Review Root Object Need

Status: deferred.

Only after collaboration groups are explicit, decide whether a `PromptRun` root
object should exist in `apps/components/chat-gateway/domain/prompt-run`.

This is a larger model change. Do not introduce it while still depending on
broad DTO mutation paths.

Questions to answer before implementation:

- Which lifecycle transitions are truly gateway-owned?
- Which state remains in `RunRegistryService`?
- Which read objects are needed by run status, approval, negotiation, and
  runtime inspection?
- How will existing socket projections remain byte-for-byte compatible?

Current decision:

- Do not introduce a new `PromptRun` root in this refactor.
- The submission workflow now depends on named collaboration contracts, but
  persisted run state, hot-cache lookup, and public status projection are still
  owned by the existing run registry/collaboration ports.
- Introducing a root now would require deciding ownership of lifecycle
  transitions, status snapshots, approval/negotiation waiting state, and socket
  projection compatibility together. That is a larger domain model change than
  the current collaboration-interface refactor.
- Revisit this only after prompt run lifecycle state can be expressed as a
  stable read object shared by run status, approval, negotiation, and runtime
  inspection without changing emitted payloads.

Phase 4A progress:

- A read-only `PromptRun` rehydration path now exists. It accepts existing
  orchestrator/sub-agent run records as a `PromptRunSnapshot` and exposes a
  `PromptRunSubAgentRunSelection` read object.
- `RunStoreService.consensusOutputsFor` now delegates sub-agent candidate
  selection through that read object while keeping existing storage semantics
  and output shape unchanged.
- This is not yet a persisted prompt-run root. Run records, hot-cache lookup,
  status snapshots, approvals, negotiations, and socket projections remain on
  their existing contracts.

## Stop Conditions

Stop and explain the model impact before code changes if any refactor requires:

- changing socket event names or payload shapes;
- changing `SubmitPromptRequest`;
- changing `ResolveWorkspaceApprovalCommand` or CQRS handler behavior;
- bypassing `features/conversation` route decisions;
- bypassing `features/agent-runtime` runtime preparation ports;
- changing when workspace approval, negotiation, or context evidence waiting is
  emitted;
- changing `RunRegistryService` storage semantics;
- introducing a new `PromptRun` root with persisted state.

## Verification Plan

Every implementation phase should run:

```bash
npm --workspace @collab/app-chat-gateway run typecheck
npm --workspace @collab/app-chat-gateway run test -- --run
npm run fitness
```

Additionally run these scans:

```bash
rg "@nestjs/common|@nestjs/cqrs|@Injectable|@Inject\\(" apps/components/chat-gateway/application -n --glob '!**/*.test.ts'
rg "client\\.emit|ctx\\.client\\.emit" apps/components/chat-gateway/application -n --glob '!**/*.test.ts'
rg "type [A-Za-z0-9]+ = typeof|export type [A-Za-z0-9]+ = typeof|Parameters<|ReturnType<" apps/components/chat-gateway/application -n --glob '!**/*.test.ts'
find apps/components/chat-gateway/application/use-cases -type f -name '*.ts' ! -name '*.test.ts' ! -name '*.spec.ts' ! -path '*/registry/*' ! -name 'run-registry.service.ts' | sort | xargs rg "\\b[A-Za-z]+RegistryService\\b"
```

All scans should return no production application matches. Registry classes may
still exist as implementation objects; the scan guards against broad registry
types leaking into workflow constructors, collaboration input contracts,
imports, or role surfaces.

## Recommendation

Start with Phase 1 only.

Do not introduce a new `PromptRun` root yet. The current system already has many
well-tested application collaborators. The safest next move is to make the
collaboration groups explicit while preserving all existing classes and
behavior.

After Phase 1, evaluate whether `PromptRunSubmissionWorkflows` can depend on
six named collaboration objects instead of 20+ low-level collaborators. That
would move the module closer to the domain collaboration draft without forcing
a premature aggregate model.
