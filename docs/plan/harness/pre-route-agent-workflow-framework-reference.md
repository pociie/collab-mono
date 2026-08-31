# Pre Route Agent Workflow Framework Reference

## Purpose

이 문서는 `conversation`이 `AgentWorkflowRouteContract`를 생성하기 전에 Loop/Phase 기반 agent workflow 후보를 어떻게 구성할 수 있는지 정리한다.

목표는 다음과 같다.

- `resources/artifacts`의 loop architecture를 framework-level 기준으로 사용한다.
- `harness-phase-contract / harness-engineering`의 vocabulary, example, report script를 project-level evidence로 사용한다.
- personal harness settings는 허용된 범위 안에서 기본값이나 선호만 제공한다.
- 각 Phase가 agent architecture pattern, role, communication policy, governance, hook, skill, tool binding을 가진 재사용 가능한 workflow 후보가 되도록 한다.
- 첫 구현은 route contract나 runtime behavior를 바꾸지 않는 read-only/report-only evidence로 시작한다.

## Source References

- [Loop Architecture](../../artifacts/loop-architecture/README.md)
- [Loop Governance](../../../artifacts/loop-architecture/core/loop-governance.md)
- [Loop Composition Guide](../../../artifacts/loop-architecture/core/loop-composition-guide.md)
- [Loop Execution Guardrails](../../../artifacts/loop-architecture/core/loop-execution-guardrails.md)
- [Loop Package Standard](../../artifacts/loop-architecture/package/loop-package-standard.md)
- [Loop Context Contract](../../../artifacts/agent-loop/spec/loop-context-contract.md)
- [Loop Hooks](../../artifacts/loop-architecture/hooks/README.md)
- Harness Loop Phase Pattern Selection Report: archived or not present in this workspace.
- [Harness Loop Phase Module Feature Addition Plan](./harness-loop-phase-module-feature-addition-plan.md)
- [Phase Pattern Selection Vocabulary](../../../artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-pattern-selection-vocabulary.json)
- [Phase Agent Capability Vocabulary](../../../artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-agent-capability-vocabulary.json)
- [Phase Communication Policy Vocabulary](../../../artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-communication-policy-vocabulary.json)
- [Phase Configuration Resolution Vocabulary](../../../artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-configuration-resolution-vocabulary.json)
- [Conversation Route Contract Evidence Example](../../../apps/components/core-domain/conversation/test/fixtures/harness/conversation-route-contract-phase-candidate.json)
- [Runtime Preparation Evidence Example](../../../apps/components/core-domain/agent-runtime/test/fixtures/harness/runtime-preparation-phase-candidate.json)
- [Chat Gateway Prompt Run Projection Example](../../../apps/components/generic-sub-domain/chat-gateway/test/fixtures/harness/chat-gateway-prompt-run-phase-projection-candidate.json)

## Design Position

`AgentWorkflowRouteContract` remains the conversation-owned route contract.

The new pre-route workflow framework should produce evidence before the contract is compiled, not replace the contract.

```text
content
  -> signal profile
  -> intent
  -> request ref
  -> workflow routing request
  -> loop/phase workflow candidate resolution
  -> route decision
  -> AgentWorkflowRouteContract
```

The first implementation slice should keep the new workflow candidate as one of:

- report-only resource evidence;
- read-only projection;
- diagnostic prompt-run projection;
- route expectation evidence;
- runtime capability evidence.

It should not become:

- persisted loop lifecycle;
- hard gate;
- socket payload change;
- runtime driver selection override;
- concrete agent implementation binding.

## Priority Model

Configuration and workflow candidate selection must resolve in this order.

```text
Framework harness
  > Project harness
  > Personal harness settings
```

### Framework Harness

Framework harness owns common mechanics:

- architecture pattern vocabulary;
- loop package standard;
- common hook protocol;
- hard guardrails;
- lifecycle hardening rule;
- report-only fitness promotion rule.

Framework harness should not contain current repository module-specific runtime rules.

### Project Harness

Project harness owns repository-specific mapping:

- `conversation`, `chat-gateway`, `agent-runtime` ownership boundaries;
- allowed profile evidence refs and vocabulary refs;
- route-to-workflow-evidence projection rules;
- public facade rules;
- validation command references;
- artifact refs;
- project-level governance.

Project harness may specialize common loop architecture for this repository.

### Personal Harness Settings

Personal harness settings may choose:

- preferred agent profile;
- preferred skill set;
- validation intensity;
- report format;
- model tier preference within project policy.

Personal harness settings may not:

- weaken framework hard guardrails;
- bypass project ownership;
- widen approval policy;
- widen sandbox policy;
- widen tool grant;
- promote report-only checks to hard gates.

## Workflow Candidate Shape

The pre-route workflow candidate is a planning and evidence object.
It is not a committed domain entity yet.

Recommended shape:

```ts
interface LoopPhaseWorkflowCandidate {
  readonly loopRef: string;
  readonly phaseRef: string;
  readonly owner:
    | 'framework_harness'
    | 'project_harness'
    | 'conversation'
    | 'chat_gateway'
    | 'agent_runtime';
  readonly purpose: string;
  readonly primaryPattern:
    | 'pipeline'
    | 'fan_out_fan_in'
    | 'expert_pool'
    | 'generator_validator'
    | 'supervisor'
    | 'hierarchical_delegation';
  readonly nestedPatterns: readonly string[];
  readonly inputEvidenceKinds: readonly string[];
  readonly outputContractKinds: readonly string[];
  readonly agentRoleRequirements: readonly PhaseAgentRoleRequirement[];
  readonly communicationPolicyRefs: readonly string[];
  readonly governanceRefs: readonly string[];
  readonly hookBindings: readonly PhaseHookBinding[];
  readonly skillBindings: readonly PhaseSkillBinding[];
  readonly toolGrants: readonly PhaseToolGrant[];
  readonly validationRefs: readonly string[];
  readonly interruptionKinds: readonly string[];
  readonly observationKinds: readonly string[];
  readonly configurationResolutionRefs: readonly string[];
}
```

The shape is intentionally evidence-oriented.
It should carry refs and requirements, not concrete implementation objects.

## Agent Role Requirement

Agent role requirement should follow the phase capability vocabulary.

Allowed:

- role;
- responsibility;
- required capabilities;
- optional capabilities;
- forbidden capabilities;
- skill binding refs;
- tool grant refs;
- hook binding refs;
- output contract.

Disallowed:

- concrete agent profile;
- implementation path;
- adapter path;
- provider class;
- runtime driver class.

This keeps Phase reusable across execution surfaces.

## Communication Policy

A Phase workflow candidate must use allowed phase communication methods.

Allowed communication methods include:

- `direct_handoff`;
- `orchestrator_delegation`;
- `parallel_report_aggregation`;
- `evaluator_feedback`;
- `quorum_decision`;
- `route_mediation`;
- `context_request`;
- `approval_request`;
- `coordination_negotiation`;
- `final_synthesis`.

Every communication policy should include:

- source role;
- target role or group;
- phase ref;
- purpose;
- evidence refs;
- expected response contract.

Conditional fields:

- budget;
- deadline;
- aggregation rule;
- quorum rule;
- disagreement policy;
- interruption kind;
- resume material.

## Hook, Skill, Tool Binding

### Hook Binding

Hook binding identifies when the Phase should run a checkpoint.

Allowed timings:

- `before_phase`;
- `before_validation`;
- `after_validation`;
- `on_interruption`;
- `on_resume`.

Hook binding is not a runtime plugin command.
It is operational evidence until lifecycle hardening accepts behavior changes.

### Skill Binding

Skill binding identifies reusable capability material.

Allowed sources:

- framework harness;
- project harness;
- `resources/artifacts`;
- personal harness settings.

Skill binding does not grant tools and does not override project policy.

### Tool Grant

Tool grant values:

- `allowed`;
- `requires_approval`;
- `forbidden`.

Personal settings may narrow tool use.
They may not widen project or framework policy.

## Pattern Selection To Workflow Construction

Pattern selection does not start from a fixed Phase candidate list.

A plan document or pre-route work request is classified first.
Its own Phase candidates are extracted from the source evidence.
Then each Phase selects a primary pattern, optional nested patterns, and workflow binding from that evidence.

No Phase candidate name is canonical across all plans or prompt requests.
Names found in pattern selection reports are report-only examples or hints, not framework phases.

```text
source evidence
  -> Loop/Profile evidence
  -> Phase candidate extraction
  -> evidence signal detection
  -> primary and nested pattern selection
  -> agent workflow binding
  -> report-only workflow candidate
```

### Classification Order

Use this order before constructing a pre-route workflow candidate.

1. Read the plan document, prompt request, route evidence, or registry binding evidence.
2. Identify the Loop or workflow boundary governed by the source.
3. Extract Phase candidates from the source itself.
4. Detect evidence signals for each Phase.
5. Select primary and nested patterns from the signal matrix.
6. Bind agent roles, communication methods, hooks, skills, tools, validation, interruption, and observation refs.
7. Keep the result report-only until lifecycle hardening accepts enforcement.

### Pattern Signal Matrix

Use evidence signals instead of fixed Phase names.

| Phase evidence signal              | Primary pattern candidate | Nested pattern candidate | Workflow construction rule                                                                                                            |
| ---------------------------------- | ------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| Ordered evidence handoff           | `pipeline`                | `generator_validator`    | Build an ordered workflow where each output becomes the next input, then validate completion evidence.                                |
| Independent review across criteria | `fan_out_fan_in`          | `expert_pool`            | Fan out the same evidence to bounded reviewers or capability categories, then synthesize accepted, rejected, and unresolved findings. |
| Capability-specific branching      | `expert_pool`             | `pipeline`               | Select the specialist capability, policy, or route first, then execute the selected path in order.                                    |
| Produce, validate, revise          | `generator_validator`     | `pipeline`               | Produce a bounded output, validate it against explicit criteria, then revise or stop.                                                 |
| Dynamic worker assignment          | `supervisor`              | `fan_out_fan_in`         | Let a coordinator assign bounded work, collect worker evidence, then synthesize the result.                                           |
| Multi-level ownership              | `hierarchical_delegation` | `supervisor`             | Delegate to area leads when one coordinator cannot preserve ownership and evidence boundaries alone.                                  |

### Workflow Binding Rules

After pattern selection, construct the workflow candidate from roles and evidence contracts.

| Selected pattern          | Agent workflow tendency                      | Required binding evidence                                                    |
| ------------------------- | -------------------------------------------- | ---------------------------------------------------------------------------- |
| `pipeline`                | ordered handoff between roles or checkpoints | input evidence, output contract, validation ref, stop condition              |
| `fan_out_fan_in`          | independent review and synthesis             | reviewer roles, shared evidence refs, aggregation rule, synthesis contract   |
| `expert_pool`             | capability or policy route selection         | capability refs, specialist role requirements, selected route reason         |
| `generator_validator`     | bounded output and validation cycle          | generator role, validator role, validation criteria, revision or stop policy |
| `supervisor`              | coordinator delegates bounded worker tasks   | worker cap, task contracts, aggregation rule, interruption policy            |
| `hierarchical_delegation` | area leads own nested synthesis              | lead roles, subarea boundaries, escalation rule, final synthesis contract    |

### Module Projection Rules

The same extracted Phase can be projected differently by each module.

| Module                                         | May project                                                                                                                | Must not do                                                                                 |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `conversation`                                 | route-level workflow expectation, coordination requirement, route evidence refs                                            | construct runtime packages or choose concrete runtime agents                                |
| `chat-gateway`                                 | pre-route workflow resolution evidence, prompt-run diagnostic projection, waiting/resume projection                        | recalculate route meaning, own runtime readiness, change socket payloads in the first slice |
| `agent-runtime`                                | runtime workflow requirement, capability and policy interpretation, A2A eligibility, interruption and observation evidence | classify conversation intent or publish websocket payloads                                  |
| `harness-phase-contract / harness-engineering` | vocabulary, examples, report scripts, report-only findings                                                                 | own module runtime behavior                                                                 |

### Report-Only Example Notes

Existing examples such as conversation route contract, runtime preparation, and chat gateway prompt-run projection can still be useful.
Use them as evidence samples only.

Do not force future plans or prompt requests into these example names.
Do not copy an example pattern as a default.
Re-run classification from the current source evidence every time.

## Pre-Route Resolution Flow

The pre-route workflow framework can be inserted as an application-level collaborator.

```text
PromptRunOpeningReadiness.prepare
  -> workspaceRootResolver.resolve
  -> LoopPhaseWorkflowResolver.resolve
       - load framework vocabulary refs
       - load project evidence refs
       - apply personal narrowing/defaults
       - produce workflow candidate evidence
  -> routeInstructionRequest.conduct
  -> RoutedPromptRequest.from
```

The resolver result should be attached as evidence, not as execution control.

Recommended first output:

```ts
interface PreRouteLoopPhaseWorkflowResolution {
  readonly requestRefId: string;
  readonly selectedCandidates: readonly LoopPhaseWorkflowCandidate[];
  readonly configurationResolutionRefs: readonly string[];
  readonly patternSelectionRefs: readonly string[];
  readonly findings: readonly string[];
  readonly source: 'report_only';
}
```

## Module Addition Strategy

### 1. Resource Evidence

Add or maintain examples under `artifacts/loop-architecture/package/harness-phase-contract/examples`.

Recommended next example:

- `prompt-run-pre-route-loop-phase-workflow-resolution-example.json`

It should reference:

- conversation route contract evidence example;
- chat gateway prompt-run projection example;
- runtime preparation evidence example;
- configuration resolution evidence;
- communication policy evidence;
- artifact integration evidence.

### 2. Chat Gateway Application Port

Add a gateway application collaborator only after resource evidence is stable.

Candidate port:

```ts
interface ResolveLoopPhaseWorkflow {
  resolve(input: {
    readonly content: string;
    readonly workspacePath?: string;
    readonly contextRefKinds?: readonly string[];
    readonly requestRefId: string;
  }): PreRouteLoopPhaseWorkflowResolution;
}
```

The port should live at an application boundary.
It should not become a prompt-run domain root in the first slice.

### 3. Conversation Read Model

Add a conversation-owned projection, not a route contract mutation.

Candidate projection:

```ts
interface ConversationLoopPhaseWorkflowExpectation {
  readonly requestRefId: string;
  readonly routeKind: string;
  readonly candidatePhaseRefs: readonly string[];
  readonly routeLevelAgentRoles: readonly string[];
  readonly requiredEvidenceKinds: readonly string[];
  readonly outputContractKinds: readonly string[];
  readonly coordinationRequired: boolean;
  readonly source: 'conversation_read_model';
}
```

The projection may be derived from:

- `AgentWorkflowRouteContract`;
- route execution expectation;
- pre-route workflow resolution evidence refs.

### 4. Agent Runtime Read Model

Keep runtime-owned interpretation in `agent-runtime`.

Candidate projection:

```ts
interface AgentRuntimePhaseWorkflowRequirementSnapshot {
  readonly phaseId: string;
  readonly primaryPattern: string;
  readonly roleRequirements: readonly unknown[];
  readonly skillBindingCount: number;
  readonly toolGrantCount: number;
  readonly hookBindingCount: number;
  readonly communicationPolicyCount: number;
  readonly source: 'report_only';
}
```

This can later compose existing runtime read-model projections:

- phase pattern hint;
- phase capability binding;
- artifact integration;
- configuration resolution;
- interruption;
- observation.

### 5. Chat Gateway Projection

Project the selected pre-route workflow evidence into prompt-run diagnostics.

Candidate projection:

```ts
interface PromptRunPreRouteWorkflowProjection {
  readonly runId: string;
  readonly requestRefId: string;
  readonly selectedPhaseRefs: readonly string[];
  readonly primaryPatterns: readonly string[];
  readonly status: 'observed' | 'findings_present' | 'model_change_required';
  readonly findingCount: number;
}
```

Do not publish this in socket payloads until public contract change is accepted.

## Operating Workflow

When operating a Loop/Phase workflow for an incoming prompt:

1. Identify framework vocabulary refs.
2. Identify project evidence refs.
3. Resolve personal settings as default or narrowing only.
4. Extract candidate phases from route intent, plan profile refs, and request evidence.
5. Apply pattern signal matrix heuristics.
6. Check anti-pattern findings.
7. Produce workflow candidate evidence.
8. Compile conversation route contract.
9. Prepare runtime material.
10. Project prompt-run diagnostics.
11. Record observation and improvement route.

## Anti-Pattern Responses

| Finding                       | Response                                                                                 |
| ----------------------------- | ---------------------------------------------------------------------------------------- |
| `agent_inflation`             | Merge roles or require distinct output contracts before adding agents.                   |
| `fake_specialization`         | Define capability boundaries or remove specialist role.                                  |
| `unbounded_orchestration`     | Add budget, worker cap, maximum revision count, or interruption policy.                  |
| `pattern_mismatch`            | Change primary pattern or split the extracted Phase.                                     |
| `missing_aggregation_policy`  | Add synthesis, quorum, voting, or veto rule.                                             |
| `missing_interruption_policy` | Add structured interruption and resume material.                                         |
| `missing_observation_policy`  | Add observation category or keep Phase non-reusable.                                     |
| `boundary_owner_unclear`      | Write owner/non-owner note before implementation.                                        |
| `public_contract_risk`        | Stop and write model-change proposal.                                                    |
| `hard_gate_too_early`         | Keep report-only until lifecycle hardening.                                              |
| `hidden_memory_dependency`    | Add evidence refs or resume material.                                                    |
| `technology_leak`             | Move SDK, socket, storage, filesystem detail to adapter/composition or use snapshot/ref. |

## Stop Conditions

Stop before implementation if the design requires:

- changing `AgentWorkflowRouteContract` shape before read-model compatibility is proven;
- adding persisted `LoopRun` or `PhaseRun`;
- changing socket event names or payloads;
- making report-only findings block execution;
- allowing personal settings to widen policy;
- putting runtime package construction in `conversation`;
- putting route meaning in `chat-gateway`;
- putting websocket publication in `agent-runtime`;
- binding concrete agent implementation into Phase definition.

## First Safe Slice

The first safe slice is documentation and resource-backed evidence.

Recommended work:

1. Add pre-route workflow resolution example under `artifacts/loop-architecture/package/harness-phase-contract/examples`.
2. Add report script or extend an existing script only as report-only.
3. Add conversation read-model projection after the example shape stabilizes.
4. Add chat-gateway diagnostic projection after read-model boundary is clear.
5. Add agent-runtime requirement snapshot after runtime-owned capability fields are stable.

The first safe slice should not alter runtime behavior.
