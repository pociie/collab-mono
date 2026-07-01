# Agent Runtime Responsibility Boundary

## Purpose

`features/agent-runtime` is the domain that prepares and governs AI agent execution.
It owns runtime preparation, execution-facing policy, context engineering, handoff, tooling, confidence, trace, and quality feedback for agent work.

It is not a conversation intent classifier, and it is not the chat service orchestrator.

This document records the responsibility boundary before deeper refactoring so that new domain collaborations can be designed around what `agent-runtime` actually provides.

## Module Role

`agent-runtime` provides the runtime domain for AI agent execution.

It answers questions such as:

- Which agent definition and runtime profile should be used?
- Which context package should be loaded?
- Is the context sufficient enough to execute?
- Which tools, skills, MCP servers, hooks, and filesystem boundaries are available?
- Is a handoff package complete enough to continue work?
- Is a dynamic workflow needed for this execution?
- Is the execution confidence high enough?
- How should runtime events be normalized into trace records?
- What quality signals and improvement proposals should be produced after execution?

It does not decide what the user's conversation intent is.
It also does not own websocket delivery, workspace UI approval, or the orchestration of multiple feature modules into a chat service.

## Aggregate Root Read Contract

When an aggregate root exposes a method that does not mutate state, the preferred return value is a domain-named value object, snapshot, reference, or decision object.

Reusable read decisions should not be represented only as raw booleans.
If an existing boolean method is needed for compatibility, keep it as a wrapper around the domain value object.

Example:

```ts
const readiness = preparation.runtimePackageReadiness();

if (!readiness.canPrepareRuntimePackage()) {
  return readiness.snapshot();
}
```

This allows module-internal collaborators to reuse the domain meaning carried by `RuntimePackageReadiness` instead of re-deriving the same decision from primitive flags.

## Core Responsibilities

### 1. Agent Definition Management

`agent-runtime` manages which agents exist and how their runtime-facing settings are described.

This includes:

- agent role and responsibility
- agent instructions
- agent scope
- skill declarations
- MCP declarations
- init script declarations
- team and personal agent setting inheritance
- merging rules for agent configuration

Related domain:

- [agent-definition](../../../features/agent-runtime/domain/agent-definition)

### 2. Runtime Session Preparation

`agent-runtime` prepares a concrete runtime session for a specific request.

This includes:

- which agent profile applies
- which model/runtime policy applies
- which tool policy applies
- how model execution input should be formed
- whether the runtime session requires workspace scope and why
- whether the output contract is plain text or structured output
- how companion agent turns are prepared

Related domain:

- [runtime-session](../../../features/agent-runtime/domain/runtime-session)

### 3. Context Package / Context Engineering

`agent-runtime` decides what context should be loaded into an execution and whether that context is sufficient.

This includes:

- runtime context package construction
- context budget calculation
- loaded context representation
- context inspection
- context sufficiency review
- missing, risky, or misplaced context signals

Related domain:

- [context-package](../../../features/agent-runtime/domain/context-package)

### 4. Handoff

`agent-runtime` represents how work continues across agents, sessions, or context reloads.

This includes:

- handoff package construction
- context needed by the next agent
- previous session and previous context continuation state
- reload-oriented continuation plans
- handoff evidence gate evaluation
- missing evidence reporting for handoff readiness

Related domain:

- [handoff](../../../features/agent-runtime/domain/handoff)

### 5. Tooling / Skill / MCP / Sandbox

`agent-runtime` represents the executable capability configuration available to an agent runtime.

This includes:

- runtime tool capability sets
- skill projection into runtime capabilities
- MCP projection into runtime capabilities
- hook and guardrail capability projection
- filesystem sandbox policy
- MCP descriptor pin and approval policy
- tool capability provisioning

Related domain:

- [tooling](../../../features/agent-runtime/domain/tooling)

### 6. Dynamic Workflow

`agent-runtime` decides whether a request needs a dynamic sub-agent workflow and how such a workflow should be represented before execution.

This includes:

- dynamic workflow planning
- required agent candidate identification
- registered agent coverage evaluation
- dynamic agent proposal
- dynamic workflow materialization
- dynamic workflow execution preparation
- evidence-based proposals for roles such as risk reviewer, context collector, test planner, or specialist agent

Related domain:

- [workflow-declaration](../../../features/agent-runtime/domain/workflow-declaration)

### 7. Execution Confidence / Consensus

`agent-runtime` evaluates whether the current execution is trustworthy enough under the available evidence.

This includes:

- risk evaluation
- verifiability evaluation
- context sufficiency evaluation
- domain complexity evaluation
- execution confidence dimensions
- consensus interpretation across multiple agent results
- runtime confidence preparation

Related domain:

- [confidence](../../../features/agent-runtime/domain/confidence)

### 8. Runtime Trace

`agent-runtime` normalizes runtime execution events into trace concepts that can be observed and inspected consistently.

This includes:

- runtime driver event projection
- runtime preparation trace representation
- execution trace representation
- normalization across OpenAI Agents SDK, Strands SDK, CLI, or other runtime drivers

Related domain:

- [trace](../../../features/agent-runtime/domain/trace)

### 9. Quality / Harness / Improvement Loop

`agent-runtime` records execution observations and turns them into quality signals and improvement candidates.

This includes:

- workflow observation recording
- quality signal calculation
- quality heatmap calculation
- quality gate evaluation
- harness quality dashboard representation
- improvement proposal creation
- automatic improvement selection
- improvement apply and rollback state

Related domain:

- [quality](../../../features/agent-runtime/domain/quality)

## Collaborative Runtime Use Cases

The nine responsibility areas above must not be treated as one-to-one feature buckets.
Most useful runtime behavior is satisfied by collaborations across several responsibility areas.

The public use cases of `agent-runtime` should therefore be described as runtime lifecycle capabilities.
Each use case below may involve agent definitions, runtime session preparation, context packages, handoff, tooling, confidence, trace, and quality at the same time.

### 1. Determine Whether A Task Can Be Executed

External consumers need to ask whether a requested task can safely proceed under the current runtime conditions.

This use case should answer:

- whether the task can run immediately;
- whether more context is required;
- whether a handoff reload is required;
- whether tool or workspace authority is insufficient;
- whether a dynamic workflow is required;
- whether confidence is too low and a review is required;
- whether execution must be blocked.

This is a runtime readiness decision, not a conversation intent classification.

### 2. Prepare A Runtime Execution Package

External consumers need a complete runtime package that can be handed to a model, SDK, CLI driver, or workflow executor.

This use case should provide:

- the selected execution agent or agent profile;
- runtime instructions and execution policy;
- loaded context and context budget;
- available tool, skill, MCP, hook, and sandbox capability;
- output contract;
- handoff continuation data when applicable;
- trace and quality observation hooks required for the run.

The output should describe a prepared execution, not expose internal domain objects.

### 3. Resolve Context Deficiency Before Execution

When a task cannot run because context is insufficient, external consumers need actionable guidance.

This use case should provide:

- missing context categories;
- reusable context already available;
- risky, stale, misplaced, or unnecessary context;
- artifacts, handoff packages, session state, or file hints to reload;
- whether execution should pause, continue with limits, or request context.

The goal is not to repair a prompt after the fact.
The goal is to make the next runtime preparation attempt context-complete.

### 4. Continue Previous Work Across Sessions Or Agents

External consumers need to continue work from a previous session, previous context package, or another agent.

This use case should provide:

- restored work goal;
- relevant prior decisions;
- remaining work;
- required evidence;
- context reload plan;
- next-agent handoff package;
- missing evidence or handoff revision requirements.

The continuation should be reload-oriented.
The next agent should be able to load the right evidence rather than depend on a fragile summary.

### 5. Establish The Runtime Capability Configuration

External consumers need to know what the agent can actually use during execution.

This use case should provide:

- usable tool capability;
- usable skill capability;
- usable MCP capability;
- hook and guardrail capability;
- filesystem read/write boundary;
- approval and descriptor pin requirements;
- SDK or CLI projection data without leaking concrete runtime implementation details into the domain.

This is the safe execution configuration for the run.

### 6. Choose Between Single-Agent And Multi-Agent Execution

External consumers need to know whether one agent is enough or whether a collaborative workflow is required.

This use case should decide:

- whether the selected agent has enough capability;
- whether registered specialist agents are needed;
- whether risk review, test planning, context collection, or design review is needed;
- whether a temporary dynamic agent should be proposed;
- whether work can run in parallel or must be sequential;
- which handoff points are required.

The decision should be evidence-based rather than keyword-based.

### 7. Prepare A Dynamic Workflow For Execution

When multi-agent execution is needed, external consumers need an executable workflow shape.

This use case should provide:

- workflow nodes;
- node responsibility;
- node output expectations;
- node-specific context packages;
- node-specific tool boundaries;
- handoff edges;
- review or consensus points;
- spawn and execution budget validation.

This use case turns a collaboration need into an executable workflow preparation.

### 8. Prepare A Companion Or Sub-Agent Turn

External consumers may need to delegate a focused portion of work to a companion or sub-agent.

This use case should provide:

- delegated work scope;
- selected supporting context;
- expected output;
- evidence the companion must inspect;
- evidence the primary agent or later reviewer will need;
- boundaries that prevent unnecessary full-context transfer.

This is smaller than preparing an entire dynamic workflow.
It prepares one meaningful agent turn in a larger collaboration.

### 9. Evaluate Execution Plan Or Result Trustworthiness

External consumers need to know whether a planned or completed execution is trustworthy enough to continue.

This use case should evaluate:

- output contract satisfaction;
- evidence sufficiency;
- hallucination risk caused by context gaps;
- alignment between tool results and final response;
- risk requiring additional review;
- confidence dimensions relevant to the run.

The output should explain what must happen next when trust is insufficient.

### 10. Judge Consensus Across Multiple Agent Results

External consumers need to compare multiple agent outputs and decide whether they can be merged, revised, or rejected.

This use case should provide:

- agreement points;
- conflict points;
- stronger evidence;
- missing evidence;
- revision request requirements;
- whether human negotiation or additional review is required;
- final merge decision when consensus is sufficient.

This is not a text merge utility.
It is a decision gate and agreement decision.

### 11. Identify Approval, Negotiation, Or Review Requirements

External consumers need to know when a runtime state cannot proceed without another decision.

This use case should identify:

- approval required for tool or workspace authority;
- negotiation required because agent outputs conflict;
- review required because confidence is low;
- plan-only state required for risky workspace changes;
- evidence that must be shown to the user or coordinator.

The UI or websocket publication belongs to `chat-gateway`.
`agent-runtime` provides the runtime decision and supporting evidence.

### 12. Execute A Prepared Runtime Request

External consumers need the prepared runtime request to be executed by the selected runtime configuration.

This use case should support:

- text response generation;
- structured output generation;
- workflow execution;
- common result normalization;
- provider event normalization;
- output contract failure handling;
- runtime failure representation.

Concrete OpenAI, Strands, CLI, MCP, or filesystem implementations belong in adapters and composition.

### 13. Record Runtime Trace And Explanation Data

External consumers need to inspect why a runtime action happened.

This use case should record or expose:

- runtime preparation trace;
- driver event trace;
- tool call trace;
- context loading trace;
- handoff trace;
- confidence decision trace;
- quality decision trace.

The trace should make runtime behavior inspectable without exposing provider-specific event shapes as domain concepts.

### 14. Evaluate Runtime Engineering Quality

External consumers need to know whether context engineering, handoff, dynamic workflow, and tool use behaved well.

This use case should evaluate:

- context sufficiency quality;
- tool selection quality;
- handoff quality;
- dynamic workflow quality;
- output contract adherence;
- evidence coverage;
- harness metric results;
- quality heatmap signals.

This use case supports observer and harness workflows.

### 15. Propose, Apply, And Roll Back Improvements

External consumers need to improve future runtime behavior based on observed quality.

This use case should provide:

- recurring failure pattern identification;
- improvement proposal creation;
- auto-apply eligibility;
- improvement application;
- post-application observation;
- rollback when an improvement is harmful.

This closes the loop between runtime observation and runtime engineering improvement.

## Reusable Collaboration Domains

The collaborative use cases above should be satisfied by reusable domain collaborations rather than by one use-case-specific object per requirement.
The names below are the preferred domain language for future refactoring.

These names do not require immediate one-to-one physical directories.
They are reusable collaboration domains that can later guide aggregate, policy, domain service, and application port boundaries.

### 1. Plan

`Plan` represents the runtime-facing work to be prepared, evaluated, delegated, executed, observed, or improved.

It should normalize external execution requests into runtime language without reclassifying conversation intent.
It is reused by execution readiness, context preparation, agent collaboration, decision gates, observation, quality, and improvement use cases.

### 2. Agent Capability

`Agent Capability` represents what registered, dynamic, personal, or team agents can do under the current runtime settings.

It is reused when selecting an execution agent, checking registered agent coverage, proposing dynamic agents, preparing companion turns, judging confidence, and proposing improvements.

### 3. Runtime Context

`Runtime Context` represents the context package, loaded context, missing context, budget, sufficiency, and context reuse state for a runtime plan.

It is reused by execution readiness, execution package preparation, context deficiency resolution, handoff, companion turns, trust decisions, quality evaluation, and improvement proposals.

### 4. Handoff

`Handoff` represents continuation across sessions, agents, context reloads, and workflow steps.

It is reused by previous work continuation, dynamic workflow preparation, companion turns, evidence gate evaluation, consensus revision, trace, and quality assessment.

### 5. Execution Configuration

`Execution Configuration` represents the safe runtime execution configuration.

It includes tool, skill, MCP, hook, sandbox, output contract, approval, and provider projection constraints without exposing concrete SDK, CLI, MCP, filesystem, or provider implementations to the domain.

It is reused by runtime package preparation, capability configuration establishment, dynamic workflow node preparation, approval requirement detection, runtime execution, and quality evaluation.

### 6. Execution Readiness

`Execution Readiness` represents whether a plan can proceed under the current agent capability, context, handoff, execution configuration, and decision gate evidence.

It is reused by task executability checks, runtime execution package preparation, context deficiency resolution, approval or review transitions, and blocked execution decisions.

Expected outcomes include:

- ready;
- needs context;
- needs handoff reload;
- needs approval;
- needs review;
- needs dynamic workflow;
- blocked.

### 7. Agent Collaboration

`Agent Collaboration` represents how one or more agents should cooperate to satisfy a plan.

It is reused by single-agent versus multi-agent selection, dynamic workflow preparation, companion turns, consensus decisions, handoff edges, review points, and workflow quality evaluation.

### 8. Decision Gate

`Decision Gate` represents confidence, consensus, approval, review, and negotiation decisions.

It is reused by execution readiness, execution trustworthiness evaluation, consensus judgment, approval or negotiation requirement detection, quality evaluation, and improvement proposal generation.

### 9. Runtime Execution

`Runtime Execution` represents the lifecycle of a prepared runtime request.

It should describe execution state and result meaning without depending on concrete OpenAI, Strands, CLI, MCP, filesystem, or provider implementations.

It is reused by prepared request execution, structured output handling, workflow execution, failure representation, trace, and quality observation.

### 10. Observation

`Observation` represents runtime explanation data.

It is reused by trace recording, driver event normalization, context loading explanation, tool call explanation, handoff trace, decision gate trace, quality evaluation, and harness inspection.

### 11. Quality

`Quality` represents whether runtime engineering behaved well.

It is reused by context engineering evaluation, tool selection evaluation, handoff quality evaluation, dynamic workflow quality evaluation, output contract adherence checks, harness metrics, heatmaps, and improvement proposal generation.

### 12. Improvement

`Improvement` represents the lifecycle of runtime engineering changes driven by observed quality.

It is reused by recurring failure pattern identification, proposal creation, auto-apply decisions, application, post-application observation, rollback, and rejection.

## Collaboration Domain Objects

The object names below should express domain concepts inside each collaboration.
Avoid repeating the domain name in every object name when a stronger concept exists.

Each object should provide behavior through messages, not only carry data.
Roles identify polymorphic abilities that multiple objects may implement.
Responsibilities describe what each object must provide inside its collaboration.

### 1. Plan Objects

| Object | Role | Responsibilities |
|---|---|---|
| `Plan` | Work aggregate | Preserves goal, authority, constraints, expected outcome, and evidence as one runtime-facing work unit. |
| `Goal` | Work intent | States what must be achieved without reclassifying conversation intent. |
| `Authority` | Permission boundary | Describes read-only, plan-only, approval-required, or write-capable authority. |
| `Constraint` | Execution limit | Represents budget, workspace, safety, time, or output limits that shape the plan. |
| `Outcome` | Result expectation | Describes the result shape the plan is allowed to produce. |
| `Evidence` | Supporting basis | Carries route, knowledge, handoff, user, or prior-run evidence already provided to the domain. |
| `ChatRuntimeRouteRequirement` | Route requirement value object | Describes workspace root, workspace edit approval hook, workspace edit output, and route-required capability requirements derived from a runtime route. |

Polymorphic roles:

- `Outcome`
  - `TextOutcome`
  - `StructuredOutcome`
  - `WorkflowOutcome`
  - `ReviewOutcome`
- `Evidence`
  - `RouteEvidence`
  - `KnowledgeEvidence`
  - `HandoffEvidence`
  - `UserEvidence`

Expected messages:

- `plan.requiresApproval()`
- `plan.requiresContext()`
- `plan.expectedOutcome()`
- `route.requirement()`
- `outcome.accepts(contract)`

### 2. Agent Capability Objects

| Object | Role | Responsibilities |
|---|---|---|
| `CapabilityManifest` | Capability aggregate | Presents registered, dynamic, personal, and team agent capabilities as a comparable runtime manifest. |
| `Capability` | Performable ability | Describes a specific ability an agent can offer. |
| `Requirement` | Needed ability | Describes what the plan requires from an agent or agent group. |
| `Coverage` | Capability fit | Explains which requirements are covered, missing, partial, or conflicted. |
| `Candidate` | Agent option | Represents a registered, dynamic, personal, or team agent that may satisfy the plan. |
| `Gap` | Missing ability | Explains why the current manifest is not enough and what kind of candidate may be needed. |

Polymorphic roles:

- `Capability`
  - `SkillCapability`
  - `McpCapability`
  - `ReviewCapability`
  - `ImplementationCapability`
  - `ContextCollectionCapability`
- `Candidate`
  - `RegisteredCandidate`
  - `DynamicCandidate`
  - `PersonalCandidate`
  - `TeamCandidate`

Expected messages:

- `manifest.coverageFor(requirement)`
- `capability.satisfies(requirement)`
- `coverage.hasGap()`
- `gap.suggestCandidateProfile()`

### 3. Runtime Context Objects

| Object | Role | Responsibilities |
|---|---|---|
| `Package` | Context aggregate | Groups the context selected for a plan and preserves inspection findings. |
| `Item` | Context material | Represents a context unit that may be loaded, reused, rejected, or reloaded. |
| `Budget` | Context capacity | Describes capacity, priority, and tradeoffs for context loading. |
| `Finding` | Context inspection result | Represents missing, stale, risky, misplaced, redundant, or unsafe context. |
| `Gap` | Missing context need | Describes the context needed before the plan can continue. |
| `LoadRequest` | Reload instruction | Describes which source should be loaded or refreshed. |
| `ContextReviewRequirement` | Context review value object | Describes whether deterministic inspection must be escalated to an LLM context reviewer and why. |

Polymorphic roles:

- `Item`
  - `ArtifactItem`
  - `FileItem`
  - `HandoffItem`
  - `SessionItem`
  - `ToolResultItem`
  - `KnowledgeItem`
- `Finding`
  - `MissingFinding`
  - `StaleFinding`
  - `RiskFinding`
  - `RedundantFinding`

Expected messages:

- `package.inspectFor(plan)`
- `package.prioritizeWith(budget)`
- `item.isReusableFor(plan)`
- `gap.toLoadRequest()`

### 4. Handoff Objects

| Object | Role | Responsibilities |
|---|---|---|
| `Package` | Continuation aggregate | Preserves the state another agent or session needs in order to continue work. |
| `Goal` | Continuation intent | States the goal the next agent or session must continue. |
| `Decision` | Prior decision | Preserves decisions that should not be rediscovered. |
| `RemainingWork` | Open work | Describes what still needs to be completed. |
| `Evidence` | Continuation basis | Provides the evidence the next participant must inspect. |
| `Gap` | Handoff deficiency | Describes missing evidence or state that blocks continuation. |
| `ReloadPlan` | Reload instruction | Describes evidence that should be reloaded instead of summarized. |
| `HandoffReloadRequirement` | Reload requirement value object | Describes include, exclude, request, required-context-kind, and operator-review requirements derived from a reload plan. |
| `RevisionRequest` | Handoff repair request | Describes what must be revised in the handoff package. |
| `HandoffPackageReadiness` | Package readiness value object | Describes whether the package is ready, needs context, requires approval, or carries blockers. |
| `ContinuationAvailability` | Continuation reuse value object | Describes whether prior session state can be reused and which freshness/propagation should be applied to projected context refs. |

Polymorphic roles:

- `Evidence`
  - `DecisionEvidence`
  - `CodeEvidence`
  - `ContextEvidence`
  - `ToolEvidence`
  - `QualityEvidence`

Expected messages:

- `package.canContinue()`
- `package.missingEvidence()`
- `package.reloadPlan()`
- `reloadPlan.requirement()`
- `package.requestRevision()`

### 5. Execution Configuration Objects

| Object | Role | Responsibilities |
|---|---|---|
| `Configuration` | Execution aggregate | Groups tool, skill, MCP, hook, sandbox, output, approval, and provider projection constraints. |
| `Grant` | Allowed capability | Represents a runtime capability allowed under the current configuration. |
| `Boundary` | Safety boundary | Represents filesystem, workspace, sandbox, and provider limits. |
| `Contract` | Output agreement | Describes the expected output shape and validation expectations. |
| `Approval` | Human authority need | Describes approval required before a capability can be used. |
| `Projection` | Provider-neutral projection | Provides SDK or CLI projection data without exposing concrete provider details. |
| `ToolCapabilityAccess` | Capability access value object | Summarizes selected capabilities, blocked tool capabilities, and required approvals for runtime use. |
| `RuntimeOutputRequirement` | Output requirement value object | Describes structured-generation, human-approval, verification, and workflow-expected-output requirements derived from an output contract. |

Polymorphic roles:

- `Grant`
  - `ToolGrant`
  - `SkillGrant`
  - `McpGrant`
  - `HookGrant`
- `Projection`
  - `SdkProjection`
  - `CliProjection`

Expected messages:

- `configuration.allows(grant)`
- `configuration.requiresApproval()`
- `configuration.within(boundary)`
- `contract.accepts(resultShape)`
- `contract.requirement()`

### 6. Execution Readiness Objects

| Object | Role | Responsibilities |
|---|---|---|
| `Clearance` | Proceeding decision | States whether execution may proceed, pause, request another step, or block. |
| `Obstacle` | Readiness blocker | Describes what prevents the plan from proceeding. |
| `Interruption` | Required next action | Represents the next runtime state visible to the application use case. |
| `RecoveryPath` | Retry path | Describes what must change before preparation can be retried. |
| `Priority` | Blocker order | Ranks competing obstacles by what should be handled first. |

Polymorphic roles:

- `Interruption`
  - `ContextRequest`
  - `ApprovalRequest`
  - `HandoffReload`
  - `ReviewRequest`
  - `WorkflowRequest`
  - `BlockedState`
- `Obstacle`
  - `ContextObstacle`
  - `AuthorityObstacle`
  - `CapabilityObstacle`
  - `ConfidenceObstacle`
  - `HandoffObstacle`

Expected messages:

- `clearance.canProceed()`
- `clearance.interruption()`
- `obstacle.requiresHumanAction()`
- `recoveryPath.nextStep()`

### 7. Agent Collaboration Objects

| Object | Role | Responsibilities |
|---|---|---|
| `Collaboration` | Agent cooperation aggregate | Describes how one or more agents should cooperate to satisfy a plan. |
| `Need` | Cooperation reason | Explains why single-agent execution is enough or insufficient. |
| `Role` | Participant responsibility | Describes the responsibility a participant contributes. |
| `Participant` | Agent participant | Represents a registered, dynamic, companion, personal, or team agent in the collaboration. |
| `Step` | Assigned work | Describes one unit of work assigned to a participant. |
| `Link` | Dependency relation | Describes sequencing, parallelization, handoff, or review dependency. |
| `Checkpoint` | Review point | Describes where consensus, review, or validation must happen. |
| `WorkflowComposition` | Workflow shape value object | Describes whether the collaboration is empty, single-agent, or multi-agent and whether the workflow can be prepared. |
| `WorkflowRoutingDecision` | Workflow routing value object | Describes the selected routing strategy and entry agent for declared workflow edges. |
| `MaterializationReadiness` | Workflow materialization value object | Describes whether a validated workflow can be materialized, whether approval is required, and which nodes can participate in the materialized workflow. |

Polymorphic roles:

- `Role`
  - `ImplementationRole`
  - `RiskReviewRole`
  - `TestPlanningRole`
  - `ContextCollectionRole`
  - `DesignReviewRole`
- `Link`
  - `SequentialLink`
  - `ParallelLink`
  - `HandoffLink`
  - `ReviewLink`

Expected messages:

- `collaboration.workflowComposition()`
- `workflowRouting.decision()`
- `materializationReadiness.materializedStatus()`
- `step.expectedOutput()`
- `checkpoint.requiresConsensus()`

### 8. Decision Gate Objects

| Object | Role | Responsibilities |
|---|---|---|
| `Gate` | Decision aggregate | Controls whether execution may proceed, pause, revise, negotiate, review, approve, or block. |
| `Signal` | Decision evidence | Represents risk, verification, context, authority, or conflict evidence. |
| `Decision` | Gate result | Describes the next decision state. |
| `Score` | Confidence measure | Represents dimensioned confidence rather than a single opaque number. |
| `Requirement` | Additional decision need | Describes approval, review, negotiation, or revision requirements. |
| `Revision` | Rework request | Describes evidence or output that must be corrected. |
| `RuntimeTaskProfileModel` | Runtime profile read model | Provides domain value-object reads over the runtime task profile snapshot without changing the public snapshot shape. |
| `RuntimeCapabilityDemand` | Capability demand value object | Describes required capability count and complexity derived from a runtime task profile. |
| `RuntimeToolExposure` | Tool exposure value object | Describes workspace write, shell, provider-native tool, and approval-required capability exposure. |
| `RuntimeContextNeed` | Context need value object | Describes missing context, risky or misplaced context, and handoff reload need. |
| `RuntimeVerificationNeed` | Verification need value object | Describes available verification evidence and whether required verification evidence is missing. |

Polymorphic roles:

- `Decision`
  - `Proceed`
  - `NeedsApproval`
  - `NeedsReview`
  - `NeedsNegotiation`
  - `NeedsRevision`
  - `Blocked`
- `Signal`
  - `RiskSignal`
  - `VerificationSignal`
  - `ContextSignal`
  - `AuthoritySignal`
  - `ConflictSignal`

Expected messages:

- `gate.decision()`
- `gate.canProceed()`
- `runtimeTaskProfile.verificationNeed()`
- `decision.requiresApproval()`
- `decision.requiredEvidence()`

### 9. Runtime Execution Objects

| Object | Role | Responsibilities |
|---|---|---|
| `Run` | Execution aggregate | Owns provider-neutral execution lifecycle state. |
| `Request` | Execution input | Describes what the runtime driver should execute without exposing provider-specific details. |
| `State` | Lifecycle state | Represents prepared, running, completed, failed, cancelled, violated, or retry-required state. |
| `Result` | Execution output | Represents successful text, structured, or workflow output. |
| `Failure` | Failure meaning | Represents why execution failed and what can happen next. |
| `RetryPlan` | Retry instruction | Describes whether retry is allowed and what must change. |

Polymorphic roles:

- `Failure`
  - `ProviderFailure`
  - `ContractFailure`
  - `ToolFailure`
  - `SandboxFailure`
  - `TimeoutFailure`
- `Result`
  - `TextResult`
  - `StructuredResult`
  - `WorkflowResult`

Expected messages:

- `run.start()`
- `run.complete(result)`
- `run.fail(failure)`
- `failure.canRetry()`

### 10. Observation Objects

| Object | Role | Responsibilities |
|---|---|---|
| `Timeline` | Observation aggregate | Orders meaningful runtime events and exposes explanations. |
| `Event` | Observed occurrence | Represents a normalized runtime event. |
| `Explanation` | Audience-facing account | Describes runtime behavior for the appropriate audience. |
| `Redaction` | Sensitive data protection | Removes secrets, private context, and unsafe content from observations. |
| `EvidenceTrail` | Traceable basis | Provides reusable evidence for decision gates, quality, and improvement. |

Polymorphic roles:

- `Event`
  - `ContextLoaded`
  - `ToolUsed`
  - `GateDecided`
  - `HandoffLoaded`
  - `OutputValidated`
  - `DriverReported`

Expected messages:

- `timeline.record(event)`
- `timeline.explainFor(audience)`
- `event.toQualityEvidence()`
- `redaction.apply(event)`

### 11. Quality Objects

| Object | Role | Responsibilities |
|---|---|---|
| `Assessment` | Quality aggregate | Evaluates runtime engineering quality from observations and metrics. |
| `Signal` | Quality evidence | Represents an observation that affects quality. |
| `Metric` | Measurement rule | Describes threshold, score, and metric intent. |
| `Heatmap` | Repeated weakness map | Groups repeated quality signals by affected area. |
| `Finding` | Actionable quality issue | Describes a quality issue that may lead to improvement. |
| `Regression` | Quality decline | Describes quality becoming worse than prior observations. |

Polymorphic roles:

- `Signal`
  - `ContextSignal`
  - `ToolSignal`
  - `HandoffSignal`
  - `WorkflowSignal`
  - `OutputSignal`

Expected messages:

- `assessment.passes()`
- `assessment.findings()`
- `signal.affects(area)`
- `finding.toImprovementTarget()`

### 12. Improvement Objects

| Object | Role | Responsibilities |
|---|---|---|
| `Proposal` | Improvement proposal | Describes what should change and why. |
| `Target` | Change target | Identifies what the improvement affects. |
| `Change` | Change unit | Describes one applicable modification. |
| `Application` | Applied lifecycle | Tracks applied, observed, failed, rolled back, or rejected state. |
| `Effect` | Post-apply evidence | Describes whether the improvement helped. |
| `Rollback` | Reversal option | Describes how an applied improvement can be undone. |

Polymorphic roles:

- `Target`
  - `AgentTarget`
  - `ContextTarget`
  - `HandoffTarget`
  - `ConfigurationTarget`
  - `CollaborationTarget`
  - `MetricTarget`
- `Change`
  - `AgentChange`
  - `ContextChange`
  - `PolicyChange`
  - `ConfigurationChange`
  - `WorkflowChange`

Expected messages:

- `proposal.requiresReview()`
- `proposal.canAutoApply()`
- `application.observe(effect)`
- `rollback.isAvailable()`

## Aggregate Boundaries And Domain Services

Each reusable collaboration domain should be treated as a bounded context candidate.
External code should use the aggregate root or a domain service entry point instead of reaching into internal entities or value objects.

The classifications below are design targets for refactoring.
They do not require an immediate file move, but they define which object should own state transitions and which objects should remain internal to the aggregate boundary.

### 1. Plan Boundary

Aggregate root:

- `Plan`

Entities:

- None required initially.
  Most plan members should remain value objects unless they gain identity or lifecycle.

Value objects:

- `Goal`
- `Authority`
- `Constraint`
- `Outcome`
- `Evidence`

Domain services:

- `PlanAdmission`
  - Coordinates plan scope, authority, expected outcome, and initial evidence policies to decide whether an external request can become a runtime plan.

Domain events:

- `PlanAdmitted`
- `PlanRejected`
- `PlanAuthorityRequired`

### 2. Agent Capability Boundary

Aggregate root:

- `CapabilityManifest`

Entities:

- `Candidate`
  - Has identity as a registered, dynamic, personal, or team agent option.
- `Gap`
  - May become an entity when missing capability is tracked across readiness, collaboration, and improvement.

Value objects:

- `Capability`
- `Requirement`
- `Coverage`

Domain services:

- `CoverageAssessment`
  - Compares a plan requirement with a capability manifest.
- `CandidateSelection`
  - Coordinates candidate preference when several agents can satisfy a plan.

Domain events:

- `CapabilityGapDetected`
- `RegisteredAgentCovered`
- `DynamicAgentSuggested`

### 3. Runtime Context Boundary

Aggregate root:

- `Package`

Entities:

- `Item`
  - Has identity when it is tied to a source, lifecycle, reload state, or inspection history.
- `Finding`
  - Has identity when it must be tracked, resolved, or converted into recovery work.

Value objects:

- `Budget`
- `Gap`
- `LoadRequest`

Domain services:

- `ContextInspection`
  - Produces context findings for a plan and package.
- `ContextRecovery`
  - Converts context gaps into load requests and retry requirements.

Domain events:

- `ContextGapDetected`
- `ContextReloadRequested`
- `ContextPackageAccepted`

### 4. Handoff Boundary

Aggregate root:

- `Package`

Entities:

- `Decision`
  - Preserves prior decisions that should not be rediscovered.
- `RemainingWork`
  - Tracks unfinished work that may later be completed or reassigned.
- `RevisionRequest`
  - Tracks requested handoff repair work.

Value objects:

- `Goal`
- `Evidence`
- `Gap`
- `ReloadPlan`
- `HandoffPackageReadiness`

Domain services:

- `ContinuationAssessment`
  - Decides whether work can continue from the handoff package.
- `HandoffRepair`
  - Separates reload needs from handoff revision needs.

Domain events:

- `HandoffReady`
- `HandoffReloadRequired`
- `HandoffRevisionRequested`

### 5. Execution Configuration Boundary

Aggregate root:

- `Configuration`

Entities:

- `Grant`
  - Has identity when capability access can be approved, revoked, or audited.
- `Approval`
  - Has lifecycle when human authority is required before execution.

Value objects:

- `Boundary`
- `Contract`
- `Projection`

Domain services:

- `ConfigurationCompatibility`
  - Detects conflicts between plan authority, agent capability, runtime context, and execution configuration.
- `ProviderProjectionPreparation`
  - Prepares provider-neutral projection data without introducing concrete SDK or CLI knowledge.

Domain events:

- `ConfigurationPrepared`
- `ApprovalRequired`
- `ConfigurationRejected`

### 6. Execution Readiness Boundary

Aggregate root:

- `Clearance`

Entities:

- `Obstacle`
  - Has lifecycle when blockers must be tracked until recovery.
- `Interruption`
  - Has lifecycle when the next external state transition must be observed or completed.

Value objects:

- `RecoveryPath`
- `Priority`

Domain services:

- `ReadinessAssessment`
  - Coordinates plan, capability, context, handoff, execution configuration, and decision gate evidence to produce clearance.

Domain events:

- `ExecutionCleared`
- `ExecutionInterrupted`
- `ExecutionBlocked`
- `RecoveryPathSuggested`

### 7. Agent Collaboration Boundary

Aggregate root:

- `Collaboration`

Entities:

- `Participant`
  - Has identity as an agent participating in the collaboration.
- `Step`
  - Has assignment and execution lifecycle.
- `Checkpoint`
  - Has review, validation, or consensus lifecycle.

Value objects:

- `Need`
- `Role`
- `Link`
- `WorkflowComposition`

Domain services:

- `CollaborationPlanning`
  - Coordinates plan, capability manifest, context, and decision gate evidence to shape agent collaboration.
- `CompanionTurnPreparation`
  - Decides the scope, evidence, context, and expected output for one companion turn.

Domain events:

- `SingleAgentAccepted`
- `CollaborationRequired`
- `CompanionTurnPrepared`
- `DynamicAgentProposed`

### 8. Decision Gate Boundary

Aggregate root:

- `Gate`

Entities:

- `Requirement`
  - Has lifecycle when approval, review, negotiation, or revision must be completed before progress.
- `Revision`
  - Has lifecycle when output or evidence must be corrected.

Value objects:

- `Signal`
- `Decision`
- `Score`

Domain services:

- `GateAssessment`
  - Coordinates confidence, consensus, authority, review, and negotiation signals into a gate decision.
- `ConsensusAssessment`
  - Compares multiple agent outputs and identifies agreement, conflict, missing evidence, or revision need.

Domain events:

- `GatePassed`
- `ApprovalRequired`
- `ReviewRequired`
- `NegotiationRequired`
- `RevisionRequired`

### 9. Runtime Execution Boundary

Aggregate root:

- `Run`

Entities:

- `Request`
  - Has identity when it is retried, correlated with trace, or associated with provider-neutral execution lifecycle.
- `RetryPlan`
  - Has lifecycle when retry conditions must be tracked.

Value objects:

- `State`
- `Result`
- `Failure`

Domain services:

- `ResultValidation`
  - Compares execution result with the expected contract.
- `FailureInterpretation`
  - Interprets normalized failure evidence as retry, abort, review, or blocked outcome.

Domain events:

- `RunStarted`
- `RunCompleted`
- `RunFailed`
- `ContractViolated`
- `RetryRequired`

### 10. Observation Boundary

Aggregate root:

- `Timeline`

Entities:

- `Event`
  - Has occurrence identity, time, source, and correlation.
- `EvidenceTrail`
  - Has identity when reused by decision gates, quality, and improvement.

Value objects:

- `Explanation`
- `Redaction`

Domain services:

- `EventProjection`
  - Normalizes runtime, tool, context, handoff, and decision events into observation events.
- `ExplanationPreparation`
  - Produces audience-appropriate explanations.
- `RedactionReview`
  - Applies sensitive observation rules before an event is exposed.

Domain events:

- `EventRecorded`
- `TraceRedacted`
- `ExplanationPrepared`

### 11. Quality Boundary

Aggregate root:

- `Assessment`

Entities:

- `Finding`
  - Has lifecycle when it can become an improvement candidate.
- `Regression`
  - Has identity when compared against prior observations or quality baselines.

Value objects:

- `Signal`
- `Metric`
- `Heatmap`

Domain services:

- `QualityEvaluation`
  - Converts observations and metrics into quality signals, findings, and gate results.
- `HeatmapComputation`
  - Groups repeated signals into quality heatmap areas.
- `RegressionDetection`
  - Compares current and previous observations to detect quality decline.

Domain events:

- `QualityAssessed`
- `QualityGateFailed`
- `RegressionDetected`
- `ImprovementCandidateFound`

### 12. Improvement Boundary

Aggregate root:

- `Proposal`

`Proposal` is the preferred aggregate root for the current application direction.
Improvement begins as a proposal, and not every proposal becomes an applied change.
Review, auto-apply, rejection, and approval decisions all happen before or around the proposal lifecycle, so `Application` should remain inside the `Proposal` boundary unless applied-change lifecycle later becomes independently complex.

Entities:

- `Application`
  - Tracks applied, observed, failed, rolled back, or rejected state.
- `Rollback`
  - Tracks available reversal options for an applied change.

Value objects:

- `Target`
- `Change`
- `Effect`

Domain services:

- `ImprovementPlanning`
  - Converts quality findings into improvement proposals.
- `ApplyDecision`
  - Decides whether a proposal should be auto-applied, reviewed, rejected, or held.
- `EffectAssessment`
  - Decides whether post-application observation shows the improvement worked.

Domain events:

- `ImprovementProposed`
- `ImprovementApproved`
- `ImprovementApplied`
- `ImprovementObserved`
- `ImprovementRolledBack`
- `ImprovementRejected`

## Aggregate Reference Rule

Within each bounded context candidate, mutable state should be changed through the aggregate root.
Application use cases should not directly coordinate internal entities across aggregate boundaries.

When a read model is needed outside a boundary, expose snapshots or projections rather than mutable domain objects.
Because `Package` appears in both Runtime Context and Handoff, external read models should use explicit names such as `ContextPackageSnapshot` and `HandoffPackageSnapshot`.

## Collaboration Domain Policies

Each reusable collaboration domain should express its business judgment through policies.
Policies do not call external systems, create concrete adapters, or perform runtime wiring.
They decide what the domain means under the evidence already provided to it.

### 1. Plan Policies

- `PlanScopePolicy`
  - Decides whether a requested plan is within the runtime responsibility boundary.
- `PlanAuthorityPolicy`
  - Decides whether the plan can proceed with the current authority or requires approval.
- `ExpectedOutcomePolicy`
  - Decides whether the requested outcome is compatible with the plan goal and runtime output contract.
- `PlanEvidencePolicy`
  - Decides whether the plan has enough initial evidence to enter runtime preparation.

### 2. Agent Capability Policies

- `AgentCoveragePolicy`
  - Decides whether registered agents cover the plan's required capabilities.
- `AgentSelectionPolicy`
  - Decides which candidate agent should be preferred for the plan.
- `DynamicAgentEligibilityPolicy`
  - Decides whether a temporary dynamic agent may be proposed.
- `AgentInheritancePolicy`
  - Decides how personal, team, and default agent settings are merged.
- `CapabilityCompatibilityPolicy`
  - Decides whether an agent capability is compatible with the plan and execution configuration.

### 3. Runtime Context Policies

- `ContextBudgetPolicy`
  - Decides which context should be prioritized under the available budget.
- `ContextSufficiencyPolicy`
  - Decides whether the current context is sufficient for the plan.
- `ContextReusePolicy`
  - Decides whether prior session, handoff, or artifact context can be reused.
- `ContextRiskPolicy`
  - Decides whether context is stale, risky, misplaced, redundant, or unsafe.
- `ContextReloadPolicy`
  - Decides which context must be reloaded before runtime preparation can continue.

### 4. Handoff Policies

- `HandoffEvidenceGatePolicy`
  - Decides whether a handoff package has enough evidence for continuation.
- `HandoffContinuationPolicy`
  - Decides whether previous work can be continued by another agent or session.
- `HandoffReloadPolicy`
  - Decides which evidence should be reloaded instead of relying on a fragile summary.
- `HandoffRevisionPolicy`
  - Decides whether the handoff package itself must be revised before continuation.

### 5. Execution Configuration Policies

- `ToolCapabilityPolicy`
  - Decides whether required tool capability is available and allowed for the plan.
- `McpApprovalPolicy`
  - Decides whether MCP descriptor pinning, approval, or restriction is required.
- `SandboxPolicy`
  - Decides whether read/write boundaries, symlinks, blocked patterns, and runtime roots are acceptable.
- `OutputContractPolicy`
  - Decides whether the output contract is compatible with the requested execution.
- `ExecutionConfigurationCompatibilityPolicy`
  - Decides whether agent capability, runtime context, plan authority, and execution configuration conflict.

### 6. Execution Readiness Policies

- `ExecutionReadinessPolicy`
  - Decides whether execution is ready, blocked, or waiting on another runtime condition.
- `ReadinessPriorityPolicy`
  - Decides which readiness blocker should be addressed first when several blockers exist.
- `ExecutionInterruptionPolicy`
  - Decides whether the next state should request context, handoff reload, approval, review, dynamic workflow, or blocking.
- `ReadinessRecoveryPolicy`
  - Decides what must change before runtime preparation can be retried.

### 7. Agent Collaboration Policies

- `CollaborationNeedPolicy`
  - Decides whether the plan should remain single-agent or require multi-agent collaboration.
- `RegisteredAgentPriorityPolicy`
  - Decides when registered agents should be preferred over dynamic agent proposals.
- `DynamicAgentProposalPolicy`
  - Decides which dynamic agent roles may be proposed under the current evidence.
- `CollaborationTopologyPolicy`
  - Decides whether collaboration should be sequential, parallel, review-oriented, or handoff-oriented.
- `CompanionTurnPolicy`
  - Decides what scope, context, evidence, and output expectation should be delegated to a companion agent.

### 8. Decision Gate Policies

- `ConfidencePolicy`
  - Decides whether confidence is sufficient across risk, verifiability, context, capability, and complexity evidence.
- `ConsensusPolicy`
  - Decides whether multiple agent outputs agree, conflict, or require revision.
- `ApprovalPolicy`
  - Decides whether tool, workspace, or authority usage requires approval.
- `ReviewPolicy`
  - Decides whether additional review is required before continuing.
- `NegotiationPolicy`
  - Decides whether conflicting proposals or decision ownership issues require negotiation.

### 9. Runtime Execution Policies

- `RuntimeExecutionPolicy`
  - Decides whether a prepared runtime request may transition into running, completed, failed, cancelled, or retry-required state.
- `OutputValidationPolicy`
  - Decides whether a result satisfies the expected output contract.
- `RuntimeFailurePolicy`
  - Decides whether a failure should abort, retry, request review, or produce a blocked result.
- `RetryPolicy`
  - Decides whether retry is allowed and under which changed conditions.

### 10. Observation Policies

- `ObservationProjectionPolicy`
  - Decides which runtime events should be projected into observation records.
- `TraceRetentionPolicy`
  - Decides how much trace detail should be retained and for how long.
- `SensitiveObservationPolicy`
  - Decides which sensitive context, secrets, or unsafe content must be excluded from observation.
- `ExplanationPolicy`
  - Decides which observation details are appropriate for user, developer, observer, or harness views.

### 11. Quality Policies

- `QualitySignalPolicy`
  - Decides which observations should become quality signals.
- `HarnessMetricPolicy`
  - Decides how harness metrics are evaluated and thresholded.
- `QualityGatePolicy`
  - Decides whether runtime engineering quality passes the required gate.
- `RegressionPolicy`
  - Decides whether the current run regressed compared with prior observations.
- `QualityHeatmapPolicy`
  - Decides how repeated quality signals are grouped into heatmap areas.

### 12. Improvement Policies

- `ImprovementProposalPolicy`
  - Decides which quality findings should become improvement proposals.
- `AutoApplyPolicy`
  - Decides whether an improvement can be applied without human review.
- `ImprovementRiskPolicy`
  - Decides whether an improvement is risky or requires additional approval.
- `RollbackPolicy`
  - Decides whether an applied improvement can or should be rolled back.
- `ImprovementEffectPolicy`
  - Decides whether post-application observations indicate that the improvement worked.

## Use Case To Collaboration Domain Map

The following table keeps the design focused on reusable collaborations instead of one-to-one mappings between use cases and domain folders.

| Use case | Primary reusable collaboration domains |
|---|---|
| Determine whether a task can be executed | Plan, Agent Capability, Runtime Context, Handoff, Execution Configuration, Execution Readiness, Decision Gate |
| Prepare a runtime execution package | Plan, Agent Capability, Runtime Context, Handoff, Execution Configuration, Execution Readiness, Observation, Quality |
| Resolve context deficiency before execution | Plan, Runtime Context, Handoff, Execution Readiness, Decision Gate |
| Continue previous work across sessions or agents | Plan, Runtime Context, Handoff, Observation |
| Establish the runtime capability configuration | Agent Capability, Execution Configuration, Decision Gate |
| Choose between single-agent and multi-agent execution | Plan, Agent Capability, Runtime Context, Agent Collaboration, Decision Gate |
| Prepare a dynamic workflow for execution | Plan, Agent Collaboration, Runtime Context, Handoff, Execution Configuration, Decision Gate |
| Prepare a companion or sub-agent turn | Plan, Agent Capability, Runtime Context, Handoff, Agent Collaboration |
| Evaluate execution plan or result trustworthiness | Plan, Runtime Context, Execution Configuration, Decision Gate, Observation |
| Judge consensus across multiple agent results | Agent Collaboration, Decision Gate, Observation |
| Identify approval, negotiation, or review requirements | Execution Readiness, Execution Configuration, Decision Gate |
| Execute a prepared runtime request | Runtime Execution, Execution Configuration, Observation |
| Record runtime trace and explanation data | Runtime Execution, Observation, Decision Gate, Quality |
| Evaluate runtime engineering quality | Observation, Quality, Decision Gate |
| Propose, apply, and roll back improvements | Quality, Improvement, Agent Capability, Runtime Context, Agent Collaboration |

## Bounded Context Composition Candidates

The twelve reusable collaboration domains above should not automatically become twelve isolated modules.
They should be composed into bounded contexts according to the collaborations that must preserve invariants together.

Each bounded context has one root aggregate that exposes the collaboration interface for that context.
Participating aggregates may be used during collaboration, but they must be referenced through root methods, references, snapshots, domain events, policy results, or domain service results.
The root aggregate must not own another aggregate's internal entities.

### Composition Rules

- A bounded context root exposes the collaboration that external use cases need.
- Participating aggregates keep their own lifecycle and invariants.
- Cross-aggregate collaboration stores references, not mutable foreign entities.
- Policies make judgments and do not mutate aggregate state.
- Domain services coordinate multiple aggregate snapshots and return value objects or create inputs.
- Factories create or rehydrate aggregate roots only.
- Application use cases should call the bounded context root and domain service contracts rather than manipulate internal entities.

### Bounded Context Map

| Bounded context | Root aggregate | Participating aggregates | Primary collaboration |
|---|---|---|---|
| Runtime Preparation | `RuntimePreparation` | `Plan`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Gate`, `Clearance` | Admit work, assemble execution readiness material, and decide whether a runtime package can be prepared. |
| Runtime Material | `ContextPackage` | `ContextPackage`, `HandoffPackage` | Load, reuse, inspect, reload, or request revision for context and continuation material. |
| Runtime Capability | `Configuration` | `CapabilityManifest`, `Configuration` | Establish safe tool, skill, MCP, hook, sandbox, output contract, approval, and provider projection configuration. |
| Runtime Collaboration | `Collaboration` | `Collaboration`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Gate` | Shape single-agent, companion, or multi-agent cooperation with steps, checkpoints, handoff edges, and review points. |
| Runtime Governance | `Gate` | `Gate`, `Clearance`, `Assessment` | Decide proceed, pause, approve, review, revise, negotiate, or block based on decision signals. |
| Runtime Execution | `Run` | `Run`, `Configuration`, `Gate`, `Timeline` | Execute a prepared runtime request, validate the result, represent failure, and drive retry state. |
| Runtime Observation | `Timeline` | `Timeline`, `Run`, `Gate`, `ContextPackage`, `HandoffPackage` | Record normalized runtime events, explanations, evidence trails, and traceable decision history. |
| Runtime Quality | `Assessment` | `Assessment`, `Timeline`, `Gate` | Evaluate runtime engineering quality, regression, harness metrics, heatmap, and actionable findings. |
| Runtime Improvement | `Proposal` | `Proposal`, `Assessment`, `Timeline`, `CapabilityManifest`, `ContextPackage`, `HandoffPackage`, `Configuration`, `Collaboration` | Propose, review, apply, observe, reject, or roll back runtime engineering improvements. |

### 1. Runtime Preparation Context

Root aggregate:

- `RuntimePreparation`

Participating aggregate references:

- `PlanRef`
- `CapabilityManifestRef`
- `ContextPackageRef`
- `HandoffPackageRef`
- `ConfigurationRef`
- `GateRef`
- `ClearanceRef`

Core objects:

| Object | DDD role | Responsibility |
|---|---|---|
| `RuntimePreparation` | Aggregate root | Owns the preparation lifecycle and exposes whether a runtime package may be prepared. |
| `PreparationMaterial` | Entity | Records which participating aggregate references were attached to the preparation. |
| `ReadinessRecord` | Entity | Records the latest clearance and gate evidence applied to preparation. |
| `PreparationState` | Value object | Represents admitted, waiting, ready, interrupted, or blocked state. |
| `PreparationIssue` | Value object | Explains a missing material, incompatible configuration, failed gate, or blocked clearance. |

Primary collaboration messages:

- `preparation.admit(plan)`
- `preparation.attachCapabilityManifest(manifest)`
- `preparation.attachContextPackage(contextPackage)`
- `preparation.attachHandoffPackage(handoffPackage)`
- `preparation.attachConfiguration(configuration)`
- `preparation.applyGate(gate)`
- `preparation.applyClearance(clearance)`
- `preparation.canPrepareRuntimePackage()`

Policies:

- `PreparationMaterialPolicy`
  - Decides which material references are required for the plan's outcome and authority.
- `PreparationCompletenessPolicy`
  - Decides whether all required participating aggregate references are present.
- `PreparationPackagePolicy`
  - Decides whether the preparation state may produce a runtime execution package.

Invariants:

- A preparation cannot be ready before a plan has been admitted.
- A ready preparation must have a configuration reference.
- A ready preparation must have either no gate requirement or a gate that permits progress.
- A blocked clearance prevents runtime package preparation.
- A preparation stores references to participating aggregates, not their internal entities.

### 2. Runtime Material Context

Root aggregate:

- `ContextPackage`

Participating aggregate references:

- `HandoffPackageRef`

Core objects:

| Object | DDD role | Responsibility |
|---|---|---|
| `ContextPackage` | Aggregate root | Owns loaded material, context inspection findings, budget tradeoffs, and reload requests. |
| `Item` | Entity | Represents one context unit selected, reused, rejected, or reloaded for execution. |
| `Finding` | Entity | Represents missing, stale, risky, misplaced, redundant, or unsafe context. |
| `Budget` | Value object | Represents token, priority, and tradeoff limits for context loading. |
| `LoadRequest` | Value object | Represents material that must be loaded or refreshed. |
| `ContinuationLink` | Value object | References a handoff package when previous work or another agent must be continued. |

Primary collaboration messages:

- `contextPackage.include(item)`
- `contextPackage.reject(itemRef, finding)`
- `contextPackage.linkContinuation(handoffPackage)`
- `contextPackage.requestReload(loadRequest)`
- `contextPackage.recordFinding(finding)`
- `contextPackage.support()`

Policies:

- `ContextBudgetPolicy`
- `ContextSufficiencyPolicy`
- `ContextReusePolicy`
- `ContextRiskPolicy`
- `ContextReloadPolicy`

Invariants:

- A context package cannot contain the same item reference twice.
- A reload request must target a missing, stale, or continuation-linked item.
- A continuation link stores a handoff reference, not handoff internals.
- A package that exceeds budget must expose a finding or tradeoff before it can be accepted.

### 3. Runtime Capability Context

Root aggregate:

- `Configuration`

Participating aggregate references:

- `CapabilityManifestRef`

Core objects:

| Object | DDD role | Responsibility |
|---|---|---|
| `Configuration` | Aggregate root | Owns grants, boundaries, output contract, approval needs, and provider-neutral projection constraints. |
| `Grant` | Entity | Represents a tool, skill, MCP, or hook capability allowed for execution. |
| `Approval` | Entity | Represents authority that must be granted before a capability can be used. |
| `Boundary` | Value object | Represents filesystem, workspace, sandbox, and provider limits. |
| `Contract` | Value object | Represents output shape and validation expectations. |
| `Projection` | Value object | Represents SDK or CLI projection data without leaking provider implementation details. |
| `CapabilityLink` | Value object | References the manifest used to justify the configuration. |
| `ToolCapabilityAccess` | Value object | Summarizes selected runtime capabilities, blocked tool capabilities, and approval requirements. |

Primary collaboration messages:

- `configuration.acceptCapabilityManifest(manifest)`
- `configuration.allow(grant)`
- `configuration.requireApproval(approval)`
- `configuration.constrainTo(boundary)`
- `configuration.expect(contract)`
- `configuration.projectFor(surface)`
- `toolCapabilitySet.capabilityAccess()`

Policies:

- `ToolCapabilityPolicy`
- `McpApprovalPolicy`
- `SandboxPolicy`
- `OutputContractPolicy`
- `ExecutionConfigurationCompatibilityPolicy`

Invariants:

- A grant must be compatible with the configured boundary.
- A provider projection cannot widen the configured boundary.
- A capability grant requiring approval cannot be used until an approval is recorded.
- A configuration stores the capability manifest reference and compatibility result, not candidate internals.

### 4. Runtime Collaboration Context

Root aggregate:

- `Collaboration`

Participating aggregate references:

- `CapabilityManifestRef`
- `ContextPackageRef`
- `HandoffPackageRef`
- `GateRef`

Core objects:

| Object | DDD role | Responsibility |
|---|---|---|
| `Collaboration` | Aggregate root | Owns participant roles, steps, links, checkpoints, and collaboration lifecycle. |
| `Participant` | Entity | Represents a registered, dynamic, companion, personal, or team agent in the collaboration. |
| `Step` | Entity | Represents one assigned unit of work. |
| `Checkpoint` | Entity | Represents a validation, consensus, review, or gate point. |
| `Role` | Value object | Represents the responsibility a participant contributes. |
| `Link` | Value object | Represents sequencing, parallelization, handoff, or review dependency. |
| `Need` | Value object | Explains why a collaboration is single-agent, companion, or multi-agent. |
| `WorkflowComposition` | Value object | Represents workflow shape, primary-step presence, preparation blockers, and multi-agent need. |

Primary collaboration messages:

- `collaboration.assignParticipant(role, candidateRef)`
- `collaboration.assignStep(step)`
- `collaboration.linkSteps(link)`
- `collaboration.requireCheckpointGate(checkpointRef, gate)`
- `collaboration.bindContext(stepRef, contextPackage)`
- `collaboration.prepareHandoff(stepRef, handoffPackage)`

Policies:

- `CollaborationNeedPolicy`
- `RegisteredAgentPriorityPolicy`
- `DynamicAgentProposalPolicy`
- `CollaborationTopologyPolicy`
- `CompanionTurnPolicy`

Invariants:

- Every step must have a participant.
- Every handoff link must reference a source step and a target step.
- A checkpoint gate reference cannot be attached to an unknown checkpoint.
- A context package reference can be attached only to a step that needs context.

### 5. Runtime Governance Context

Root aggregate:

- `Gate`

Participating aggregate references:

- `ClearanceRef`
- `AssessmentRef`

Core objects:

| Object | DDD role | Responsibility |
|---|---|---|
| `Gate` | Aggregate root | Owns decision signals, requirements, revisions, and the current decision state. |
| `Requirement` | Entity | Represents approval, review, negotiation, revision, or evidence that must be satisfied. |
| `Revision` | Entity | Represents rework or evidence repair requested by the gate. |
| `Signal` | Value object | Represents risk, verification, context, authority, conflict, or quality evidence. |
| `Decision` | Value object | Represents proceed, approval, review, negotiation, revision, or blocked state. |
| `Score` | Value object | Represents dimensioned confidence or quality score. |

Primary collaboration messages:

- `gate.record(signal)`
- `gate.require(requirement)`
- `gate.requestRevision(revision)`
- `gate.satisfy(requirementRef)`
- `gate.block(decision)`
- `gate.pass(decision)`
- `gate.canProceed()`

Policies:

- `ConfidencePolicy`
- `ConsensusPolicy`
- `ApprovalPolicy`
- `ReviewPolicy`
- `NegotiationPolicy`
- `QualityGatePolicy`

Invariants:

- A gate cannot pass while an unsatisfied blocking requirement exists.
- A revision must point to the missing or conflicting evidence it repairs.
- A blocked decision must include at least one signal or requirement explaining the block.
- A gate can reference clearance or quality assessment, but it does not mutate them.

### 6. Runtime Execution Context

Root aggregate:

- `Run`

Participating aggregate references:

- `ConfigurationRef`
- `GateRef`
- `TimelineRef`

Core objects:

| Object | DDD role | Responsibility |
|---|---|---|
| `Run` | Aggregate root | Owns provider-neutral execution lifecycle state. |
| `Request` | Entity | Represents the prepared runtime request to execute. |
| `RetryPlan` | Entity | Represents whether retry is allowed and what must change. |
| `State` | Value object | Represents prepared, running, completed, failed, cancelled, violated, or retry-required state. |
| `Result` | Value object | Represents text, structured, or workflow output. |
| `Failure` | Value object | Represents failure meaning and recovery possibility. |

Policies:

- `RuntimeExecutionPolicy`
- `OutputValidationPolicy`
- `RuntimeFailurePolicy`
- `RetryPolicy`

Invariants:

- A run cannot start without an allowed configuration reference.
- A run cannot complete while the gate blocks progress.
- A failed run must have a failure meaning.
- A retry plan must describe what changes before a retry is allowed.

### 7. Runtime Observation Context

Root aggregate:

- `Timeline`

Participating aggregate references:

- `RunRef`
- `GateRef`
- `ContextPackageRef`
- `HandoffPackageRef`

Core objects:

| Object | DDD role | Responsibility |
|---|---|---|
| `Timeline` | Aggregate root | Owns normalized runtime events and evidence trails. |
| `Event` | Entity | Represents a normalized occurrence. |
| `EvidenceTrail` | Entity | Groups reusable evidence for gate, quality, and improvement. |
| `Explanation` | Value object | Represents an audience-facing account of runtime behavior. |
| `Redaction` | Value object | Represents sensitive data protection for events and explanations. |

Policies:

- `ObservationProjectionPolicy`
- `TraceRetentionPolicy`
- `SensitiveObservationPolicy`
- `ExplanationPolicy`

Invariants:

- Events are appended in timeline order.
- Sensitive events must be redacted before audience-facing explanation.
- Evidence trails reference aggregate refs, not provider-native payloads.

### 8. Runtime Quality Context

Root aggregate:

- `Assessment`

Participating aggregate references:

- `TimelineRef`
- `GateRef`

Core objects:

| Object | DDD role | Responsibility |
|---|---|---|
| `Assessment` | Aggregate root | Owns quality signals, findings, regressions, metric results, and heatmap. |
| `Finding` | Entity | Represents an actionable quality issue. |
| `Regression` | Entity | Represents a quality decline against prior observation. |
| `Signal` | Value object | Represents context, tool, handoff, workflow, or output quality evidence. |
| `Metric` | Value object | Represents threshold, score, and metric intent. |
| `Heatmap` | Value object | Groups repeated weakness areas. |
| `QualityProfile` | Compatibility aggregate root | Owns the existing persisted `WorkflowQualityProfile` snapshot lifecycle until the target `Assessment` root absorbs this collaboration. |
| `QualityProfileState` | Value object | Describes blocking signal and pending improvement state without exposing reusable profile reads as raw booleans only. |

Policies:

- `QualitySignalPolicy`
- `HarnessMetricPolicy`
- `QualityGatePolicy`
- `RegressionPolicy`
- `QualityHeatmapPolicy`

Invariants:

- A failing assessment must expose at least one finding or regression.
- A regression must compare against a baseline or prior observation.
- Improvement targets must be derived from findings, not raw metric numbers alone.

### 9. Runtime Improvement Context

Root aggregate:

- `Proposal`

Participating aggregate references:

- `AssessmentRef`
- `TimelineRef`
- `CapabilityManifestRef`
- `ContextPackageRef`
- `HandoffPackageRef`
- `ConfigurationRef`
- `CollaborationRef`

Core objects:

| Object | DDD role | Responsibility |
|---|---|---|
| `Proposal` | Aggregate root | Owns improvement review, apply, observe, reject, and rollback lifecycle. |
| `Application` | Entity | Tracks applied, observed, failed, rolled back, or rejected state. |
| `Rollback` | Entity | Represents a reversible action for an applied improvement. |
| `Target` | Value object | Identifies what the improvement affects. |
| `Change` | Value object | Represents one proposed modification. |
| `Effect` | Value object | Represents post-application evidence. |
| `ProposalSettlement` | Value object | Describes whether a proposal can still be settled or can be applied without exposing proposal status as a reusable raw boolean. |

Policies:

- `ImprovementProposalPolicy`
- `AutoApplyPolicy`
- `ImprovementRiskPolicy`
- `RollbackPolicy`
- `ImprovementEffectPolicy`

Invariants:

- A proposal must have at least one target and one change.
- A proposal cannot be applied before review when policy requires review.
- A rollback can be used only after an application exists.
- An observed effect must refer to the applied change it evaluates.

## Responsibilities Excluded From Agent Runtime

`agent-runtime` should not own the following responsibilities:

- classify conversation intent directly
- know chat socket or websocket client details
- publish workspace approval UI messages directly
- own the chat-gateway run registry
- import `conversation` module domain or application internals
- let domain code know concrete OpenAI, Strands, or CLI implementations
- let domain code import framework, SDK, filesystem, environment, or infrastructure implementations

These responsibilities belong elsewhere:

- `conversation` owns conversation intent, route, channel, exchange, coordination, and conversation state.
- `chat-gateway` owns service orchestration across `conversation`, `agent-runtime`, adapters, websocket delivery, approval, and run persistence.
- `agent-runtime/adapters` own concrete SDK, CLI, MCP, filesystem, or provider integrations.
- `agent-runtime/composition` owns runtime implementation selection and dependency wiring.

## Boundary Rule

When new `agent-runtime` behavior is added, it should first be located under one of the nine responsibilities above.

If the behavior cannot be placed there, decide whether it belongs in:

- `conversation`, when it is about conversation meaning, route, channel, or coordination;
- `chat-gateway`, when it is about service orchestration, websocket delivery, approval UI, or cross-feature workflow;
- an adapter, when it is about a concrete provider, SDK, CLI, MCP server, filesystem, or infrastructure concern;
- composition, when it is about selecting or wiring concrete implementations.

This boundary prevents `agent-runtime` from becoming a second conversation router or a second chat service orchestrator.
