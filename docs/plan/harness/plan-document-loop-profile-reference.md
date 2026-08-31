# Plan Document Loop Profile Reference

## Purpose

이 문서는 `resources/plan/` 아래의 계획 문서가 주어졌을 때, 그 문서를 하나의 Loop로 해석하고 문서 내부 Phase를 재사용 가능한 workflow 후보로 분류하는 방법을 정리한다.

이 문서는 현재 chat socket, prompt-run, conversation routing, agent-runtime execution 흐름에 직접 묶인 runtime state 문서가 아니다.
계획 문서 자체를 입력으로 보고, 그 계획 문서 안에 들어 있는 목적, 책임 경계, Phase, 중단 조건, 검증, 거버넌스를 Loop/Phase profile로 해석한다.
단, 계획 문서는 agent 구성을 새로 소유하지 않는다. 루프 내 agent/skill 구성은 `artifacts/agents/`의 canonical agent loop package와 `artifacts/loop-architecture/`의 공통 framework를 먼저 해석한 뒤, 계획 문서가 현재 slice, evidence, gate, handoff로 그 구성을 바인딩한다.

## Source References

- [Loop Plan Generation Skill](../../artifacts/loop-architecture/skill/loop-plan-generation/SKILL.md)
- [Loop Plan Document Template](../../../artifacts/loop-architecture/skill/loop-plan-generation/references/plan-document-template.md)
- [Loop Plan Generation Hooks](../../../artifacts/loop-architecture/skill/loop-plan-generation/references/plan-hooks.md)
- [Loop Architecture](../../artifacts/loop-architecture/README.md)
- [Loop Governance](../../../artifacts/loop-architecture/core/loop-governance.md)
- [Loop Composition Guide](../../../artifacts/loop-architecture/core/loop-composition-guide.md)
- [Loop Execution Guardrails](../../../artifacts/loop-architecture/core/loop-execution-guardrails.md)
- Harness Loop Phase Pattern Selection Report: archived or not present in this workspace.
- [Phase Pattern Selection Vocabulary](../../../artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-pattern-selection-vocabulary.json)
- [Phase Agent Capability Vocabulary](../../../artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-agent-capability-vocabulary.json)
- [Phase Communication Policy Vocabulary](../../../artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-communication-policy-vocabulary.json)
- [Phase A2A Communication Policy Reference](./phase-a2a-communication-policy-reference.md)
- [Loop Registry Binding Reference](./loop-registry-binding-reference.md)
- [Agent Runtime Aggregate Collaboration Refactor Plan](../agent-runtime/agent-runtime-aggregate-collaboration-refactor-plan.md)

## Non-Goals

This reference does not define:

- a fixed list of harness execution phases;
- a canonical phase mapping for every plan document;
- chat-gateway socket behavior;
- conversation route execution;
- agent-runtime driver execution;
- persisted `LoopRun` or `PhaseRun` lifecycle;
- hard gate behavior.

The Phase candidates in pattern selection reports are examples and heuristics.
They should not be treated as the only Phase set.
The Phase titles in one plan should not be reused as universal Phase definitions for other plans.

## Design Position

A plan document generated or updated with `loop-plan-generation` is already shaped like a reusable Loop candidate.

The plan document should be interpreted before any module implementation work.

Plan front matter may point to a Loop registry entry, but it should not contain detailed Phase, Agent, Skill, A2A, or implementation classification.
Use [Loop Registry Binding Reference](./loop-registry-binding-reference.md) for front matter and registry binding rules.

When a plan is used with an agent package such as `artifacts/agents/refactor/`, interpret the plan as the current operation packet for that package. Do not copy the package's fixed skills, guardrails, or agent membership into the plan front matter.

```text
plan document
  -> loop profile
  -> artifact agent package binding
  -> phase profiles
  -> pattern selection
  -> agent workflow binding
  -> report-only evidence
```

The resulting profile is evidence for operating the plan.
It is not runtime execution state.

No Phase mapping is canonical across all plans.
A plan document is classified first, then its own Phase sections are extracted and interpreted from their evidence.

```text
Do:
  plan-specific Phase evidence -> pattern selection -> workflow binding

Do not:
  fixed harness Phase list -> force every plan into that list
```

## Plan As Loop

The whole plan document becomes one Loop profile.

Use these sections to infer the Loop:

| Plan section                               | Loop profile field                       |
| ------------------------------------------ | ---------------------------------------- |
| Title                                      | loop name                                |
| Purpose                                    | loop purpose                             |
| Source documents and skills                | source refs and skill refs               |
| Artifact agent package ref                 | canonical agent/skill composition source |
| Module role                                | owner and external capability            |
| Non-responsibilities                       | forbidden ownership                      |
| Current pressure                           | problem evidence                         |
| Target state                               | desired collaboration                    |
| Capability or collaboration classification | work classification                      |
| Contract placement and ownership           | boundary rules                           |
| Refactor rules                             | behavior-preservation rules              |
| Phase plan                                 | phase candidates                         |
| Stop conditions                            | loop interruption policy                 |
| Validation commands                        | validation refs                          |
| Governance and fitness rules               | governance refs                          |
| Completion criteria                        | loop completion evidence                 |

## Phase Extraction

Each `### Phase N. ...` section becomes a Phase profile candidate.

For plans that do not use the recommended template, infer Phase profiles from sections that contain:

- a distinct capability or collaboration target;
- ordered work;
- risk or stop conditions;
- validation;
- completion evidence.

Do not infer a Phase from:

- a transient status note;
- one file name;
- a single command;
- historical conversation context;
- a task that cannot be repeated.

## Classification Order

Classify a plan in this order.

1. Identify what Loop the plan governs.
2. Resolve the matching canonical agent artifact package under `artifacts/agents/` when the plan names or implies an agent context.
3. Identify optional `.collab.artifact` personal overlay refs without treating them as canonical membership.
4. Identify the owner area and non-responsibilities.
5. Identify public contracts or behavior that must be preserved.
6. Extract Phase candidates from the plan document itself.
7. Classify each Phase by evidence shape, not by title alone.
8. Select primary and nested patterns.
9. Bind agent roles, communication, governance, hooks, skills, and tool grants through the package and module responsibility rules.
10. Record findings as report-only evidence.

This order keeps the framework independent from current harness execution flow.
It also prevents one example plan from becoming the implicit standard for every plan.

## Loop Profile Shape

Recommended report-only shape:

```ts
interface LoopPlanProfile {
  readonly planRef: string;
  readonly loopId: string;
  readonly loopName: string;
  readonly purpose: string;
  readonly ownerArea: string;
  readonly sourceDocumentRefs: readonly string[];
  readonly artifactAgentPackageRefs: readonly string[];
  readonly personalOverlayRefs: readonly string[];
  readonly skillRefs: readonly string[];
  readonly moduleRole?: string;
  readonly nonResponsibilities: readonly string[];
  readonly publicContracts: readonly string[];
  readonly targetState: readonly string[];
  readonly phaseProfiles: readonly LoopPlanPhaseProfile[];
  readonly stopConditions: readonly string[];
  readonly validationRefs: readonly string[];
  readonly governanceRefs: readonly string[];
  readonly source: 'plan_document_profile';
}
```

## Phase Profile Shape

Recommended report-only shape:

```ts
interface LoopPlanPhaseProfile {
  readonly phaseId: string;
  readonly phaseName: string;
  readonly purpose: string;
  readonly workItems: readonly string[];
  readonly outputContractKinds: readonly string[];
  readonly risks: readonly string[];
  readonly stopConditions: readonly string[];
  readonly validationRefs: readonly string[];
  readonly primaryPattern:
    | 'pipeline'
    | 'fan_out_fan_in'
    | 'expert_pool'
    | 'generator_validator'
    | 'supervisor'
    | 'hierarchical_delegation';
  readonly nestedPatterns: readonly string[];
  readonly patternReasons: readonly string[];
  readonly agentRoles: readonly string[];
  readonly communicationMethods: readonly string[];
  readonly communicationMode: 'local_phase_execution' | 'a2a_policy_controlled';
  readonly a2aDecisionReasons: readonly string[];
  readonly a2aRejectedReasons: readonly string[];
  readonly a2aRiskControls: readonly string[];
  readonly governanceRefs: readonly string[];
  readonly hookBindings: readonly string[];
  readonly skillBindings: readonly string[];
  readonly toolGrants: readonly string[];
  readonly interruptionKinds: readonly string[];
  readonly observationKinds: readonly string[];
  readonly findings: readonly string[];
}
```

## Pattern Selection Rules

Pattern selection uses the plan Phase content, not current harness execution flow.

### Pattern Signal Matrix

Use this matrix before selecting a pattern for a plan Phase.

| Phase evidence signal                      | Primary pattern candidate | Nested pattern candidate | Decision question                                                                        |
| ------------------------------------------ | ------------------------- | ------------------------ | ---------------------------------------------------------------------------------------- |
| Ordered evidence handoff                   | `pipeline`                | `generator_validator`    | Does an earlier output become the next input?                                            |
| Independent review across several criteria | `fan_out_fan_in`          | `generator_validator`    | Do distinct reviewers inspect the same evidence and need synthesis?                      |
| Capability-specific branching              | `expert_pool`             | `pipeline`               | Does the Phase select a specialist category by capability, policy, or contract type?     |
| Produce, validate, revise                  | `generator_validator`     | `pipeline`               | Is there a bounded feedback loop between output and validation?                          |
| Dynamic worker assignment                  | `supervisor`              | `fan_out_fan_in`         | Does a coordinator assign bounded work and aggregate worker output?                      |
| Multi-level ownership or area leads        | `hierarchical_delegation` | `supervisor`             | Are intermediate lead roles required to preserve evidence and responsibility boundaries? |

The selected primary pattern should explain the dominant work shape.
Nested patterns should explain secondary mechanics that are explicitly visible in the plan evidence.
Do not add a nested pattern only because it sounds useful.

### Primary Pattern Selection

The primary pattern should be selected from:

- work ordering;
- evidence dependency;
- role separation;
- validation structure;
- collaboration complexity;
- ownership boundary.

If two patterns appear equally plausible, choose the simpler pattern and record the other as a finding or nested candidate only when the plan evidence justifies it.

### Nested Pattern Selection

Nested patterns are allowed when a Phase has a dominant flow and a secondary mechanism.

Examples:

- `pipeline` with `generator_validator` when ordered work ends in focused validation.
- `expert_pool` with `pipeline` when a specialist route is selected and then processed in order.
- `supervisor` with `fan_out_fan_in` when workers inspect shared evidence and the supervisor synthesizes results.

Avoid nested patterns when they blur ownership or inflate agent roles.

### Pipeline

Select when:

- the Phase has ordered work;
- earlier evidence is required before later work;
- validation must happen after a deterministic sequence.

Typical plan clues:

- baseline before refactor;
- classify before move;
- introduce compatibility wrapper before consumer migration;
- validate before completion.

### Fan-Out/Fan-In

Select when:

- the same evidence must be reviewed through multiple criteria;
- several classifications can happen independently;
- synthesis or aggregation is required.

Typical plan clues:

- classify helpers by policy, domain service, projector, adapter;
- review imports from multiple boundary perspectives;
- compare several candidate contracts.

### Expert Pool

Select when:

- the work branches by capability type;
- different specialists own different concerns;
- route/category selection is central.

Typical plan clues:

- capability, material, governance, quality, collaboration responsibilities are separated;
- tool/skill/MCP/hook/sandbox are each distinct capability categories.

### Generator-Validator

Select when:

- a change is produced and then validated;
- a VO, policy, domain service, or aggregate collaboration is introduced and tested;
- revision must be bounded by stop conditions.

Typical plan clues:

- introduce VO then keep compatibility wrapper;
- move judgment then run focused tests;
- produce proposal then observe or rollback.

### Supervisor

Select when:

- work coordination is dynamic;
- a central coordinator chooses worker roles;
- worker outputs must be bounded and synthesized.

Typical plan clues:

- collaboration planning;
- multi-agent workflow;
- participant/checkpoint/handoff-edge design;
- consensus or quorum.

### Hierarchical Delegation

Select when:

- the plan requires multiple lead levels;
- one coordinator cannot manage all subareas;
- area leads own synthesis for bounded domains.

Typical plan clues:

- large cross-module roadmap;
- several bounded contexts with nested ownership;
- staged delegation across teams or area leads.

## Agent Workflow Binding

After a pattern is selected, bind agent workflow evidence to the Phase.

The binding should be generated from the selected plan Phase evidence.
It should not be inherited from a fixed harness execution flow.

### Agent Roles

Use role requirements, not concrete agent implementations.

Common role mapping:

| Plan signal                                    | Role        |
| ---------------------------------------------- | ----------- |
| classification, scope, owner decision          | coordinator |
| code or document transformation                | implementer |
| boundary, architecture, public contract review | reviewer    |
| validation, quality, metrics                   | evaluator   |
| aggregation of multiple findings               | synthesizer |
| bounded technical category                     | specialist  |

### Communication Methods

Use communication policy vocabulary.

Communication methods describe how roles may exchange evidence.
They do not automatically mean A2A must be used.
After selecting communication methods, choose one communication mode:

| Mode                    | Use when                                                                                                       |
| ----------------------- | -------------------------------------------------------------------------------------------------------------- |
| `local_phase_execution` | one execution context can preserve evidence and complete the Phase without independent role-separated messages |
| `a2a_policy_controlled` | distinct agent roles must exchange structured evidence under a Phase communication policy                      |

Prefer `local_phase_execution` unless A2A is justified by Phase evidence.
Use [Phase A2A Communication Policy Reference](./phase-a2a-communication-policy-reference.md) when A2A is considered.

Common mapping:

| Pattern                   | Communication methods                                                       |
| ------------------------- | --------------------------------------------------------------------------- |
| `pipeline`                | `direct_handoff`, `context_request`, `final_synthesis`                      |
| `fan_out_fan_in`          | `parallel_report_aggregation`, `final_synthesis`, `quorum_decision`         |
| `expert_pool`             | `route_mediation`, `direct_handoff`, `context_request`                      |
| `generator_validator`     | `evaluator_feedback`, `direct_handoff`, `final_synthesis`                   |
| `supervisor`              | `orchestrator_delegation`, `parallel_report_aggregation`, `final_synthesis` |
| `hierarchical_delegation` | `orchestrator_delegation`, `quorum_decision`, `final_synthesis`             |

### A2A Use Decision

A2A should be selected only when the Phase needs evidence-preserving communication between distinct agent roles.

Use A2A when:

- independent specialist judgment is required;
- parallel role outputs must be aggregated;
- generator and validator roles must remain separated;
- a supervisor must delegate bounded work to workers;
- disagreement, quorum, or synthesis rules affect the Phase output;
- ownership boundaries require explicit handoff evidence.

Do not use A2A when:

- one role can complete the Phase and preserve evidence;
- the Phase is a small ordered local change;
- role separation only renames one agent's internal reasoning;
- there is no explicit output contract per role;
- there is no budget, worker cap, revision cap, or stop condition;
- the added cost, latency, and consistency risk are not justified by quality gain.

Record the decision in `communicationMode`, `a2aDecisionReasons`, `a2aRejectedReasons`, and `a2aRiskControls`.
If A2A is rejected, keep the selected communication methods as local execution guidance and record the reason.

Trade-off controls:

| Risk                | Required control                                                    |
| ------------------- | ------------------------------------------------------------------- |
| consistency loss    | shared evidence refs, explicit response contracts, final synthesis  |
| cost increase       | budget, worker cap, A2A justification                               |
| complexity increase | simpler local mode unless role separation is materially useful      |
| unbounded loop      | maximum revision count, disagreement policy, or stop condition      |
| evidence loss       | synthesis must preserve accepted, rejected, and unresolved findings |

### Governance

Bind governance from:

- plan stop conditions;
- public contract preservation rules;
- module non-responsibilities;
- validation commands;
- artifact loop guardrails;
- project harness ownership boundaries.

### Consistency Rules

For every Phase profile:

- The selected pattern must be explainable from the Phase's own evidence.
- Agent roles must have distinct responsibilities and output contracts.
- Communication methods must come from the communication policy vocabulary.
- A2A must be justified separately from architecture pattern selection.
- A2A must not be used when local execution preserves evidence with lower cost and complexity.
- A2A must include explicit source role, target role or group, evidence refs, expected response contract, and risk controls.
- Governance refs must point to plan stop conditions, non-responsibilities, validation, or artifact guardrails.
- Hook bindings must represent repeatable checkpoints, not current task status.
- Skill bindings must describe reusable capability material, not tool grants.
- Tool grants must remain policy evidence unless lifecycle hardening accepts enforcement.
- Findings remain report-only.

### Hooks

Use operational hooks as checkpoints.

Recommended mapping:

| Phase concern                          | Hook                   |
| -------------------------------------- | ---------------------- |
| starting from evidence                 | `loop-start`           |
| choosing scope and source evidence     | `context-selection`    |
| validating package or plan shape       | `package-review`       |
| executing a behavior-preserving change | `slice-execution`      |
| checking type/test/fitness evidence    | `validation`           |
| moving from one Phase to another       | `lifecycle-transition` |
| repeated mistakes or reusable behavior | `skill-improvement`    |

### Skills

Bind skills by plan type.

Typical skill refs:

- `loop-plan-generation` for plan generation and update;
- `loop-operation` for continuing or auditing loop work;
- `domain-collaboration-refactor` for aggregate/policy/domain service collaboration;
- `hexagonal-project-structure` for module boundary and public facade consistency.

### Tools

Tool grants should remain policy evidence.

Common tool evidence:

- source search;
- file read;
- focused tests;
- typecheck;
- fitness scripts;
- link checks.

Avoid recording concrete runtime adapter classes or provider-specific drivers in Phase definitions.

## Worked Example: Agent Runtime Aggregate Collaboration Refactor Plan

This example demonstrates how the classification framework can be applied to one plan.
It is not a canonical Phase list.
Other plans should be classified from their own purpose, source evidence, Phase sections, stop conditions, and validation.

The plan:

- [Agent Runtime Aggregate Collaboration Refactor Plan](../agent-runtime/agent-runtime-aggregate-collaboration-refactor-plan.md)

Loop profile:

| Field            | Value                                                                                                                                     |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Loop name        | Agent Runtime Aggregate Collaboration Refactor                                                                                            |
| Owner area       | `agent-runtime`                                                                                                                           |
| Purpose          | Preserve behavior while moving procedural use-case judgment into aggregate roots, entities, value objects, policies, and domain services. |
| Public contracts | inbound ports, read model, composition facade, public API output shapes                                                                   |
| Main guardrail   | Stop before model changes, public contract changes, god aggregate risk, provider detail leakage, or cross-module ownership leakage.       |
| Skill source     | `loop-plan-generation`                                                                                                                    |

Example classification excerpt:

| Plan Phase                                | Evidence signal                                | Primary      | Nested                | Why this is only an example                                                                                   |
| ----------------------------------------- | ---------------------------------------------- | ------------ | --------------------- | ------------------------------------------------------------------------------------------------------------- |
| Phase 0. Baseline 확인                    | ordered evidence collection with validation    | `pipeline`   | `generator_validator` | This plan requires baseline commands and public surface review before refactor work.                          |
| Phase 6. Runtime Collaboration 정리       | dynamic collaboration planning and aggregation | `supervisor` | `fan_out_fan_in`      | This plan explicitly discusses participant, checkpoint, handoff edge, and multi-agent collaboration language. |
| Phase 10. Public facade와 governance 정리 | ordered facade cleanup with boundary review    | `pipeline`   | `fan_out_fan_in`      | This plan requires ordered public facade cleanup and multiple boundary checks.                                |

If another plan uses a `Phase 0` title for a different purpose, it must be classified from that plan's own evidence.
Phase numbers and titles are not pattern selectors by themselves.

Example Phase profile:

```ts
const runtimeCollaborationPhase = {
  phaseId: 'agent-runtime-refactor-phase-6',
  phaseName: 'Runtime Collaboration 정리',
  primaryPattern: 'supervisor',
  nestedPatterns: ['fan_out_fan_in'],
  agentRoles: ['coordinator', 'specialist', 'reviewer', 'synthesizer', 'evaluator'],
  communicationMethods: [
    'orchestrator_delegation',
    'parallel_report_aggregation',
    'quorum_decision',
    'final_synthesis',
  ],
  communicationMode: 'a2a_policy_controlled',
  a2aDecisionReasons: [
    'participant, checkpoint, and handoff-edge responsibilities require distinct review outputs',
    'worker findings must be synthesized without losing unresolved model-change concerns',
  ],
  a2aRejectedReasons: [],
  a2aRiskControls: [
    'worker cap is required before execution',
    'synthesis must preserve lower-level evidence refs',
    'unresolved ownership change becomes proposal evidence',
  ],
  governanceRefs: [
    'single-agent, companion, multi-agent 판단은 하나의 협력 언어로 표현한다',
    'dynamic workflow plan은 provider나 chat-gateway orchestration 세부사항을 알지 않는다',
    'application use-case는 participant 내부 관계를 직접 연결하지 않는다',
  ],
  hookBindings: ['context-selection', 'slice-execution', 'validation', 'lifecycle-transition'],
  skillBindings: ['loop-plan-generation', 'domain-collaboration-refactor'],
  toolGrants: ['source_search:allowed', 'focused_tests:allowed', 'typecheck:allowed'],
  interruptionKinds: ['boundary_uncertain', 'model_change_required', 'validation_failed'],
  observationKinds: [
    'agent_role_fit',
    'communication_quality',
    'validation_outcome',
    'governance_violation',
  ],
};
```

## Operating Procedure For Any Plan

Use this procedure when a plan document is selected.

1. Confirm the plan document path.
2. Read the plan's purpose and source documents.
3. Classify the whole plan as a Loop profile.
4. Extract Phase sections from the plan.
5. For each Phase, capture purpose, work items, stop conditions, validation, and completion evidence.
6. Select primary and nested architecture patterns from Phase evidence.
7. Bind agent roles from the Phase's responsibility shape.
8. Bind communication methods from the selected pattern and plan collaboration needs.
9. Decide whether communication remains local or uses A2A policy control.
10. Record A2A decision reasons, rejected reasons, and risk controls.
11. Bind governance refs from stop conditions, non-responsibilities, and public contract rules.
12. Bind hooks, skills, and tool grants as evidence.
13. Record findings as report-only.
14. Use the resulting profile to guide work, not to override the plan.

## Report-Only Findings

Use pattern selection findings for plan interpretation.

| Finding                        | Meaning For Plan Documents                                                            |
| ------------------------------ | ------------------------------------------------------------------------------------- |
| `agent_inflation`              | Too many agent roles are assigned without distinct output contracts.                  |
| `fake_specialization`          | Specialist roles do not differ by evidence, capability, or validation responsibility. |
| `unbounded_orchestration`      | Supervisor or collaboration Phase has no worker cap, budget, or stop condition.       |
| `pattern_mismatch`             | Selected pattern does not match the Phase's actual work shape.                        |
| `missing_aggregation_policy`   | Independent reviews exist but no synthesis rule exists.                               |
| `missing_interruption_policy`  | The plan does not explain when to stop or how to resume.                              |
| `missing_observation_policy`   | The Phase cannot leave improvement evidence.                                          |
| `boundary_owner_unclear`       | The plan does not say which module owns the meaning.                                  |
| `public_contract_risk`         | The Phase may change public contracts without a model-change path.                    |
| `hard_gate_too_early`          | Report-only checks are treated as blocking implementation.                            |
| `hidden_memory_dependency`     | The Phase relies on prior conversation instead of plan evidence.                      |
| `technology_leak`              | Provider, SDK, socket, filesystem, or adapter details enter domain planning.          |
| `a2a_not_justified`            | A2A was selected without Phase evidence that requires role-separated communication.   |
| `a2a_overuse_risk`             | A2A adds cost or complexity without clear quality gain.                               |
| `a2a_missing_contract`         | Source role, target role, evidence refs, or expected response contract is missing.    |
| `a2a_missing_budget`           | Delegation or revision can repeat without a cap.                                      |
| `a2a_missing_aggregation_rule` | Multiple outputs exist without synthesis or disagreement policy.                      |
| `a2a_consistency_risk`         | Agents may interpret Phase purpose or evidence differently.                           |
| `a2a_boundary_risk`            | Communication may cross module or ownership boundaries without governance refs.       |

## Stop Conditions

Stop plan-profile construction if:

- the plan has no clear purpose;
- the plan cannot be continued without prior conversation memory;
- Phase sections lack stop conditions and validation;
- a Phase requires a public contract change but has no model-change stop condition;
- the plan mixes current status with reusable loop guidance;
- concrete implementation classes are being used as agent workflow definitions;
- A2A is required but source role, target role, evidence refs, expected response contract, or risk controls are missing;
- A2A is being used to bypass unclear ownership, missing validation, or missing stop conditions;
- personal preferences widen project or framework policy.

## First Safe Slice

The first safe slice is documentation and report-only evidence.

Recommended work:

1. Add a plan-profile example JSON under `artifacts/loop-architecture/package/harness-phase-contract/examples`.
2. Add or extend a report-only script that validates plan profile shape.
3. Keep generated findings advisory.
4. Use the profile to guide implementation slices.
5. Do not attach the profile to runtime execution control without lifecycle hardening acceptance.
