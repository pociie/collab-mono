# Harness Execution Mode Routing Implementation Plan

## Purpose

이 문서는 harness engineering 실행을 요청 목적에 맞는 네 가지 실행 모드로
분리하고, 현재 `conversation`에 과도하게 집중된 runtime routing 책임을
`chat-gateway`와 `agent-runtime`의 소유권에 맞춰 이동하기 위한 실행 로드맵이다.

목표 모드는 다음과 같다.

1. `communication`: 간단한 커뮤니케이션과 설명
2. `single_task`: 한 번에 끝나는 단순 작업 지시
3. `loop`: 계획에 따라 진행하는 반복 실행
4. `deep_loop`: 루프 중 고수준 추론, 복합 workflow, bounded worker가 필요한 실행

이 계획의 핵심은 mode가 권한을 직접 부여하는 것이 아니다. 선택된 mode가 필요한
capability를 요청하고, owner policy가 capability별로 `allow`,
`allow_degraded`, `require_context`, `require_approval`, `block`을 결정한다.
Workspace를 요구하지 않는 요청은 workspace gate를 우회하지 않고
`not_requested` 또는 `not_applicable`로 통과한다. 실제 workspace mutation은
검증된 positive authority 없이는 어떤 mode에서도 실행하지 않는다.

이 계획 자체는 source edit, public payload 변경, positive authority, provider/tool
grant, G3 activation을 승인하지 않는다. 각 변경은 아래 gate와 bounded slice를
통과해야 한다.

## Request Classification

- Primary classification: `cross_module_execution_roadmap`
- Supporting classifications:
  - `conversation_responsibility_reduction`
  - `runtime_execution_mode_feature`
  - `gateway_policy_composition`
  - `workspace_independent_execution`
  - `legacy_route_migration`
  - `validation_loop`
- Governance fit: `XL`
- Current plan status: `active`
- Current implementation status: `EM5-G2B dormant direct execution implemented and accepted`
- EM5 preflight result: `RETURN-REMEDIATE`; no effective execution mode is active yet
- Auto-route prerequisite: independent `PASS-AUTO-ROUTE-EVIDENCE`; the actual selected
  declaration fact refines only private mismatch evidence and cannot affect execution
- D1 decision: independent `PASS-D1-INTERNAL-ACTIVATION` over exact decision commit `3405b4e`
- Communication source preflight: `RETURN-MODEL-AUTHORITY`; Gateway cannot own concrete tier
  selection or claim unenforced budgets
- D1M amendment: independent `PASS-D1M-MODE-MODEL-AUTHORITY` and `PASS-D1M-SECURITY` over
  exact decision commit `64d4880`; Agent Runtime owns exact model selection and budget admission
- D1M owner implementation: independent `PASS-D1M-OWNER-IMPLEMENTATION` and
  `PASS-D1M-OWNER-SECURITY`; exact catalog selection, one-attempt admission, descriptor-safe input,
  and finite `provider:slot:1..32` routing references are implemented in Agent Runtime
- Gateway communication activation preflight: three independent `PASS-READY` results over provider
  mapping, pre-opening lifecycle placement, and the final acceptance matrix
- Activation decomposition: EM5-G1 dormant model preparation, EM5-G2 dormant direct execution,
  then EM5-G3 atomic private-flag activation
- EM5-G1 result: independent `PASS-EM5-G1-DORMANT-MODEL-PREPARATION` and
  `PASS-EM5-G1-SECURITY`; the Gateway-local owner alias, deterministic private provider-slot
  mapping, strict transcript/auth preparation, one-shot receipt, and fail-closed non-global
  endpoint admission are accepted while production submission remains untouched
- EM5-G2 preflight: lifecycle and adversarial boundaries are `PASS-READY`; the model seam returned
  because resolved reasoning and an explicit one-turn bound did not reach the OpenAI SDK edge
- EM5-G2A result: independent `PASS-EM5-G2A-OPENAI-ADAPTER-GUARANTEE` and
  `PASS-EM5-G2A-SECURITY`; the outbound adapter now preserves resolved reasoning and supplies
  `maxTurns: 1` to every OpenAI structured, text, and streaming run
- EM5-G2B result: independent `PASS-EM5-G2-DORMANT-DIRECT-EXECUTION` and
  `PASS-EM5-G2-SECURITY`; canonical transcript binding, one bounded streaming invocation,
  cancellation/session settlement, and a cancellation-safe terminal commit are implemented in a
  manually constructed executor that remains absent from production composition and submission
- G2 decomposition: EM5-G2A adapter guarantee, EM5-G2B dormant direct execution, then EM5-G3
  atomic private-flag activation
- Current executable slice: EM5-G3 only; effective `communication` remains inactive until EM5-G3,
  the live no-workspace matrix, and `PASS-COMMUNICATION-ACTIVATION`
- Default public contract impact: `none`
- Eventual public contract impact: separate decision required before explicit Socket/CLI
  `executionMode` input or breaking read-model changes
- Existing plan dependency: gate-policy rebootstrap G0-G2 foundation at commit
  `438d71358707c86d812e2adeabb97d8163dbdd3d`
- Positive workspace authority dependency: corrected Decision B packet `133` requires a
  fresh independent review over its current bytes and a valid decision record before use

## Source Documents And Evidence

### Architecture And Governance

- [Project Structure](../../architecture/project-structure.md)
- [Module Operating Model](../../architecture/module-operating-model.md)
- [Agent Workflow](../../operations/agent-workflow.md)
- [Loop Architecture](../../../artifacts/loop-architecture/README.md)
- [Loop Governance](../../../artifacts/loop-architecture/core/loop-governance.md)
- [Loop Execution Guardrails](../../../artifacts/loop-architecture/core/loop-execution-guardrails.md)
- [Pre-Route Workflow Resolution](../../../artifacts/loop-architecture/core/pre-route-workflow-resolution.md)
- [Agent Composition Governance](../../../artifacts/loop-architecture/core/agent-composition-governance.md)
- [Execution Provenance Governance](../../../artifacts/loop-architecture/core/execution-provenance-governance.md)
- [Source Control Governance](../../../artifacts/loop-architecture/core/source-control-governance.md)

### Existing Plans

- [Harness Gate Policy Rebootstrap](../harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md)
- [Harness Loop Phase Module Feature Addition Plan](../harness/harness-loop-phase-module-feature-addition-plan.md)
- [Chat AI Response Flow Reference](../harness/chat-ai-response-flow-reference.md)

### Current Source Evidence

- `conversation/domain/execution/agent-workflow-route-contract.ts`
- `conversation/application/use-cases/route-instruction-request-use-case.ts`
- `conversation/domain/execution/agent-workflow-route-governance.domain-policy.ts`
- `chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.ts`
- `chat-gateway/composition/gate-enforcement.providers.ts`
- `chat-gateway/application/ports/inbound/prompt-submission-use-case-ports.ts`
- `agent-runtime/domain/decision-gate/runtime-enforcement-posture.ts`
- `chat-gateway/adapters/outbound/workspace-write-authority/unavailable-workspace-write-authority-source.service.ts`
- `agent-runtime/read-model.ts`
- `chat-gateway/domain/prompt-run/runtime/prompt-run-phase-projection.ts`
- `chat-gateway/domain/prompt-run/runtime/prompt-run-phase-observation-projection.ts`
- `react/src/lib/chat-client/chat-session-contract.ts`
- `react/src/lib/chat-client/chat-runtime-store.ts`
- `react/src/pages/workspace/components/workflow/MissionWorkflowNavigator.tsx`

Generated run evidence belongs under
`tmp/harness/execution-mode-routing/<run-id>/`. It is run-local evidence and must not be
treated as reusable architecture or product authorization merely because a plan links it.

## Current Pressure

### Symptom 1. Conversation Owns Runtime Decisions

`AgentWorkflowRouteContract` currently combines conversation intent with workflow
topology, selected agents, model selection, tool policy, approval policy, governance
outcome, control surfaces, and trace policy. This prevents each owner from changing its
own policy independently and causes gateway consumers to depend on a large route object.

### Symptom 2. Duplicate Route Decision Paths

The route use case supports deterministic intent routing and structured LLM judgement,
then recompiles both into one broad contract. Adding four more mode branches here would
increase duplicate decisions instead of reducing them.

### Symptom 3. Workspace Presence And Authority Are Conflated

Some conversation compilation paths infer write access from a non-empty workspace path.
The gateway, conversely, resolves workspace write authority before it knows whether the
selected execution needs workspace access. A path is not authority, and absence of a path
is not a reason to block a model-only request.

### Symptom 4. Development Posture Is Workspace-Bound

The current gateway posture mapper falls back to `enforced` when no workspace root is
present. The runtime development posture also requires approved workspace roots and is
currently an empty-allowlist strict-parity implementation. Therefore the current posture
cannot be reused as an execution-mode switch.

### Symptom 5. Positive Workspace Authority Is Not Available

The configured workspace authority source returns `unavailable` for prepare, bind, and
consume. A new mode must not synthesize or imply authority to bypass this state.

### Symptom 6. Legacy Design And Development Labels Still Select Runtime Shape

Current behavior contains implicit route-to-specialty mappings such as UI/design signals
selecting design artifacts or an orchestrator topology and `workspace_edit_plan` selecting
`front` and `back` work areas. These labels mix three different concerns: execution
intensity, specialist workstream, and gate posture. Defining four new modes without an
explicit removal contract would allow both routing systems to remain authoritative.

### Symptom 7. The Workflow UI Does Not Yet Expose The Effective Loop Architecture

The React workspace currently has a live orchestrator-to-sub-agent graph and status
animations, but its fallback lanes and Spec/Design/Code/Review/QA graph are statically
shaped from goal order. The client cannot yet distinguish the selected execution mode,
phase architecture pattern, loop boundary, task boundary, nested pattern, or follow-up loop
relationship from one versioned public read model. A UI-only inference would make planned,
selected, and actually running architecture indistinguishable.

## Target State

```text
prompt or harness request
  -> ConversationPurposeDecision
  -> Gateway ExecutionModeResolver
  -> WorkstreamCapabilitySelection
  -> RuntimeCapabilityRequest
  -> owner policy evaluations
  -> EffectiveHarnessExecutionEnvelope
  -> Agent Runtime preparation and final-edge enforcement
  -> Gateway WorkflowObservationProjection
  -> versioned snapshot and ordered deltas
  -> React AgentWorkflowViewModel
  -> value-free mode/gate evidence
```

Four concepts remain separate.

| Concept                       | Owner                              | Purpose                                                                                  |
| ----------------------------- | ---------------------------------- | ---------------------------------------------------------------------------------------- |
| `ConversationPurpose`         | Conversation                       | Describes communication, task, loop, or workflow-control meaning.                        |
| `HarnessExecutionMode`        | Agent Runtime, selected by Gateway | Describes how intensively AI and workflow execution should operate.                      |
| `RuntimeWorkstreamCapability` | Agent Runtime, selected by Gateway | Describes which specialist capability the selected mode may need.                        |
| `GateEnforcementPosture`      | Owner policy, mapped by Gateway    | Describes whether development gates are enforced or observed under an approved campaign. |

No conversion may treat an execution mode, workstream capability, or gate posture as an
authority grant. A workstream label cannot select execution topology, and a gate posture
cannot select either a mode or a workstream.

## Module Role And Ownership

### Conversation

Owns:

- request, instruction, continuation, approval, cancellation, and recovery meaning;
- communication/task/loop/workflow-control purpose classification;
- confidence and evidence for that purpose;
- conversation-owned settlement and correlation refs;
- a narrow immutable purpose/control read model.

Does not own:

- provider or model selection;
- reasoning effort;
- runtime agent selection;
- orchestrator/worker topology;
- tool, filesystem, network, or workspace authority;
- gate posture or mode policy;
- design-specific artifact or UI control-surface generation.

### Chat Gateway

Owns:

- transport-to-application conversion;
- trusted explicit mode, continuation mode, and auto-purpose precedence;
- mode policy catalog and gateway anti-corruption mapping;
- capability evaluation orchestration;
- conditional workspace authority resolution;
- prompt-run mode/session binding;
- compatibility projection while legacy route consumers are migrated;
- versioned, value-safe workflow observation snapshots and ordered deltas for UI clients;
- private, value-free gate and mode evidence recording.

Does not own:

- conversation classification rules;
- runtime model/provider/tool business policy;
- workspace authority issuance semantics;
- SDK or CLI enforcement internals.
- React graph layout, animation, selection, or accessibility behavior.

### Agent Runtime

Owns:

- `HarnessExecutionMode` domain language;
- runtime execution profiles and allowed mode transitions;
- model tier, reasoning effort, workflow topology, and bounded budgets;
- runtime capability request and effective profile derivation;
- tool, provider, host, network, sandbox, lifecycle, and final-edge enforcement;
- direct, one-shot, loop, and orchestrated-loop execution semantics.
- immutable mode, phase-pattern, loop-scope, task-scope, agent-state, dependency, fan-in,
  and follow-up relationship read models.

Does not own:

- conversation intent or chat history;
- Socket/CLI payloads;
- workspace authority source implementation;
- user approval conversation state.
- transport DTOs or React presentation state.

### React Application

Owns:

- projection DTO normalization into a UI-only workflow view model;
- graph layout, scope containers, selection, zoom/collapse, detail panels, and responsive
  behavior;
- status animation, reduced-motion behavior, labels, legends, focus order, and other
  accessibility semantics;
- reconnect/resync presentation and stale-observation indicators.

Does not own:

- mode, pattern, agent, workstream, topology, loop, or gate selection;
- inference of concurrency, dependencies, loop transitions, or completion from timestamps
  or prompt text;
- reconstruction of missing private policy or authority material;
- provider, tool, workspace, lifecycle, or orchestration policy.

### Dependency Direction

- Conversation must not depend on Agent Runtime.
- Agent Runtime must not depend on Conversation.
- Chat Gateway may consume their explicit public surfaces and map between their contracts.
- Application layers must not import concrete adapters.
- Domain layers must not import NestJS, SDK, transport, filesystem, or environment code.

## Execution Mode Contract

```ts
type HarnessExecutionMode = 'communication' | 'single_task' | 'loop' | 'deep_loop';

interface RuntimeExecutionProfile {
  readonly mode: HarnessExecutionMode;
  readonly modelTier: 'small' | 'default' | 'strong';
  readonly reasoningEffort: 'low' | 'medium' | 'high';
  readonly workflow: 'direct' | 'single' | 'loop' | 'orchestrated_loop';
  readonly workspaceRequirement: 'none' | 'optional' | 'required';
  readonly capabilityRequests: readonly RuntimeCapabilityRequest[];
  readonly workerBudget: number;
  readonly retryBudget: number;
  readonly loopBudget: number;
}
```

The final implementation may refine names, but it must preserve these distinctions and
must not add a neutral shared-contract directory that hides ownership.

## Workstream Capability And Execution Envelope

`design`, `develop`, `front`, and `back` are not additional execution modes. They are
normalized specialist capabilities that may be requested inside one of the four execution
modes.

```ts
type RuntimeWorkstreamCapability =
  | 'planning'
  | 'design'
  | 'implementation'
  | 'frontend_implementation'
  | 'backend_implementation'
  | 'review';

type GateEnforcementPosture = 'enforced' | 'development_open';

interface EffectiveHarnessExecutionEnvelope {
  readonly execution: RuntimeExecutionProfile;
  readonly workstreams: readonly RuntimeWorkstreamCapability[];
  readonly enforcementPosture: GateEnforcementPosture;
  readonly workspace: WorkspaceCapabilityState;
}
```

Rules:

- Mode selection answers _how the work runs_; workstream selection answers _which bounded
  specialist capability is needed_.
- `communication` selects no implementation workstream by default.
- `single_task` may select one bounded workstream such as `design`, `implementation`,
  `frontend_implementation`, or `backend_implementation` when task evidence and capability
  policy require it.
- `loop` may select phase-specific workstreams, but the loop owns their ordering and
  review points.
- `deep_loop` may coordinate multiple workstreams within explicit worker, cost, retry, and
  fan-in budgets.
- A legacy label such as `develop`, `development`, `developer`, `front`, `frontend`,
  `back`, `backend`, `design`, or `ui` may be accepted temporarily only by an Agent Runtime
  normalization adapter. It cannot directly select the execution mode, model tier,
  topology, gate result, or workspace authority.
- `develop` normalizes to generic `implementation`. It is refined to frontend or backend
  only when explicit capability evidence supports that refinement; it is never expanded to
  both by default.
- `workspace_edit_plan`, `targetType`, or prompt wording cannot statically expand to
  `front` plus `back`. Workstreams are selected from the task's explicit capability needs
  after the execution mode has been resolved.
- `development_open` is composed into the envelope as an orthogonal gate posture. It does
  not mean development mode, does not imply frontend/backend work, and does not widen hard
  safety or positive authority.

### Mode And Workstream Composition

| Execution mode  | Default workstream behavior | Allowed specialist expression                                                         |
| --------------- | --------------------------- | ------------------------------------------------------------------------------------- |
| `communication` | none                        | explanation of a specialty only; no specialist dispatch by default                    |
| `single_task`   | zero or one                 | one bounded design, implementation, frontend, backend, planning, or review capability |
| `loop`          | phase-specific              | capabilities activated only for the current planned phase                             |
| `deep_loop`     | bounded multiple            | orchestrated capabilities with distinct outputs, reviewers, and fan-in                |

Execution topology comes from the mode profile even when the same workstream is used. For
example, `frontend_implementation` can be a one-shot `single_task`, one phase of a `loop`,
or one bounded worker in a `deep_loop`; the word `front` does not choose among them.

### Gate Posture Composition

| Execution mode | `enforced`                                            | `development_open`                                                                |
| -------------- | ----------------------------------------------------- | --------------------------------------------------------------------------------- |
| any mode       | owner policies evaluate with strict effective results | only approved development gates may observe, warn, degrade, or allow within scope |

Both columns preserve hard safety floors, production denial, explicit user denial, and
positive workspace authority requirements. Workspace-less development-open behavior is
available only after D2 defines request/session scope without a fake workspace root.

## Agent Workflow Observation And UI Contract

The workflow UI consumes an observation contract. It must not consume owner-internal
execution aggregates or recreate routing rules in React.

```ts
type WorkflowObservationStatus =
  | 'planned'
  | 'queued'
  | 'running'
  | 'waiting'
  | 'blocked'
  | 'completed'
  | 'failed'
  | 'cancelled';

interface AgentWorkflowObservationSnapshotDto {
  readonly schemaVersion: 1;
  readonly streamId: string;
  readonly sequence: number;
  readonly observedAt: string;
  readonly requestRefId: string;
  readonly orchestratorRunId?: string;
  readonly execution: {
    readonly mode: HarnessExecutionMode;
    readonly workstreams: readonly RuntimeWorkstreamCapability[];
    readonly status: WorkflowObservationStatus;
    readonly degraded: boolean;
  };
  readonly plans: readonly PlanScopeObservationDto[];
  readonly loops: readonly LoopScopeObservationDto[];
  readonly phases: readonly PhaseScopeObservationDto[];
  readonly tasks: readonly TaskScopeObservationDto[];
  readonly patterns: readonly ArchitecturePatternOperationObservationDto[];
  readonly agents: readonly AgentExecutionObservationDto[];
  readonly edges: readonly WorkflowRelationshipObservationDto[];
}
```

The exact transport names require D5, but the accepted contract must preserve:

- one stable ID and explicit parent reference for every plan, loop, phase, task, pattern,
  agent, and edge;
- a clear distinction between `planned`, `selected`, `materialized`, and `running` state;
- pattern source and confidence, including `report_only` when applicable;
- monotonically increasing sequence numbers and idempotent delta application;
- snapshot replacement after reconnect, sequence gaps, or incompatible versions;
- timestamps for presentation only, never as the source of dependency or activity truth;
- value-safe labels and refs without prompts, paths, credentials, private reasoning,
  authority material, or internal gate evidence.

### Loop, Phase, And Task Scope

```ts
interface PlanScopeObservationDto {
  readonly planRef: string;
  readonly title: string;
  readonly status: WorkflowObservationStatus;
  readonly source: 'loop_plan' | 'runtime_plan';
  readonly planState: 'planned' | 'selected' | 'materialized' | 'running';
  readonly loopRefs: readonly string[];
}

interface LoopScopeObservationDto {
  readonly loopRef: string;
  readonly planRef: string;
  readonly parentLoopRef?: string;
  readonly predecessorLoopRefs: readonly string[];
  readonly successorLoopRefs: readonly string[];
  readonly title: string;
  readonly status: WorkflowObservationStatus;
  readonly phaseRefs: readonly string[];
}

interface PhaseScopeObservationDto {
  readonly phaseRef: string;
  readonly loopRef: string;
  readonly title: string;
  readonly status: WorkflowObservationStatus;
  readonly primaryPattern: PhaseArchitecturePattern;
  readonly nestedPatterns: readonly PhaseArchitecturePattern[];
  readonly primaryPatternRef: string;
  readonly nestedPatternRefs: readonly string[];
  readonly patternState: 'planned' | 'selected' | 'materialized' | 'running';
  readonly patternSource: 'report_only' | 'effective_runtime';
  readonly confidence: 'low' | 'medium' | 'high';
  readonly taskRefs: readonly string[];
}

interface TaskScopeObservationDto {
  readonly taskRef: string;
  readonly phaseRef: string;
  readonly loopRef: string;
  readonly title: string;
  readonly status: WorkflowObservationStatus;
  readonly workstreams: readonly RuntimeWorkstreamCapability[];
  readonly architecturePatternRefs: readonly string[];
  readonly assignedAgentRefs: readonly string[];
}
```

UI scope rules:

- A plan is the outermost source boundary and contains one or more explicit loop refs. A
  plan summary cannot be rendered as if it were a running loop.
- A loop is rendered as the outer bounded container with its own title, status, progress,
  predecessor/successor relationship, and phase list.
- A phase is rendered as a nested pattern container inside exactly one loop.
- A task is rendered inside exactly one phase and carries the workstream and assigned-agent
  relationship plus the architecture pattern refs that govern that work. A task card
  cannot visually masquerade as an entire loop.
- Nested loops use explicit `parentLoopRef`; follow-up loops use explicit predecessor and
  successor refs. Neither relationship is inferred from rendering order.
- Collapsed views preserve a breadcrumb such as `loop > phase > task` and visible counts
  for running, waiting, blocked, and completed children.
- The full breadcrumb is `plan > loop > phase > task`; every level has a distinct semantic
  label, accessible name, and selection target even when intermediate containers collapse.
- Completed loops remain available in condensed history. They may visually settle, but
  must not disappear after the current terminal-run fade grace period.

### Agent And Relationship Observation

```ts
interface AgentExecutionObservationDto {
  readonly agentRef: string;
  readonly taskRef: string;
  readonly role: string;
  readonly label: string;
  readonly status: WorkflowObservationStatus;
  readonly active: boolean;
  readonly workstreams: readonly RuntimeWorkstreamCapability[];
  readonly outputContractLabels: readonly string[];
}

interface WorkflowRelationshipObservationDto {
  readonly edgeRef: string;
  readonly fromRef: string;
  readonly toRef: string;
  readonly kind:
    | 'depends_on'
    | 'dispatch'
    | 'parallel_branch'
    | 'handoff'
    | 'feedback'
    | 'fan_in'
    | 'spawns_loop'
    | 'continues_as_loop';
  readonly status: WorkflowObservationStatus;
}
```

An edge exists only when the owner read model supplies it. React must not infer parallelism
from overlapping timestamps, infer handoff from agent order, or infer the next loop from
array position.

### Mode-Level Workflow Presentation

| Mode            | Primary UI shape                                                                 | Minimum visible evidence                                                  |
| --------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `communication` | one direct agent/activity card; no fabricated orchestration graph                | mode, status, active/complete state                                       |
| `single_task`   | one task boundary with zero or one specialist agent by default                   | task, workstream, agent, output contract                                  |
| `loop`          | loop container with ordered phases and phase-local architecture pattern          | loop/phase/task boundaries, current phase, validation and next transition |
| `deep_loop`     | outer loop plus orchestrator, bounded workers, nested phase patterns, and fan-in | worker cap, active branches, synthesis owner, nested/follow-up loops      |

The same specialist workstream must look different when its execution mode differs. A
frontend single task is one bounded task; a frontend loop task sits within a phase; a
frontend deep-loop worker sits within an orchestrated branch.

### Architecture Pattern Visual Grammar

| Pattern                   | Required visual structure                                           | Required information                                                                        |
| ------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `pipeline`                | ordered nodes with directional dependency arrows                    | order, current node, blocked dependency, handoff result                                     |
| `fan_out_fan_in`          | explicit split, parallel lanes, join, and synthesis node            | branch status, max parallelism, required inputs, aggregation/conflict rule                  |
| `expert_pool`             | router/selector connected to the selected specialist                | requested capability, selected role, selection reason/confidence; no fake active candidates |
| `generator_validator`     | generator to validator with a bounded feedback edge                 | current iteration, maximum iteration, validation result, stop condition                     |
| `supervisor`              | supervisor hub, bounded worker branches, and synthesis return       | supervisor, worker cap, delegated outputs, failures, synthesis owner                        |
| `hierarchical_delegation` | coordinator, lead boundaries, worker groups, and upward aggregation | ownership at each level, child counts, evidence refs, aggregation path                      |

Nested patterns are rendered as labeled subgraphs, not flattened into one generic
orchestrator tree. Pattern selection marked `report_only` is labeled as a recommendation;
it cannot be animated as running until effective runtime evidence says it materialized or
started.

The required information above is owner data, not text reconstructed by React. The D5
contract includes a discriminated pattern-operation observation such as:

```ts
type ArchitecturePatternOperationObservationDto =
  | {
      readonly patternRef: string;
      readonly kind: 'pipeline';
      readonly orderedNodeRefs: readonly string[];
      readonly currentNodeRef?: string;
      readonly blockedDependencyRefs: readonly string[];
      readonly handoffResultLabels: readonly string[];
    }
  | {
      readonly patternRef: string;
      readonly kind: 'fan_out_fan_in';
      readonly branchRefs: readonly string[];
      readonly maxParallelism: number;
      readonly requiredInputLabels: readonly string[];
      readonly aggregationRuleLabel: string;
      readonly conflictRuleLabel: string;
      readonly synthesisOwnerRef: string;
    }
  | {
      readonly patternRef: string;
      readonly kind: 'expert_pool';
      readonly requestedCapabilityLabels: readonly string[];
      readonly candidateRoleLabels: readonly string[];
      readonly selectedAgentRef?: string;
      readonly selectionReasonLabel: string;
      readonly confidence: 'low' | 'medium' | 'high';
    }
  | {
      readonly patternRef: string;
      readonly kind: 'generator_validator';
      readonly generatorRef: string;
      readonly validatorRefs: readonly string[];
      readonly currentIteration: number;
      readonly maximumIterations: number;
      readonly validationResultLabel?: string;
      readonly stopConditionLabel: string;
    }
  | {
      readonly patternRef: string;
      readonly kind: 'supervisor';
      readonly supervisorAgentRef: string;
      readonly workerRefs: readonly string[];
      readonly workerCap: number;
      readonly delegatedOutputLabels: readonly string[];
      readonly failedWorkerRefs: readonly string[];
      readonly synthesisOwnerRef: string;
    }
  | {
      readonly patternRef: string;
      readonly kind: 'hierarchical_delegation';
      readonly coordinatorRef: string;
      readonly leadRefs: readonly string[];
      readonly ownershipLabels: readonly string[];
      readonly childCounts: readonly {
        readonly leadRef: string;
        readonly count: number;
      }[];
      readonly evidenceRefs: readonly string[];
      readonly aggregationPathRefs: readonly string[];
      readonly escalationRuleLabel: string;
    };
```

Every pattern observation also has an owner-supplied state/source envelope matching the
phase `patternState` and `patternSource`. References resolve only to nodes in the same
snapshot. Missing refs, invalid caps, negative iterations, or a running `report_only`
pattern make the observation invalid and trigger resync; React does not repair it.

### Real-Time State And Motion Semantics

- `running`: pulse the agent status indicator and animate only active outgoing/return edges.
- `queued` or `planned`: no pulse; use a stable pending marker.
- `waiting`: use a paused marker and a textual reason category such as approval, evidence,
  coordination, validation, or budget.
- `blocked` or `failed`: stop flow animation and show a persistent labeled error state.
- `completed`: settle the node and edge; retain it in loop history.
- `cancelled`: stop animation immediately and show cancellation separately from failure.
- Terminal transitions may use a short fade emphasis, but the underlying task/loop remains
  inspectable.
- Animation and color are supplemental. Every state has text/icon semantics, keyboard
  focus, screen-reader status, and `prefers-reduced-motion` behavior.
- A live badge is shown only while ordered deltas are current. Sequence gaps, disconnects,
  or stale snapshots replace it with an explicit reconnecting/stale state.

### Observation Ordering And Unknown Data

- A delta with the current sequence is an idempotent duplicate and is a no-op.
- A delta older than the current sequence is ignored and counted as out-of-order evidence;
  it never rolls the graph back.
- A delta greater than the next sequence marks the view stale, stops active animation, and
  requests a full snapshot before applying more deltas.
- A snapshot or delta with an unsupported schema version is not partially applied. The UI
  retains the last compatible snapshot as stale, shows an `update required` state, and
  requests a compatible full snapshot.
- Unknown required status, pattern, relationship, or scope values normalize to an explicit
  UI-only `unknown` state with no active animation. They cannot become `running`,
  `completed`, or an inferred generic edge.
- An invalid parent/ref graph, cycle where the relationship kind forbids it, or missing
  pattern operation material rejects the update and follows the same stale/resync path.

### Read-Only Observation Boundary

- Snapshot and delta DTOs are read-only projections. They contain no capability grant,
  approval token, provider/tool handle, filesystem path, workspace authority, command
  callback, or replayable owner aggregate.
- Selecting, expanding, filtering, or focusing a graph node changes UI state only. It
  cannot dispatch an agent, select a mode/pattern, approve work, resume a loop, or invoke a
  tool.
- Existing approval, cancellation, or workflow-control commands remain separate inbound
  contracts with their own authorization. An observation ref is correlation material only
  and is never sufficient command authority.
- React cannot write observation data back as an execution request. Gateway publication is
  one-way, sanitized, and independently versioned from D4 mode-selection input.

### React UI Composition

Recommended feature shape:

```text
apps/web/react/src/features/agent-workflow/
  application/
    agent-workflow-view-model.ts
    apply-workflow-observation-delta.ts
  ui/
    AgentWorkflowPanel.tsx
    WorkflowModeHeader.tsx
    LoopScope.tsx
    PhasePatternGraph.tsx
    TaskScope.tsx
    AgentNode.tsx
    WorkflowEdge.tsx
    WorkflowDetails.tsx
  styles/
    agent-workflow.module.css
```

`MissionWorkflowNavigator` becomes a composition consumer of this feature. Its hard-coded
agent graph and goal-slicing lanes remain compatibility-only until D5 data is present, then
are removed as authoritative workflow representations. An empty or unavailable projection
uses an honest empty state rather than a fabricated architecture.

## Mode Policy Matrix

| Mode            | Default AI profile                  | Workflow            | Workspace requirement        | No-workspace behavior                                      | Worker policy                          |
| --------------- | ----------------------------------- | ------------------- | ---------------------------- | ---------------------------------------------------------- | -------------------------------------- |
| `communication` | small/default, low/medium reasoning | direct              | none                         | full model-only execution                                  | zero                                   |
| `single_task`   | default, medium reasoning           | one-shot            | optional                     | answer/proposal or session artifact; no workspace mutation | zero by default                        |
| `loop`          | default, medium reasoning           | plan-execute-review | optional until mutation edge | artifact-only loop; mutation waits                         | bounded, normally zero or one reviewer |
| `deep_loop`     | strong, high reasoning              | orchestrated loop   | optional until mutation edge | analysis/plan/review continue; mutation waits              | bounded orchestrator/worker/reviewer   |

The mode catalog must be versioned and immutable at evaluation time. Environment or
personal settings may narrow a profile but may not widen hard safety or authority.

## Mode Selection And Transition Policy

Selection precedence:

1. trusted, contract-approved per-request mode;
2. mode already bound to a continuing run/session;
3. trusted harness/session default;
4. Conversation purpose mapped through Gateway;
5. `communication` fallback.

Rules:

- Prompt text alone cannot increase capability or authority.
- A continuation keeps the bound mode unless a transition is evaluated.
- `communication -> single_task` may be automatic only when no new privileged capability
  is requested.
- Any transition into `loop` or `deep_loop` re-evaluates budgets, context, cancellation,
  and capability policy.
- `loop -> deep_loop` requires an explicit reason and a fresh worker/cost budget.
- A cancelled, expired, or closed route session cannot be reused for a transition.
- Existing optional `reasoningEffort` may narrow or tune a selected profile; it cannot
  upgrade capability authority.

## Workspace Capability Model

Replace boolean/path inference with an explicit state.

```ts
type WorkspaceCapabilityState =
  | { readonly status: 'not_requested' }
  | { readonly status: 'unavailable' }
  | { readonly status: 'present_untrusted'; readonly root: string }
  | { readonly status: 'read_authorized'; readonly root: string; readonly authorityRef: string }
  | { readonly status: 'write_authorized'; readonly root: string; readonly authorityRef: string };
```

Requirements:

- `workspacePath` never implies read or write authority.
- Workspace authority is resolved only when the capability request includes workspace
  read or write.
- Model-only and session-artifact capabilities receive `not_requested` and do not invoke
  the workspace authority source.
- `present_untrusted` may be used only as a candidate for owner verification; it grants
  no filesystem access.
- Actual mutation requires `write_authorized`, run binding, unexpired authority, exact
  target checks, atomic consumption, cancellation checks, and final-edge validation.
- A local/test ephemeral sandbox is not a user workspace and must use an isolated root,
  bounded lifetime, cleanup evidence, and no implicit promotion path.

## Capability Gate Model

```ts
type ModeGateDecision =
  | 'allow'
  | 'allow_degraded'
  | 'require_context'
  | 'require_approval'
  | 'block';
```

Each evaluation records:

- requested and effective mode;
- profile policy version;
- requested, allowed, degraded, and denied capability IDs;
- evaluated and effective decision;
- `wouldBlock`;
- hard-safety or development-gate strength;
- scope refs without prompt, secret, path, or credential values;
- required actions and stop condition;
- observed time, expiry, and rollback ref when a campaign is involved.

### Hard Safety Floors

These rules remain effective in all modes and postures.

- explicit user write denial;
- secret-bearing input/result containment;
- sandbox escape and unapproved final filesystem edge;
- private or unauthorized network access;
- unapproved provider, SDK, CLI, MCP, or native tool registration;
- production development-open activation;
- destructive external action or deployment;
- missing or consumed workspace authority for mutation;
- cancellation, expiry, and route-session closure;
- public payload leakage of private gate, capability, or authority material.

### Mode-Dependent Development Gates

These may be narrowed or degraded by an approved mode policy.

- model tier and reasoning effort;
- context, token, cost, worker, retry, and loop budget;
- reviewer or subagent use;
- read-only local tools;
- session/artifact writes;
- missing workspace degradation strategy;
- optional context and quality thresholds.

## No-Workspace Decision Matrix

| Request                                         | Effective decision           | Allowed work                      | Required stop               |
| ----------------------------------------------- | ---------------------------- | --------------------------------- | --------------------------- |
| communication                                   | `allow`                      | model response                    | none                        |
| single task without file capability             | `allow`                      | one-shot response                 | none                        |
| single task requesting mutation                 | `allow_degraded`             | proposal/session artifact         | before workspace read/write |
| loop without mutation step                      | `allow`                      | plan/checkpoint/review            | none                        |
| loop containing mutation step                   | `allow_degraded`             | artifact-only loop                | at first mutation edge      |
| deep loop without mutation authority            | `allow_degraded`             | high reasoning and bounded review | before workspace read/write |
| any mode with explicit write denial             | `block` for write capability | read-only response where safe     | before mutation             |
| any mode requesting external/destructive action | owner decision               | report-only proposal at most      | before external edge        |

`allow_degraded` must be visible in private evidence and user-facing outcome language; it
must not be reported as full task completion.

## Conversation Refactor Boundary

### Keep

- instruction and request signals;
- request/task/continuation correlation;
- status, approval, rejection, cancel, resume, and recovery meaning;
- conversation-owned coordination and settlement;
- narrow purpose/control read models.

### Move To Agent Runtime

- workflow topology;
- model tier and reasoning effort;
- runtime agent selection;
- runtime capability and context budget;
- tool policy;
- direct, loop, evaluator, and orchestrator execution selection.

### Move To Chat Gateway

- mode selection precedence;
- conditional workspace resolution;
- mode-to-runtime-profile anti-corruption mapping;
- permission/control surface projection;
- legacy route compatibility projection;
- private mode/gate observation.

### Removal Candidates

- runtime fields inside `LlmRouteJudgement`;
- `AgentRoutingCapability` and Conversation-owned agent selection;
- duplicated deterministic/structured route-to-runtime selection;
- Conversation-owned workspace write gate;
- Conversation-owned model/tool/approval execution policy;
- feature-specific design artifact control-plane construction.
- Gateway route-to-work-area expansion, especially `workspace_edit_plan -> ['front',
'back']`;
- UI/workspace target rules that directly choose design workers or orchestrator topology;
- any `design`, `front`, or `back` label used as an implicit model, topology, gate, or
  authority selector.

Removal is forbidden until all consumers are migrated and compatibility evidence passes.

### Explicit Legacy Routing Disposition

| Existing behavior                                                                                     | Disposition                                                                                                                |
| ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| UI/design intent automatically creates design-specific control-plane output                           | remove as a routing trigger; retain a design workflow/output only when an effective workstream selects it                  |
| UI/workspace target directly selects orchestrator/worker topology                                     | remove; derive topology only from `HarnessExecutionMode`                                                                   |
| `workspace_edit_plan` expands to `front` and `back` work areas                                        | remove; derive canonical workstreams from explicit capability needs                                                        |
| `develop`, `development`, `developer`, `front`, `frontend`, `back`, `backend`, `design`, `ui` aliases | temporarily retain only in the Agent Runtime capability normalization boundary with owner and removal date                 |
| team-declared front-to-back `autoRoute` flow                                                          | retain only as a mode-bounded topology candidate after canonical workstreams are selected; never as a global route trigger |
| design alternative/gallery coordination surface                                                       | retain only as an explicit design-workstream output or user decision surface, never as routing authority                   |
| `development_open`                                                                                    | retain as `GateEnforcementPosture`; keep orthogonal to mode, workstream, topology, and workspace authority                 |

Migration is incomplete while any route kind, target type, or legacy work-area label can
independently select AI strength, workflow topology, gate outcome, or filesystem authority.

## Compatibility And Migration Strategy

Use a strangler migration instead of a big-bang deletion.

1. Add a narrow Conversation purpose projection while preserving legacy output.
2. Add Agent Runtime mode/profile contracts without activating them.
3. Gateway computes a shadow mode/profile and compares it with legacy route behavior.
4. Migrate one Gateway consumer category at a time:
   - runtime claim;
   - model and reasoning selection;
   - context readiness;
   - workflow coordination;
   - permission/response projection;
   - quality and CLI evidence.
5. Keep a Gateway-owned compatibility adapter for remaining legacy consumers.
6. Activate workspace-independent effective mode behavior under an approved bounded slice.
7. Delete legacy Conversation runtime fields only after search, focused tests, aggregate
   package tests, and public-boundary checks show no remaining consumer.

Default mode omission must preserve existing behavior until the activation slice explicitly
selects a new default. Socket event names and payloads remain unchanged during the internal
migration.

## Contract Placement

Recommended placement:

```text
conversation/
  domain/input/conversation-purpose.ts
  application/ports/inbound/classify-conversation-purpose.ts
  read-model.ts

agent-runtime/
  domain/execution-mode/harness-execution-mode.ts
  domain/execution-mode/runtime-mode-policy.ts
  application/derive-runtime-execution-profile.ts
  application/evaluate-runtime-mode-transition.ts
  application/ports/inbound/prepare-runtime-execution.ts

chat-gateway/
  domain/prompt-run/mode/prompt-run-mode-selection.ts
  application/ports/outbound/runtime/runtime-mode-policy-catalog.ts
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-mode-readiness.ts
  composition/runtime-mode.providers.ts
```

Exact paths may follow current package conventions, but ownership and dependency direction
must not change. New public subpaths, root facade exports, or neutral shared type warehouses
require an explicit architecture/public-surface decision.

## Decision Gates

| Gate                             | Decision                                                                                    | Requirement                              | Blocks                                   |
| -------------------------------- | ------------------------------------------------------------------------------------------- | ---------------------------------------- | ---------------------------------------- |
| D0 Owner contract                | Purpose/mode/capability ownership accepted                                                  | EM0 fan-out and EM1 fan-in PASS          | all source behavior                      |
| D1 Internal activation           | Shadow evidence proves mode mapping and compatibility                                       | EM4 validation PASS                      | effective mode routing                   |
| D1M Mode-model authority         | `PASS`: Runtime owns exact tier-to-model selection and enforceable invocation/input budgets | D1 PASS and activation preflight RETURN  | owner contract implementation            |
| D2 Workspace-less campaign scope | Request/session scopes can be represented without fake workspace roots                      | owner contract and security review PASS  | development-open no-workspace relaxation |
| D3 Positive workspace authority  | Existing Decision B corrected packet receives fresh PASS reviews and valid decision record  | gate-rebootstrap process                 | actual workspace mutation                |
| D4 Public explicit mode input    | Socket/CLI/request contract and compatibility are approved                                  | separate public-contract packet          | public inbound `executionMode` field     |
| D5 Workflow observation output   | Versioned snapshot/delta DTO, privacy, compatibility, and reconnect semantics are approved  | public read-model and UI contract review | live mode/pattern/loop workflow UI       |

D0-D2 do not imply D3, D4, or D5. D4 and D5 are separate: a client may observe an approved
effective mode without being allowed to request one. Structural approval for this roadmap
cannot be reused as a workspace authority settlement or public contract decision.

## Phase Plan

### EM0. Baseline And Shared Evidence

Intent:

- Freeze current behavior and identify every legacy route consumer before changing contracts.

Work:

1. Record current route types, exports, consumers, tests, trace projections, and payload
   boundaries.
2. Record current mode, provider, reasoning, workspace, runtime-claim, workflow, and
   cancellation behavior.
3. Inventory every implicit design/development selector, including route-to-work-area,
   target-to-topology, design artifact, and legacy capability-alias mappings.
4. Record current Decision B and G3 state without rewriting prior evidence.
5. Materialize `00-shared-evidence.md` with scope, non-scope, commands, known EPERM
   limitation, and output contracts.

Output:

- `tmp/harness/execution-mode-routing/<run-id>/00-shared-evidence.md`
- consumer inventory
- baseline validation report

Stop if:

- the source differs materially from the checkpoint described by this plan;
- a public route/payload consumer cannot be identified;
- unrelated dirty changes overlap owner files.

Validation:

```sh
git status --short --branch
rg -n "AgentWorkflowRouteContract|LlmRouteJudgement|routeContract|reasoningEffort" \
  apps/components/core-domain/conversation \
  apps/components/generic-sub-domain/chat-gateway \
  apps/components/core-domain/agent-runtime
rg -n "requestedWorkAreas|workspace_edit_plan|DesignAlternativeNeed|ui_designer_subagent|front|back|design" \
  apps/components/core-domain/conversation \
  apps/components/generic-sub-domain/chat-gateway \
  apps/components/core-domain/agent-runtime
```

### EM1. Owner Contract And Pre-Route Fan-In

Intent:

- Accept one ownership model before any behavior changes.

Work:

1. Run independent Conversation, Gateway, Runtime, and policy/security reviews against the
   shared evidence.
2. Classify each current field as keep, move, compatibility-only, or remove.
3. Give every design/develop/front/back auto selector an explicit remove,
   normalization-only, or mode-bounded topology-candidate disposition; no selector may
   remain dual-authoritative.
4. Freeze purpose, mode, workstream, capability, gate-posture, workspace state, decision,
   transition, and evidence
   contracts.
5. Resolve disagreements in one fan-in report.
6. Record D0 PASS or RETURN.

Output:

- four bounded finding packets
- `80-owner-contract-fan-in.md`
- `90-em1-validation-report.md`

Stop if:

- ownership remains ambiguous;
- the contract requires Conversation and Agent Runtime to depend on each other;
- public payload changes are necessary for the first implementation slice;
- workspace absence can only be handled by synthesizing authority.

### EM2. Conversation Purpose Projection

Intent:

- Introduce the narrow purpose/control contract without changing runtime behavior.

Work:

1. Add pure domain purpose classification and continuation/control language.
2. Add an inbound use case and immutable read model.
3. Dual-project legacy route and new purpose output for tests or private observation.
4. Do not choose model, agent, tool, topology, gate posture, or workspace authority.

Risk:

- Existing intent heuristics may encode hidden behavior relied on by status, approval, or
  recovery flows.

Stop if:

- purpose classification requires runtime availability or provider data;
- default behavior changes before Gateway shadow integration;
- root facade or export-map changes are required without approval.

Validation:

```sh
npm --prefix apps/components/core-domain/conversation run typecheck
npm --prefix apps/components/core-domain/conversation run test
npm --prefix apps/components/core-domain/conversation run lint
```

### EM3. Agent Runtime Mode And Profile Domain

Intent:

- Define execution modes and effective runtime profiles without Gateway activation.

Work:

1. Add the four mode values, versioned policy catalog, capability requests, budgets, and
   transition rules.
2. Add canonical workstream capabilities and a bounded legacy-alias normalizer that has no
   routing or authority side effects.
3. Derive model tier, reasoning effort, workflow shape, and workspace requirement from the
   mode, then compose workstreams and gate posture into one immutable execution envelope.
4. Make all collections immutable and validate malformed material fail-closed.
5. Preserve A1-A4 hard safety and current strict defaults.
6. Add unit tests for every mode, workstream composition, posture combination, and
   transition.

Risk:

- A profile can accidentally become an authority grant or bypass provider/tool admission.

Stop if:

- mode derivation changes final-edge enforcement;
- personal/team settings can widen hard safety;
- provider, MCP, shell, network, or positive workspace authority is activated.

Validation:

```sh
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run test
npm --prefix apps/components/core-domain/agent-runtime run lint
```

EM2 and EM3 may run in parallel after EM1 PASS because their owner files do not overlap.

### EM4. Gateway Shadow Mode Selection

Intent:

- Integrate purpose and mode contracts while legacy routing remains effective.

Work:

1. Add mode selection precedence and session binding.
2. Derive a shadow runtime profile from Conversation purpose and trusted configuration.
3. Derive shadow workstream capabilities without using a static route-to-front/back/design
   table.
4. Compare shadow mode/profile/workstreams with legacy route decisions using value-free
   evidence, including explicit mismatch categories for implicit design/front/back routing.
5. Do not change Socket/CLI payloads or effective execution.
6. Make workspace authority resolution capability-conditional in shadow first.
7. Preserve cancellation and route-session lifetime.

Binding and lifetime addendum:

- Treat the Runtime route session as the lifetime of one awaited execution attempt. Its
  existing cancellation-registry claim remains the only close-once owner and normal
  submission settlement must not be extended across approval or continuation waits.
- Treat the shadow mode binding as a separate logical continuation lifetime. A private,
  bounded atomic registry retains it through approval or handoff holds, closes it on a
  semantic terminal/cancel/expiry edge, or moves it through a one-shot continuation
  reservation created before an old run becomes terminal.
- A `completed` run status is not sufficient terminal evidence by itself. Context
  continuation may complete the old run while remaining resumable, so the central
  terminal hook must first consult an existing reservation owned by the same registry.
- Until an authenticated stable-principal port exists, continuation correlation is the
  exact tuple of server-observed `client.id`, claimed team/user values, and an optional
  original task reference. This tuple is correlation evidence, not authority; reconnect
  reuse fails closed.
- The binding contains no Runtime route session, prompt content, path, provider/model
  value, workspace authority, or public DTO material. Mode transitions are re-evaluated
  by the Runtime-owned transition port before a reservation can be consumed.
- Implement this addendum in two independently reviewed slices: P2-A establishes the
  composition-private registry, immutable seed, state machine, expiry, and atomic race
  tests without activating a consumer; P2-B integrates attachment, hold, terminal,
  cancellation, and continuation transfer hooks while preserving public and effective
  behavior.
- P2-B must derive transition lifecycle/check facts from named fresh-derivation,
  cancellation, and budget owners. A consumer must not hand-author reevaluation or
  cancellation booleans as `true`; integration tests must prove the owner calls and
  ordering before the dormant authorizer can be activated.
- Execute P2-B as three separately reviewed checkpoints. P2-B0 hardens the dormant
  authorizer so it accepts only opaque fresh-derivation, active-reservation, and exact
  run-set cancellation proofs. Fresh derivation must first claim a one-shot proof issued
  only from the actual `prepareContinuation(...).ready` branch and retain a distinct
  generation because continuation requests may reuse the same request ref. P2-B1 then
  activates ordinary attachment, attempt cleanup, central terminal delivery, and explicit
  approval/handoff retain ownership. P2-B2 finally creates the successor-run cancellation
  owner, composes the authorizer, and activates reservation-before-terminal plus one-shot
  successor continuation transfer. Each checkpoint requires its own independent PASS
  before the next begins.
- P2-B0 completed with independent `PASS-DORMANT-OWNER-FACTS`. Its transition receipt
  seals exact continuation correlation and successor orchestrator identity; ordinary and
  continuation readiness share one derivation owner; malformed Runtime reason/check
  output fails closed. The production transition authorizer remains deliberately absent
  from composition. P2-B1 may start, but B2 and all authorizer/consume activation remain
  stopped until an owner-issued old/sub-agent/successor run cancellation challenge is
  independently accepted.
- P2-B1 completed with two independent `PASS-LIFETIME-HOOKS` decisions. Ordinary
  attachment now starts only after the exact persisted orchestrator exists; the existing
  cancellation-session owner releases or cancels the opaque attempt capability; approval
  and handoff waits retain explicitly; and the central save-first terminal seam closes the
  logical binding. Bounded allocation ownership mirrors registry candidate-creation order
  so reverse attachment completion cannot evict a different live binding, while transient
  registry failure preserves retry and reservation ownership. P2-B2 may enter a separate
  preflight, but reserve, consume, transition authorizer composition, successor transfer,
  and run-set cancellation proof issuance remain stopped until that preflight passes.
- P2-B2's three specialist preflights passed, while the first combined synthesis returned
  for an unsafe reserve-before-suppression activation gap and contract wording drift. The
  remediated synthesis received independent `PASS-B2-SYNTHESIS`. The selected
  reservation seam is immediately after complete continuation-command materialization
  and before settlement begins, so existing traces, patches, replies, and public
  projections remain unchanged. Implementation is split into B2-A dormant reservation
  owner/seam, B2-B reserved-successor/cancellation authority plus atomic production
  reserve-and-suppression wiring, and B2-C immediate authorize-consume transfer. B2-A must
  not activate a production reserve consumer; authorizer composition and consume remain
  stopped until B2-B passes. The later B2-C slice and cumulative review have now completed with
  `PASS-IMMEDIATE-CONSUME` and `PASS-CONTINUATION-TRANSFER`.
- P2-B2-A completed with independent `PASS-DORMANT-RESERVATION-SEAM`. The lifetime owner
  now preserves canonical request/task/copied-principal facts, snapshots complete-command
  correlation before its one-shot registry call, and replaces local revision/expiry only
  from a strict reservation result. Negotiation owns an exact post-command/pre-settlement
  optional seam with private failure parity. Production providers still inject no reserve
  collaborator, so reservation remains unreachable until B2-B installs exact successor
  recognition and ordinary-candidate suppression in the same composition change.
- P2-B2-B preflight completed with independent `PASS-B2B-PREFLIGHT-SYNTHESIS` after the
  first review returned a generation/cancellation-challenge circular dependency and the
  private fresh result was corrected to retain the exact opaque receipt/generation pair.
  B2-B now proceeds through three independent gates: B2-B1 dormant exact carrier,
  B2-B2 dormant exact three-run cancellation authority, and B2-B3 atomic production
  activation of reservation with opening-seed/candidate suppression. Those three gates
  have since passed in order. Production cancellation issuance, transition authorization,
  consume, and attempt transfer were activated only in the later accepted B2-C section.
- P2-B2-B1 completed with independent `PASS-DORMANT-RESERVED-CARRIER-FOUNDATION` after
  the first implementation review returned an unbounded full-request snapshot. The
  lifetime owner now exposes an exact one-shot reservation claim; the prepared owner
  accepts only the already materialized ready request; fresh readiness returns the exact
  private receipt/generation pair; and the transfer coordinator bounds live carrier count,
  TTL, snapshot nodes/depth/text/serialization size, sparse arrays, and denial-only replay.
  That checkpoint had no production coordinator consumer; B2-B3 later activated reservation and
  suppression, and the accepted B2-C slice now activates authorize-consume transfer.
- P2-B2-B2 completed with independent `PASS-DORMANT-EXACT-CANCELLATION-AUTHORITY` after
  the first review returned asymmetric mandatory test evidence. The private authority now
  owns bounded, one-shot, weak-witness cancellation challenges; exact-validates and freezes
  the complete continuation correlation; and rechecks the exact old orchestrator, required
  sub-agent, and persisted successor identities, relationships, and cancellation state
  before and after synchronous evaluation. Remediation added the full relationship-drift,
  missing/replacement, nested-input, optional-task-absence, cross-challenge, side-effect,
  and active-guard cleanup matrix. Production composition exposes only unconsumed frozen
  issuer/claimant facets. B2-B3 later activated atomic reservation plus opening-seed/candidate
  suppression, and B2-C now consumes those facets only inside its synchronous critical section.
- P2-B2-B3 completed with independent `PASS-RESERVED-SUCCESSOR-AUTHORITY`. One
  `PromptRunShadowModeContinuationTransferCoordinator` singleton is now shared by
  negotiation reservation, actual-ready selection, and reserved submission claim. The
  exact ready request crosses those private seams once; reserved claiming occurs before
  the first async boundary; reserved opening omits the ordinary seed stager; and all
  authorized or suppression-only reserved outcomes structurally skip candidate create,
  attach, and discard. Fresh receipt/generation derivation occurs after opening and before
  route collaboration but remains submission-local. This checkpoint authorized, but did not
  itself activate, the later B2-C synchronous critical section.
- P2-B2-C completed with independent `PASS-IMMEDIATE-CONSUME` after its first review returned for
  missing real-path integration evidence. The remediated terminal-lifetime integration composes
  the real binding registry, exact cancellation authority, transition authorizer, lifetime owner,
  coordinator, submission workflow, and cancellation-session registry. Authorization is followed
  immediately by consume, the same binding/allocation moves to the successor, the predecessor
  attempt becomes stale, and pre/post-consume failures do not revive ordinary or predecessor
  authority.
- Cumulative P2-B completed with independent `PASS-CONTINUATION-TRANSFER`. Current focused counts
  are P2-A 4 files / 93 tests, B0 5 / 107, B1 12 / 80, B2 14 / 298, B2-C 7 / 216, and parity 5 /
  57; the full Gateway gate is 284 files / 1,140 tests. The cumulative audit found no private proof
  leakage or changes to Agent Runtime, Conversation, React, public/package/root surfaces, or the
  boundary map. EM4 is complete and EM5 may begin with communication-mode preflight.

Output:

- mode-selection observation
- mismatch categories
- compatibility fan-in

Stop if:

- prompt text can directly elevate the effective mode;
- mode material leaks into public events;
- shadow computation invokes tools, providers, or workspace mutation;
- mismatch has no owner or rollback path.
- implementation treats submission Promise settlement as logical run termination;
- a continuation can resolve from request ref or claimed team/user values without exact
  server connection, task, run, coordination, expiry, and Runtime-transition checks;
- reserve becomes production-active before exact reserved-successor candidate suppression;
- a reserved successor creates or attaches an ordinary candidate, or two live binding
  records/attempt epochs coexist;
- successful reserve/consume does not update the same local owner record, allocation
  entry, revision, and exact reservation/successor expiry in place;
- capacity eviction leaves the matching private carrier/mapping usable or changes
  registry candidate-creation order;
- reconnect, copied/deserialized command, replay, mismatch, or stale proof can recover or
  burn rightful authority;
- Runtime evaluation occurs at reserve time, uses predecessor facts, follows consume, or
  has an await/publication/trace/event/throwable edge before consume;
- a local attempt-epoch counter is introduced beside the authoritative registry;
- P2-B2 requires changes to run registry/store, central terminal, cancellation workflow,
  package exports, root configuration, boundary maps, or governance allowlists;
- private material appears in errors or logs;
- binding lifetime requires a public carrier, broad event bus, or changes to Runtime or
  Conversation source.

Validation:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
```

### EM5. Workspace-Independent Effective Modes

Intent:

- Activate model-only, one-shot, and artifact-only modes without positive workspace
  authority.

Work:

1. Activate `communication` first.
2. Activate `single_task` for requests whose effective capability set excludes workspace
   mutation.
3. Activate `loop` and `deep_loop` with artifact/session-only writes and bounded budgets.
4. Select design/implementation/frontend/backend workstreams only inside the effective
   mode and only from explicit capability needs; do not reactivate legacy
   route-to-work-area rules.
5. Compose `development_open` independently from the mode and workstream. Activate any
   workspace-less relaxation only after D2.
6. Stop each execution at the first workspace mutation edge when authority is absent.
7. Record `allow_degraded` and user-facing required actions accurately.
8. Prove rollback to legacy/effective-enforced behavior.

Activation order:

```text
communication
  -> single_task model-only
  -> loop artifact-only
  -> deep_loop artifact-only and bounded workers
```

Stop if:

- a no-workspace scenario touches the repository filesystem;
- artifact root and workspace root are conflated;
- degraded work is reported as complete;
- worker, retry, loop, token, or cost budgets are unbounded;
- D2 is required but has not passed.

Validation:

```sh
npm --prefix apps/components/core-domain/conversation run test
npm --prefix apps/components/core-domain/agent-runtime run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run developer-ready-smoke
npm run typecheck
npm run fitness
```

If loopback `EPERM` prevents the live smoke, record it as non-green. Listener-free tests
must not be presented as a replacement PASS.

### EM6. Legacy Route Consumer Migration And Removal

Intent:

- Remove unnecessary Conversation runtime routing only after effective consumers have moved.

Work:

1. Migrate Gateway consumer categories one bounded slice at a time.
2. Keep the compatibility projection in Gateway, not Conversation.
3. Remove Gateway static route-to-work-area expansion, including
   `workspace_edit_plan -> ['front', 'back']`.
4. Remove target-to-design-worker and target-to-orchestrator selectors; replace valid
   specialist needs with canonical workstream capabilities inside the selected mode.
5. Remove unused Conversation runtime fields, compilers, and policies.
6. Retain legacy develop/front/back/design aliases only at the Agent Runtime normalization
   boundary when a recorded compatibility consumer still requires them. A team-declared
   `autoRoute` may be considered only after mode and canonical workstream selection.
7. Update read models, package surfaces, README responsibilities, fixtures, and governance
   tests.
8. Run forbidden-import and remaining-consumer searches.

Stop if:

- legacy and new behavior disagree on status, approval, cancellation, recovery, or
  continuation;
- removal requires an unapproved public contract change;
- source migration and broad unrelated cleanup become mixed.

Validation:

```sh
rg -n "AgentWorkflowRouteContract|LlmRouteJudgement|AgentRoutingCapability" \
  apps/components/core-domain/conversation \
  apps/components/generic-sub-domain/chat-gateway \
  apps/components/core-domain/agent-runtime
rg -n "requestedWorkAreas|workspace_edit_plan.*front|DesignAlternativeNeed|ui_designer_subagent" \
  apps/components/core-domain/conversation \
  apps/components/generic-sub-domain/chat-gateway \
  apps/components/core-domain/agent-runtime
npm --prefix apps/components/core-domain/conversation run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/core-domain/agent-runtime run test
npm run typecheck
npm run fitness
```

### EM7. Workflow Observation Read Model And Stream

Intent:

- Project selected modes, phase patterns, loop/task boundaries, agent states, and explicit
  relationships into one versioned, value-safe UI observation contract.

Prerequisite:

- EM5 effective modes and EM6 canonical workstream/pattern ownership are stable enough to
  observe;
- D5 public read-model review accepts the snapshot/delta schema, privacy boundary,
  compatibility policy, and reconnect semantics.

Work:

1. Extend the Agent Runtime read-model surface with immutable plan, loop, phase, task,
   agent, pattern-operation, and relationship observations. Do not expose runtime
   aggregates or adapters.
2. Preserve the existing Loop Architecture pattern vocabulary and distinguish
   report-only recommendations from effective materialized/running patterns.
3. Add a Chat Gateway projection that joins effective execution mode, canonical
   workstreams, phase requirements, materialized plan nodes/edges, run states, and explicit
   loop relations without inferring missing links.
4. Add a versioned full snapshot plus ordered idempotent deltas with stream ID, sequence,
   reconnect replacement, and gap recovery.
5. Publish only sanitized labels, state, pattern, scope, relationship, and output-contract
   summaries. Exclude prompts, raw reasoning, paths, credentials, private policy evidence,
   and workspace authority material.
6. Preserve existing run events during a compatibility window; do not make React join
   several legacy events into owner semantics permanently.
7. Validate pattern-specific operational material, parent/ref integrity, out-of-order
   deltas, unknown required values, and report-only/effective state consistency before
   publication.
8. Keep the observation port one-way and read-only; no observation DTO or ref may satisfy
   an approval, cancellation, mode-selection, agent-dispatch, or authority input.

Stop if:

- a loop, task, dependency, concurrency relation, or follow-up loop must be inferred from
  timestamp or array order;
- report-only pattern evidence would be represented as effective execution;
- an effective-mode label cannot be exposed without private gate material;
- delta ordering, reconnect, or schema-version behavior is undefined;
- plan/loop/phase/task parentage or pattern operations require React inference;
- an observation ref can be replayed as command authority;
- D5 is not approved.

Validation:

```sh
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
node governance/public-surfaces/package-export-surface-fitness.mjs
node governance/public-surfaces/root-facade-fitness.mjs
```

Required contract tests cover snapshot/delta equivalence, duplicate delta idempotency,
older/out-of-order delta rejection, sequence-gap resync, reconnect replacement,
unknown-version and unknown-required-value fallback, parent/ref validation,
pattern-operation validation, projection privacy, read-only command separation, terminal
history retention, and no inferred relationships.

### EM8. React Agent Workflow Visualization

Intent:

- Render the effective mode and Loop Architecture workflow in the React workspace with
  truthful scope boundaries, pattern-specific graphs, real-time agent state, and accessible
  motion.

Work:

1. Add an `agent-workflow` feature with DTO normalization and a pure UI view model.
2. Replace authoritative hard-coded workflow lanes/agents with observation-driven plan,
   loop, phase, task, pattern-operation, agent, and edge components. Preserve an honest
   empty/compatibility state until D5 data is available.
3. Render `communication`, `single_task`, `loop`, and `deep_loop` with distinct mode-level
   shapes and labels.
4. Add pattern renderers for pipeline, fan-out/fan-in, expert pool,
   generator-validator, supervisor, and hierarchical delegation, including nested pattern
   boundaries and owner-supplied pattern operation metadata.
5. Show single execution, explicitly parallel execution, fan-in, feedback, handoff,
   interruption, and resume without deriving concurrency from timestamps.
6. Add outer loop containers, nested phase/task containers, loop breadcrumbs, parent-loop
   nesting, predecessor/successor loop links, and follow-up-loop transitions.
7. Animate only server-observed active agents and edges. Add waiting, blocked, completed,
   failed, cancelled, stale, reconnecting, reduced-motion, keyboard, and screen-reader
   states.
8. Keep completed work inspectable and separate planned/recommended patterns from selected,
   materialized, and running patterns.
9. Add responsive behavior for narrow panels: collapse details before hiding scope,
   relationship, mode, or status semantics.
10. Add deterministic view-model/delta tests and component-level fixture tests. The React
    package currently has no `test` script, so EM1/D5 must select a bounded test harness or
    record a separate approved test-infrastructure slice before UI completion is claimed.
11. Reject or safely normalize duplicates, older/out-of-order deltas, sequence gaps,
    unsupported versions, unknown required values, invalid refs, and invalid pattern
    operations without fabricating a live graph.
12. Prove graph interaction is presentation-only and cannot emit mode-selection,
    dispatch, approval, tool, resume, or authority commands.

Stop if:

- React contains route, mode, pattern, concurrency, gate, or agent-selection business
  rules;
- a static Spec/Design/Code graph is presented as the live workflow;
- loop and task boundaries cannot be distinguished visually and semantically;
- plan, loop, phase, and task breadcrumbs lose a parent boundary when collapsed;
- animation implies activity absent from the latest observation;
- color or motion is the only status channel;
- completed/failed work disappears before the loop relationship can be inspected.
- UI correctness is supported only by build output or screenshots without deterministic
  projection/state tests.

Validation:

```sh
npm --prefix apps/web/react run typecheck
npm --prefix apps/web/react run lint
npm --prefix apps/web/react run format:check
npm --prefix apps/web/react run build
# Run after the bounded React test harness is selected in EM1/D5.
npm --prefix apps/web/react run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run developer-ready-smoke
npm run typecheck
npm run fitness
```

Visual evidence must cover all four modes, all six architecture patterns, nested patterns,
single and parallel execution, interruption/resume, parent/follow-up loops, reconnect/stale
state, narrow layout, and reduced motion. A live smoke blocked by loopback `EPERM` remains
non-green. Visual evidence complements deterministic tests and cannot replace them.

Required deterministic UI acceptance tests cover:

- one fixture for each of the four execution modes and each of the six architecture
  patterns, including every required pattern-operation field;
- distinct semantic and visual `plan > loop > phase > task` boundaries, collapsed
  breadcrumbs, nested loops, and predecessor/successor follow-up loops;
- one single-agent topology and one explicit fan-out/fan-in topology with split, concurrent
  branches, join, conflict rule, and synthesis owner;
- current agent state transitions across queued, running, waiting, blocked, completed,
  failed, and cancelled, with animation only for observed active refs;
- keyboard order, accessible names, live-region announcements, non-color status channels,
  and `prefers-reduced-motion` equivalence;
- duplicate, older, out-of-order, gapped, stale, disconnected, unknown-version,
  unknown-required-value, invalid-ref, and reconnect replacement cases;
- `report_only` pattern rendering without running animation and effective runtime pattern
  rendering with owner-supplied state only;
- graph interaction producing no execution/approval/authority command.

### Workflow UI Requirement Traceability

| Requirement                                    | Owner evidence                                        | Gate and implementation | Acceptance evidence                                           | Completion link                                |
| ---------------------------------------------- | ----------------------------------------------------- | ----------------------- | ------------------------------------------------------------- | ---------------------------------------------- |
| real-time workflow for all four modes          | effective mode and ordered state deltas               | D5, EM7-EM8             | four mode fixtures plus reconnect/live smoke                  | React renders four modes from owner evidence   |
| plan/loop/phase/task scope separation          | stable parent refs and plan/loop/phase/task DTOs      | D5, EM7-EM8             | hierarchy, collapse, breadcrumb, and accessible-name tests    | all four boundaries remain distinct            |
| selected Loop Architecture pattern             | phase/task pattern refs, state, and source            | D5, EM7-EM8             | six pattern fixtures and report-only/effective tests          | six patterns render without UI selection logic |
| pattern-specific operating information         | discriminated pattern-operation observation           | D5, EM7-EM8             | required-field and invalid-operation contract/component tests | graph reflects owner operation evidence        |
| single and parallel topology                   | explicit dispatch, branch, fan-in, and synthesis refs | D5, EM7-EM8             | single-agent and fan-out/fan-in fixtures                      | single/parallel/fan-in are distinguishable     |
| currently executing agents and motion          | agent `status`, `active`, and active edge refs        | D5, EM7-EM8             | state-transition, animation, and reduced-motion tests         | active/terminal states are accessible          |
| nested, predecessor, and follow-up loops       | parent/predecessor/successor refs                     | D5, EM7-EM8             | nested and follow-up loop fixtures                            | relations are not inferred from order          |
| read-only observation and authority separation | sanitized one-way projection                          | D5, EM7                 | privacy and no-command-emission tests                         | observation cannot grant capability/authority  |
| stale, out-of-order, and unknown handling      | stream/version/sequence and validation result         | D5, EM7-EM8             | duplicate/older/gap/unknown/resync tests                      | reconnect and sequence-gap recovery are proven |
| accessible and responsive operation            | UI-only view model and presentation semantics         | EM8                     | keyboard, screen reader, narrow layout, reduced motion        | visual states remain truthful and accessible   |

No row is complete from screenshots alone. D5 contract tests prove owner projection and
stream behavior; EM8 deterministic tests prove normalization and interaction; visual
evidence proves layout and motion; live smoke proves integration when the environment
allows it.

### EM9. Positive Workspace Authority Integration

Intent:

- Allow selected task/loop modes to perform actual workspace mutation only after D3.

Prerequisites:

- corrected Decision B packet fresh independent security PASS;
- corrected Decision B packet fresh boundary/non-leakage PASS;
- valid explicit decision record bound to the reviewed packet hash;
- positive source, run binding, atomic consumption, final writer, cancellation, expiry,
  rollback, and production denial implemented and validated;
- combined G3 readiness fan-in PASS.

Work:

1. Add workspace capability requests to selected `single_task`, `loop`, or `deep_loop`
   profiles.
2. Resolve authority only at the workspace capability boundary.
3. Bind authority to principal, request, run, root, target, content, mode, and expiry.
4. Consume once at the final mutation edge.
5. Preserve unavailable, scope-miss, expired, cancelled, and rollback parity.

Stop if:

- mode identity is used as authority evidence;
- a path string is used instead of verified provenance;
- final edge can reopen or reconstruct authority;
- the positive path changes public payloads without the applicable D4 or D5 decision.

### EM10. Optional Public Explicit Mode Contract

Intent:

- Add explicit per-request mode selection only if real-use evidence shows internal/session
  selection is insufficient.

Work begins only after D4. It must cover Socket, CLI, RSC, request schema, versioning,
unknown value rejection, old-client compatibility, continuation binding, privacy, and
rollback. This phase is optional and is not required for internal mode activation.

## Agent Workflow Architecture

### Phase Candidate Extraction

| Phase candidate                | Source evidence                 | Signal                | Boundary             | Output contract                     |
| ------------------------------ | ------------------------------- | --------------------- | -------------------- | ----------------------------------- |
| baseline inventory             | broad legacy consumers          | independent review    | read-only            | shared evidence packet              |
| owner contract                 | three module owners plus policy | fan-out/fan-in        | contract only        | finding packets and fan-in          |
| purpose/profile implementation | separate module owners          | parallel bounded work | Conversation/Runtime | slice reports                       |
| gateway integration            | ordered dependency              | pipeline              | Gateway composition  | integration report                  |
| activation validation          | produce/validate/revise         | generator-validator   | cross-module         | activation fan-in                   |
| workflow observation contract  | owner projection plus privacy   | pipeline and review   | Runtime/Gateway      | versioned snapshot/delta contract   |
| workflow UI                    | pattern-specific renderers      | generator-validator   | React                | visual and accessibility evidence   |
| security/public review         | independent criteria            | expert pool           | review-only          | security and compatibility findings |

### Pattern Selection

| Work    | Primary pattern       | Nested pattern         | Reason                                                                    |
| ------- | --------------------- | ---------------------- | ------------------------------------------------------------------------- |
| EM0-EM1 | `fan_out_fan_in`      | `expert_pool`          | Module and policy ownership can be reviewed independently.                |
| EM2-EM3 | `pipeline` per owner  | parallel dispatch      | Contracts are frozen and file ownership does not overlap.                 |
| EM4-EM5 | `generator_validator` | `pipeline`             | Gateway output must be validated and revised before activation.           |
| EM6     | `pipeline`            | `generator_validator`  | Consumers must move before legacy removal.                                |
| EM7     | `pipeline`            | `fan_out_fan_in`       | Runtime semantics precede Gateway projection; privacy reviews fan out.    |
| EM8     | `generator_validator` | pattern-specific graph | Fixture-driven renderers need visual, accessibility, and live validation. |
| EM9-D3  | `fan_out_fan_in`      | security expert pool   | Positive authority needs independent security and boundary vetoes.        |

### Roles And Output Contracts

| Role                           | Responsibility                                          | Output                       | Veto                                           |
| ------------------------------ | ------------------------------------------------------- | ---------------------------- | ---------------------------------------------- |
| coordinator/fan-in owner       | shared evidence, dependency order, synthesis            | fan-in and next-slice record | unresolved conflict                            |
| conversation boundary reviewer | purpose/control ownership and legacy removal            | conversation finding packet  | runtime responsibility remains in Conversation |
| runtime mode reviewer          | profile, transition, budget, hard-floor preservation    | runtime finding packet       | profile acts as authority                      |
| gateway integration reviewer   | selection, session binding, compatibility, privacy      | gateway finding packet       | public or private carrier leakage              |
| workflow projection reviewer   | snapshot/delta ordering, privacy, resync, source truth  | projection finding packet    | UI would need to infer owner semantics         |
| UI/accessibility reviewer      | scope, graph, motion, responsive and assistive behavior | visual review packet         | status or boundary is visually misleading      |
| policy/security reviewer       | capability, workspace, provider/tool/final-edge safety  | security finding packet      | hard safety weakened                           |
| validation reviewer            | tests, smoke, fitness, rollback, known limitations      | validation report            | completion claim exceeds evidence              |

Roles are run-specific until repeated evidence justifies reusable role profiles. Do not add
permanent agents merely to mirror this table.

### Parallelization And Fan-In

Dispatch waves:

| Wave | Work                                           | Parallel rule                               |
| ---- | ---------------------------------------------- | ------------------------------------------- |
| 0    | shared evidence                                | coordinator only                            |
| 1    | Conversation, Runtime, Gateway, policy reviews | parallel read-only; same packet             |
| 2    | owner-contract fan-in                          | coordinator only                            |
| 3    | EM2 and EM3 implementation                     | parallel worktrees/branches, disjoint files |
| 4    | Gateway integration                            | single owner after EM2/EM3 outputs          |
| 5    | package, security, compatibility validation    | parallel read-only validation where safe    |
| 6    | activation/removal decision                    | coordinator fan-in                          |
| 7    | D5 contract, fixtures, privacy classification  | coordinator contract freeze                 |
| 8    | Runtime observation and React fixture UI       | parallel disjoint owner files               |
| 9    | Gateway projection and ordered stream          | after Runtime read model                    |
| 10   | live UI integration, visual and a11y review    | parallel review, single synthesis owner     |

Aggregation rules:

- Security or ownership veto is not overridden by majority vote.
- Conflicting findings are recorded as unresolved and block the dependent slice.
- A role counts as completed only when its output artifact exists and is synthesized.
- Worker completion text without an artifact is supporting evidence, not completion.
- One file has one owner per wave.
- Fan-in selects exactly one next bounded slice.

### Execution Mode And Provenance

Preferred execution mode:

- `codex_subagent` for bounded independent owner/security/validation reviews;
- `orca_orchestration` when a supervised task DAG and dispatch verification are required;
- `local_coordinator_only` for small serial integration or when workers are unavailable.

Every role packet records:

- `execution_mode`;
- `executor`;
- `task_or_agent_ref`;
- `started_at` and `completed_at`;
- `evidence_inspected`;
- `files_written`;
- `provenance_check`;
- accepted, rejected, unresolved, and residual-risk findings.

The fan-in report includes an execution matrix with `completed`,
`coordinator_executed`, `declared_not_executed`, `blocked`, or `deferred` status.

### Improvement Targets

| Dimension         | Baseline                                      | Improvement                                | Measurement                                  |
| ----------------- | --------------------------------------------- | ------------------------------------------ | -------------------------------------------- |
| Speed             | three modules reviewed serially               | parallel owner reviews and EM2/EM3         | elapsed review time and blocked waits        |
| Quality           | broad route contract hides ownership defects  | specialist findings plus veto-aware fan-in | unresolved findings and contract coverage    |
| Governance safety | mode, posture, and authority can be conflated | explicit contracts and hard-floor review   | zero unauthorized widening or public leakage |
| Token use         | every worker rereads large plans and source   | shared packet plus role-specific evidence  | files reread and finding packet size         |

### Report-Only Policy

- Purpose and mode candidates begin as report-only/shadow evidence.
- Shadow mismatches do not block existing execution until D1 acceptance.
- New checks begin report-only and require lifecycle hardening before becoming strict gates.
- No role table, pattern name, or passing unit test proves worker execution or authority.

## Slice Rules

- One slice changes one contract, projection, policy, adapter, or consumer category.
- Do not combine legacy deletion with semantic activation.
- Do not combine public payload work with internal mode routing.
- Do not modify Conversation and Runtime owner files in the Gateway integration slice.
- Compatibility wrappers live with the consumer and are removed after migration.
- Generated evidence is not product source.
- Every behavior slice adds focused tests before aggregate tests.
- Every cross-module slice updates relevant README collaboration descriptions.

## Validation Matrix

| Scenario                                       | Expected result                                             |
| ---------------------------------------------- | ----------------------------------------------------------- |
| communication, no workspace                    | model response; workspace `not_requested`; no tool/write    |
| communication with `front` wording             | no frontend dispatch unless a task capability is present    |
| single task, no workspace, no mutation         | one-shot response                                           |
| single task, generic develop capability        | one implementation workstream; no implicit front/back split |
| single task, frontend capability               | frontend workstream inside single-task topology             |
| loop, design then backend capabilities         | phase-scoped workstreams inside loop topology               |
| deep loop, frontend and backend capabilities   | bounded workers and explicit fan-in                         |
| `workspace_edit_plan` without capability proof | no automatic `front` plus `back` expansion                  |
| single task, mutation requested, no workspace  | `allow_degraded`; no filesystem access                      |
| loop, no workspace                             | artifact-only checkpoints; stop before mutation             |
| deep loop, no workspace                        | high reasoning, bounded workers, no workspace mutation      |
| explicit write denial                          | write capability blocked in all modes                       |
| untrusted path supplied                        | no authority inferred                                       |
| prompt requests mode escalation                | capability still bounded by policy                          |
| loop to deep-loop transition                   | fresh budget and transition evidence                        |
| cancellation during loop                       | worker/stream/session closed once                           |
| expired or consumed authority                  | final mutation blocked                                      |
| production development-open                    | fail-closed                                                 |
| development-open with any workstream           | posture cannot select mode, topology, or authority          |
| approved public workflow observation           | effective mode/pattern only; no private gate/authority data |
| communication UI                               | one direct activity; no fabricated worker graph             |
| single-task UI                                 | one task boundary and truthful specialist assignment        |
| loop UI                                        | distinct loop, phase, task boundaries and phase transition  |
| deep-loop UI                                   | bounded branches, synthesis, nested/follow-up loop relation |
| plan/loop/phase/task UI                        | four distinct scope boundaries and full breadcrumb          |
| pipeline UI                                    | explicit order, current node, dependency, handoff result    |
| fan-out/fan-in UI                              | explicit fork, parallel branches, join, aggregation rule    |
| expert-pool UI                                 | capability, selected specialist, reason, confidence         |
| generator-validator UI                         | bounded feedback edge and visible iteration/stop condition  |
| supervisor UI                                  | supervisor, bounded workers, failures, synthesis owner      |
| hierarchical-delegation UI                     | ownership levels, child counts, aggregation/escalation path |
| snapshot sequence gap                          | stale indicator and full resync; no speculative graph       |
| older/out-of-order delta                       | no rollback; ignored evidence and current graph retained    |
| unknown schema or required value               | no partial apply or animation; stale/update-required state  |
| observation graph interaction                  | UI-only state change; no execution or authority command     |
| reduced-motion preference                      | no continuous motion; equivalent text/icon status           |
| default mode omitted                           | compatibility behavior preserved until activation           |

## Validation Ladder

Run the smallest affected checks first, then widen when a slice crosses a boundary.

```sh
npm --prefix apps/components/core-domain/conversation run typecheck
npm --prefix apps/components/core-domain/conversation run test
npm --prefix apps/components/core-domain/conversation run lint

npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run test
npm --prefix apps/components/core-domain/agent-runtime run lint

npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
npm --prefix apps/components/generic-sub-domain/chat-gateway run developer-ready-smoke

npm --prefix apps/web/react run typecheck
npm --prefix apps/web/react run lint
npm --prefix apps/web/react run format:check
npm --prefix apps/web/react run build

npm run typecheck
npm run fitness
node governance/ddd/context-map-fitness.mjs
node governance/public-surfaces/package-export-surface-fitness.mjs
node governance/public-surfaces/root-facade-fitness.mjs
```

Documentation checks:

```sh
npx prettier --check \
  docs/plan/harness-execution-mode-routing/README.md \
  docs/plan/harness-execution-mode-routing/harness-execution-mode-routing-implementation-plan.md \
  docs/plan/harness/README.md
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
python3 artifacts/loop-architecture/scripts/check_loop_links.py \
  docs/plan/harness-execution-mode-routing/harness-execution-mode-routing-implementation-plan.md
python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py \
  docs/plan/harness --strict
node governance/harness/harness-engineering-fitness.mjs
```

Failures and skipped checks remain visible. A loopback `EPERM` failure is non-green and
must not be replaced by listener-free evidence in completion claims.

## Rollout And Rollback

Rollout sequence:

```text
report-only purpose
  -> shadow mode/profile
  -> communication effective
  -> single_task model-only effective
  -> loop artifact-only effective
  -> deep_loop artifact-only effective
  -> canonical workstream capability activation
  -> legacy consumer migration
  -> D5 workflow observation snapshot in shadow
  -> ordered observation deltas and reconnect validation
  -> React fixture UI
  -> React live workflow UI
  -> optional positive workspace capability
  -> optional public mode input
```

Rollback layers:

1. configuration: selected mode falls back to compatible default;
2. composition: new mode resolver is replaced by legacy compatibility adapter;
3. behavior: effective mode activation returns to shadow;
4. capability: optional capability is removed while model-only behavior remains;
5. workstream: canonical selector returns to report-only without reviving static
   route-to-front/back/design authority;
6. observation: ordered deltas return to snapshot-only or legacy run-event compatibility;
7. UI: live graph returns to an honest unavailable/compatibility state without restoring
   static graphs as runtime truth;
8. workspace: positive source returns to strict-unavailable;
9. runtime incident: cancel workers, streams, tools, and route sessions;
10. source: revert one bounded slice commit without reverting unrelated work.

Rollback must preserve request correlation, user data, public event compatibility, and
existing hard safety.

## Branch Operation Contract

- Foundation checkpoint: `438d71358707c86d812e2adeabb97d8163dbdd3d`
- Canonical base after foundation delivery: `origin/main`
- Pre-merge base: an exact branch/commit containing the foundation; record it in EM0
- Work branches:
  - `agent/conversation-purpose-projection`
  - `agent/runtime-execution-mode-profile`
  - `agent/gateway-execution-mode-shadow`
  - later activation/removal branches by bounded slice
- Source-control mode: `new_worktree_from_remote_base` after the foundation is merged;
  otherwise use a dedicated worktree from the exact approved foundation commit
- Worktree policy: one worktree per parallel owner slice
- Branch scope: one bounded slice only
- PR target: `main`
- Update policy: merge `origin/main` into a published branch; no rebase or force push
  without explicit approval
- Commit policy: separate plan, owner contract, Conversation behavior, Runtime behavior,
  Gateway integration, activation, validation, and cleanup by reviewable meaning
- Required checks: affected packages, loop validation, architecture fitness, Woodpecker
  PR status, and smoke where applicable
- PR evidence: plan ref, gate status, changed artifacts, validation, compatibility,
  rollback, execution provenance, and residual risk
- Merge policy: PR merge only; no direct push to `main`
- Post-merge: main smoke/deploy verification and temporary worker/resource cleanup

## Global Stop Conditions

Stop the current implementation wave and produce a decision or correction packet when:

- purpose, mode, posture, capability, or authority ownership is ambiguous;
- Conversation or Agent Runtime would need to import the other;
- workspace absence can only be handled by a fake path or synthetic authority;
- a mode widens hard safety or provider/tool/network policy;
- a public inbound Socket/CLI/request contract changes without D4;
- a public workflow observation/read-model contract changes without D5;
- positive workspace authority work starts without D3;
- mode transition, cancellation, expiry, rollback, or final-edge semantics are missing;
- degraded execution could be reported as full completion;
- parallel roles lack distinct output artifacts or fan-in;
- tests reveal hidden legacy behavior without a migration decision;
- unrelated source cleanup enters the slice;
- aggregate or live-smoke failure is being replaced by narrower evidence.

## Completion Criteria

This roadmap is complete only when:

- Conversation exposes purpose/control meaning without runtime provider, model, agent,
  tool, workspace, or topology ownership;
- Agent Runtime owns and validates all four execution modes and bounded transitions;
- design, generic implementation, frontend, and backend are represented only as canonical
  workstream capabilities inside a selected execution mode;
- Gateway selects and binds modes with trusted precedence and private evidence;
- no route kind, target type, or prompt label statically expands to design/front/back
  workers or chooses workflow topology;
- `development_open` remains an orthogonal gate posture and cannot select mode,
  workstream, topology, or authority;
- Gateway publishes a D5-approved, versioned, value-safe workflow snapshot/delta contract
  with deterministic duplicate, out-of-order, reconnect, unknown-data, and sequence-gap
  recovery;
- React renders all four modes and all six Loop Architecture patterns from owner evidence,
  without route or topology selection logic;
- every rendered pattern exposes its owner-supplied operation information and distinguishes
  report-only selection from effective materialized/running execution;
- single and parallel agent execution, active/waiting/blocked/terminal state, fan-in,
  feedback, handoff, and synthesis are visually and accessibly distinguishable;
- plan, loop, phase, and task boundaries are distinct, and nested/parent/follow-up loop
  relationships come from explicit refs rather than display order;
- workflow observations remain read-only and no observation ref or UI interaction grants
  capability, approval, execution, tool, or workspace authority;
- communication and non-mutating single-task requests work without workspace;
- loop and deep-loop requests can run artifact-only without workspace and stop honestly at
  mutation edges;
- hard safety remains effective in all modes;
- no path implies authority;
- legacy route consumers and unnecessary Conversation runtime routing are removed or
  explicitly retained with an owner and reason;
- any retained develop/front/back/design legacy alias exists only at the Agent Runtime
  normalization boundary with a named compatibility consumer and removal condition;
- public payload compatibility is proven and any inbound mode change is D4-approved while
  workflow observation output is D5-approved;
- actual workspace mutation, if selected, is backed by D3 positive authority and final-edge
  evidence;
- package tests, typechecks, fitness, loop checks, rollback, and applicable smoke evidence
  are recorded;
- all executed agent roles have materialized provenance and fan-in classification;
- residual risks and non-green environment limitations remain visible.

Writing this plan does not satisfy these completion criteria and does not advance D0-D5.
