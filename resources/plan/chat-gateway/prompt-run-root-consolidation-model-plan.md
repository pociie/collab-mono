# Prompt Run Root Consolidation Model Plan

## Purpose

This document records the model change required before `chat-gateway` can move
from the current registry-led prompt-run lifecycle toward a persisted
`PromptRun` root.

It follows:

- [chat-gateway-responsibility-boundary.md](./chat-gateway-responsibility-boundary.md)
- [chat-gateway-domain-collaboration-interface-draft.md](./chat-gateway-domain-collaboration-interface-draft.md)
- [prompt-run-submission-collaboration-refactor-plan.md](./prompt-run-submission-collaboration-refactor-plan.md)

This is a stop-condition plan. It should be reviewed before implementation
because the change can affect run storage semantics, status projection,
approval/negotiation waiting state, and socket-visible payload timing.

## Current Model

`PromptRun` already exists as a gateway domain object, but it is not yet the
persisted lifecycle root.

Current `PromptRun` responsibilities:

- open an orchestrator run draft through `openInstruction(...)`;
- create sub-agent delegation change sets through `delegateSubAgent(...)`;
- calculate orchestrator/sub-agent transition patches;
- calculate failure and cancellation transitions;
- expose read-only `snapshot()` and `subAgentRunSelection()` from a rehydrated
  snapshot;
- expose stream trace helpers through `streamState()`.

Current `RunRegistryService` responsibilities:

- delegate storage writes through `RunStore`;
- publish orchestrator/sub-agent updates;
- append manifest snapshots to store, publisher, and session persistence;
- apply routing recommendation decisions to the quality observer;
- create orchestrator and sub-agent records through recording collaborators;
- update run records through recording collaborators;
- expose run lookup and cancellation readiness from store-backed collaborators;
- build `RunStatusSnapshot` and public status views;
- emit consensus traces.

Current `RunStore` responsibilities:

- own hot in-memory run records;
- own manifest snapshots and trace records;
- provide prompt-run lookup;
- provide consensus output candidate selection from persisted records.

The current model is therefore a hybrid:

- `PromptRun` owns some domain transition calculations.
- `RunRegistryService` owns service-level lifecycle coordination.
- `RunStore` owns actual persistence/projection state.

## Target Model

`PromptRun` should become the gateway lifecycle root only after its persisted
state contract is explicit.

Target `PromptRun` ownership:

- orchestrator/sub-agent lifecycle transition intent;
- open, delegate, wait, complete, fail, and cancel transition decisions;
- approval, negotiation, context-evidence, and pre-execution waiting state as
  domain read objects;
- run status read objects used by status projection and runtime inspection;
- stream state read objects used by publisher adapters;
- immutable snapshots for persistence, projection, and recovery.

Target `RunRegistryService` ownership:

- load or rehydrate `PromptRun` from `RunStore`;
- persist root snapshots or transition output through `RunStore`;
- call publisher ports;
- call session persistence ports;
- call quality observer ports;
- provide backward-compatible facade methods while migration is incremental.

Target `RunStore` ownership:

- store prompt-run snapshots and associated trace/manifest projections;
- no longer interpret lifecycle semantics such as scaffold-only output,
  cancellation targeting, approval waiting, or consensus eligibility directly.

## Non-Goals

This migration must not:

- change socket event names;
- change socket payload shapes;
- change `SubmitPromptRequest`;
- change `ResolveWorkspaceApprovalCommand` behavior;
- bypass `features/conversation` route decisions;
- bypass `features/agent-runtime` runtime preparation ports;
- change when workspace approval, negotiation, or context-evidence waiting is
  emitted;
- remove existing application ports before equivalent behavior is covered by
  tests and adapters.

## Required Model Decisions

### 1. Prompt Run Identity

Decision needed:

- Should the persisted root id be the orchestrator run id, the request ref id,
  or a distinct prompt-run id?

Recommended direction:

- Keep orchestrator run id as the compatibility key for the first migration.
- Introduce a distinct prompt-run id only after socket status and persistence
  readers can consume it without payload changes.

Reason:

- Existing socket and registry flows use run ids directly.
- Changing identity now would risk public payload compatibility.

### 2. Snapshot Shape

Decision needed:

- Should `PromptRunSnapshot` remain `{ orchestratorRun, subAgentRuns }`, or
  should it include approvals, negotiations, manifests, and traces?

Recommended direction:

- Keep `PromptRunSnapshot` narrow for the first phase.
- Introduce separate read objects for approval waiting, negotiation waiting,
  manifest state, and trace state.

Reason:

- A broad snapshot would couple unrelated projections too early.
- Existing store/publisher/session paths already have separate manifest and
  trace contracts.

### 3. Transition Output

Decision needed:

- Should root transition methods mutate root state or return change sets?

Recommended direction:

- Keep transition methods returning domain-named change sets first.
- Persist mutation through `RunRegistryService` until store semantics are
  migrated.

Reason:

- This preserves current behavior while moving decision logic into the root.

### 4. Waiting State

Decision needed:

- Should approval, negotiation, and context-evidence waiting become fields on
  `PromptRun`, or separate domain read objects?

Recommended direction:

- Use separate read objects first:
  - `PromptRunApprovalWaitingState`
  - `PromptRunNegotiationWaitingState`
  - `PromptRunContextEvidenceWaitingState`
  - `PromptRunPreExecutionWaitingState`

Reason:

- Waiting state is currently produced by different workflows.
- Separate read objects avoid forcing a premature aggregate snapshot.

### 5. Status Projection

Decision needed:

- Should `RunStatusSnapshot` be rebuilt from a persisted `PromptRun` root?

Recommended direction:

- Keep `RunStatusSnapshot` unchanged.
- Introduce root read methods that provide the exact inputs currently consumed
  by `RunStatusSnapshotProjection`.

Reason:

- Status projection is client-visible and should remain stable.

## Migration Phases

### Phase 1. Read-Only Root Expansion

Goal:

- Add root read objects without changing store writes.

Candidate work:

- move cancellation target inspection behind a `PromptRunCancellationReadiness`
  domain read object;
- move status candidate grouping behind prompt-run read objects;
- move consensus candidate eligibility into prompt-run read objects.

Allowed:

- rehydrate from existing run records;
- return value objects or snapshots;
- preserve all store, publisher, and socket behavior.

Not allowed:

- store `PromptRun` as the primary persisted object.

Progress:

- `PromptRunCancellationReadiness` now exists as a prompt-run domain read
  object. The application-level cancellation readiness helper still reads
  cancellation state from `RunStore`, but delegates the execution decision to
  the domain read object. Store writes, socket payloads, and registry facade
  methods remain unchanged.

### Phase 2. Transition Change Set Consolidation

Goal:

- Make `RunRegistryRecorders` ask `PromptRun` for transition change sets before
  writing through `RunStore`.

Candidate work:

- orchestrator opening;
- sub-agent delegation;
- orchestrator/sub-agent update patches;
- failure patches;
- cancellation patches.

Allowed:

- keep `RunRegistryService` as the facade;
- keep `RunStore` record shapes unchanged.

Not allowed:

- change emitted traces or update payload order.

### Phase 3. Waiting State Read Objects

Goal:

- Represent approval, negotiation, and context-evidence waiting as prompt-run
  read objects.

Candidate work:

- `PromptRunApprovalWaitingState` for workspace approval pending projection;
- `PromptRunNegotiationWaitingState` for active coordination projection;
- `PromptRunContextEvidenceWaitingState` for continuation recovery.

Allowed:

- compose existing domain approval/coordination records;
- keep socket event payloads unchanged.

Not allowed:

- merge coordination semantics into prompt-run root.

### Phase 4. Store Rehydration Boundary

Goal:

- Make `RunStore` expose a prompt-run rehydration boundary while still storing
  existing records.

Candidate work:

- `loadPromptRun(orchestratorRunId): PromptRun | undefined`;
- `savePromptRunTransition(changeSet): void` only after all payload effects are
  proven equivalent.

Allowed:

- keep old methods as compatibility facade.

Not allowed:

- remove current run record APIs until all callers migrate.

### Phase 5. Registry Facade Reduction

Goal:

- Reduce `RunRegistryService` to a persistence/projection/publisher facade.

Candidate work:

- delegate lifecycle decisions to `PromptRun`;
- keep publisher/session/quality effects in application layer;
- remove raw lifecycle decisions from registry methods.

Allowed:

- keep method names if external callers still depend on them.

Not allowed:

- make domain root call publisher, session persistence, quality observer, Nest,
  Socket.IO, or adapter code.

## Verification

Every phase must run:

```bash
npm --workspace @collab/app-chat-gateway run typecheck
npm --workspace @collab/app-chat-gateway run test -- --run
npm run fitness
```

Additional scans:

```bash
rg "@nestjs/common|@nestjs/cqrs|@Injectable|@Inject\\(" apps/components/chat-gateway/domain -n --glob '!**/*.test.ts'
rg "client\\.emit|ctx\\.client\\.emit" apps/components/chat-gateway/application -n --glob '!**/*.test.ts'
rg "application/contracts|application/ports/run" apps/components/chat-gateway -n
rg "from ['\\\"][^'\\\"]*application/ports" apps/components/chat-gateway/domain -n --glob '!**/*.test.ts'
```

Focused tests needed before any persisted-root change:

- opening an orchestrator run preserves current record and trace shape;
- sub-agent delegation preserves run id, parent id, trace, and context refs;
- cancellation preserves child/parent cancellation behavior;
- workspace approval waiting emits exactly the same approval/status updates;
- negotiation/context-evidence waiting emits exactly the same projection;
- `RunStatusSnapshot` remains byte-compatible for representative runs.

## Stop Conditions

Stop and explain before implementation if a step requires:

- a new persisted prompt-run id;
- changing `PromptRunSnapshot` to include approvals, negotiations, manifests,
  traces, or client payloads;
- changing `RunStore` storage semantics;
- changing socket event names or payloads;
- changing approval/negotiation/context-evidence waiting timing;
- moving publisher/session/quality side effects into domain objects.

## Recommendation

Start with Phase 1 only.

The safest next code change is to add one read-only prompt-run read object and
make one existing registry helper delegate to it. Do not persist `PromptRun`
as the root until read-only parity tests prove that status, approval,
negotiation, cancellation, and runtime inspection payloads are unchanged.
