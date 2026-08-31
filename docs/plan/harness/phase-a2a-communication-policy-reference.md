# Phase A2A Communication Policy Reference

## Purpose

이 문서는 계획 문서에서 추출한 Phase가 agent architecture pattern을 사용할 때, A2A communication을 사용할지 판단하고 사용할 경우 어떤 계약으로 제한해야 하는지 정리한다.

A2A는 기본값이 아니다.
A2A는 Phase의 일관성, 비용, 복잡도 부담을 감수할 만큼 역할 분리와 증거 보존이 필요한 경우에만 선택한다.

## Source References

- [Plan Document Loop Profile Reference](./plan-document-loop-profile-reference.md)
- [Loop Phase Module Extension Reference](./loop-phase-module-extension-reference.md)
- [Phase Communication Policy Vocabulary](../../../artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-communication-policy-vocabulary.json)
- [Loop Governance](../../../artifacts/loop-architecture/core/loop-governance.md)
- [Loop Execution Guardrails](../../../artifacts/loop-architecture/core/loop-execution-guardrails.md)

## Non-Goals

This reference does not define:

- a runtime message broker;
- socket event names or payload changes;
- provider-specific agent protocol details;
- free-form agent chat;
- persisted `LoopRun` or `PhaseRun` communication history;
- hard gate behavior before lifecycle hardening approval.

## Design Position

Phase communication has two modes.

| Mode                    | Meaning                                                                               | Default |
| ----------------------- | ------------------------------------------------------------------------------------- | ------- |
| `local_phase_execution` | One agent or one local execution context performs the Phase and records evidence.     | Yes     |
| `a2a_policy_controlled` | Multiple agent roles exchange structured messages under a Phase communication policy. | No      |

Use `local_phase_execution` unless the Phase evidence proves A2A is necessary.

```text
Phase evidence
  -> pattern selection
  -> role separation check
  -> A2A need decision
  -> communication contract
  -> governance and observation
```

The A2A decision is part of the Phase profile.
It should be report-only until the runtime lifecycle and policy enforcement model are accepted.

## A2A Decision Rule

Choose A2A only when at least one required signal and all safety conditions are present.

Required signals:

- the Phase requires independent specialist judgment that should not be collapsed into one role;
- the Phase has parallel review or worker delegation that produces separate evidence;
- the Phase requires generator and validator separation for bounded revision;
- the Phase has disagreement, quorum, or synthesis rules;
- the Phase has ownership boundaries that require evidence-preserving handoff.

Safety conditions:

- each agent role has a distinct output contract;
- source and target roles are named by role, not concrete implementation;
- evidence refs are explicit;
- aggregation, disagreement, or validation rules are explicit when more than one response can exist;
- budget, worker cap, or maximum revision count exists when the pattern can repeat;
- stop conditions are known before execution starts;
- observation can record communication quality and synthesis loss.

If the Phase lacks these conditions, keep the Phase local and record an advisory finding instead of adding A2A.

## Do Not Use A2A When

Do not select A2A when:

- one role can complete the work while preserving evidence;
- the Phase only needs ordered local work;
- the work is a small documentation update;
- the plan has no independent output contracts per role;
- role separation would only rename one agent's internal reasoning;
- the Phase has no aggregation or validation rule;
- latency or cost is more important than independent review;
- the Phase depends on hidden conversation memory;
- the Phase is already uncertain enough to require a model-change proposal.

In these cases, prefer:

- `local_phase_execution`;
- `direct_handoff` within the same execution context;
- a checklist or hook checkpoint;
- a report-only finding for future A2A consideration.

## Trade-Offs

| Trade-off        | Risk                                                            | Control                                                                                           |
| ---------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Consistency      | Agents may interpret the same Phase differently.                | Require shared evidence refs, explicit output contracts, and final synthesis.                     |
| Cost             | Multiple agents increase model, tool, and review cost.          | Require budget, worker cap, and A2A justification before delegation.                              |
| Latency          | Parallel or delegated work may still need synthesis and review. | Use A2A only when parallel evidence reduces risk more than it adds delay.                         |
| Complexity       | Communication policy can become harder than the Phase itself.   | Keep the simpler local mode unless role separation is materially useful.                          |
| Ownership drift  | Agents may cross module or policy boundaries.                   | Bind governance refs and non-responsibilities to every communication contract.                    |
| Evidence loss    | Synthesis can hide lower-level findings.                        | Preserve evidence refs and require synthesis to list accepted, rejected, and unresolved findings. |
| Loop instability | Unbounded feedback can continue indefinitely.                   | Require maximum revision count, disagreement policy, or stop condition.                           |

## Pattern Decision Matrix

| Pattern                   | A2A default | Use A2A when                                                                      | Avoid A2A when                                           | Required controls                                                       |
| ------------------------- | ----------- | --------------------------------------------------------------------------------- | -------------------------------------------------------- | ----------------------------------------------------------------------- |
| `pipeline`                | No          | handoff crosses ownership boundary or each stage has a different accountable role | ordered work can be done in one context                  | `direct_handoff`, gate condition, evidence refs                         |
| `fan_out_fan_in`          | Conditional | independent reviewers inspect the same evidence and synthesis changes confidence  | criteria can be checked by one reviewer or script        | `parallel_report_aggregation`, aggregation rule, final synthesis        |
| `expert_pool`             | Conditional | specialist selection materially changes output contract or validation path        | categories are labels without different responsibilities | `route_mediation`, specialist contract, fallback route                  |
| `generator_validator`     | Conditional | validation must be independent and revision must be bounded                       | generator can self-check with deterministic tests        | `evaluator_feedback`, rubric, maximum revision count                    |
| `supervisor`              | Often       | coordinator must delegate bounded work to distinct workers                        | coordinator would simply restate one agent's work        | `orchestrator_delegation`, worker cap, budget, synthesis rule           |
| `hierarchical_delegation` | Rare        | area leads are needed to preserve multiple ownership boundaries                   | one coordinator can manage all evidence safely           | lead boundary, quorum or escalation rule, evidence-preserving summaries |

## Communication Contract Shape

Recommended report-only shape:

```ts
interface PhaseA2ACommunicationPolicy {
  readonly mode: 'local_phase_execution' | 'a2a_policy_controlled';
  readonly phaseRef: string;
  readonly patternRef: string;
  readonly decisionReasons: readonly string[];
  readonly rejectedReasons: readonly string[];
  readonly contracts: readonly PhaseA2AContract[];
  readonly riskControls: readonly string[];
  readonly observationKinds: readonly string[];
  readonly findings: readonly string[];
}

interface PhaseA2AContract {
  readonly method:
    | 'direct_handoff'
    | 'orchestrator_delegation'
    | 'parallel_report_aggregation'
    | 'evaluator_feedback'
    | 'quorum_decision'
    | 'route_mediation'
    | 'context_request'
    | 'approval_request'
    | 'coordination_negotiation'
    | 'final_synthesis';
  readonly sourceRole: string;
  readonly targetRoleOrGroup: string;
  readonly purpose: string;
  readonly evidenceRefs: readonly string[];
  readonly expectedResponseContract: string;
  readonly aggregationRule?: string;
  readonly disagreementPolicy?: string;
  readonly budget?: string;
  readonly workerCap?: number;
  readonly maximumRevisionCount?: number;
  readonly interruptionKind?: string;
}
```

## Governance Rules

Every A2A communication policy must satisfy these rules:

- A2A must be selected from Phase evidence, not from a preference for multi-agent work.
- A2A must not bypass plan stop conditions.
- A2A must not widen tool grants.
- A2A must not allow arbitrary agent messages outside the Phase policy.
- A2A must not use concrete provider, socket, or adapter details in plan profiles.
- A2A must preserve framework > project > personal priority.
- A2A must keep findings report-only until lifecycle hardening accepts enforcement.

## Owner Boundary

| Concern                                   | Owner                                                                    | Boundary                                                                   |
| ----------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| Route or coordination meaning             | `conversation`                                                           | May expose route evidence and user decision settlement.                    |
| Client-visible waiting or publication     | `chat-gateway`                                                           | May project status but must not interpret runtime collaboration semantics. |
| Agent role binding and A2A runtime policy | `agent-runtime`                                                          | Owns runtime collaboration policy and interruption cause.                  |
| Loop artifact vocabulary                  | `resources/artifacts` and `harness-phase-contract / harness-engineering` | Provides reusable vocabulary and report-only checks.                       |

## Observation

When A2A is selected, record observations for:

- communication quality;
- role fit;
- aggregation quality;
- disagreement frequency;
- synthesis loss;
- budget pressure;
- validation outcome;
- governance violation.

Observation should answer whether A2A actually improved the Phase.
If repeated evidence shows A2A did not improve quality, prefer local execution in later profiles.

## Findings

Use these findings when A2A is considered.

| Finding                        | Meaning                                                                             |
| ------------------------------ | ----------------------------------------------------------------------------------- |
| `a2a_not_justified`            | A2A was requested but Phase evidence does not require role-separated communication. |
| `a2a_overuse_risk`             | A2A adds cost or complexity without clear quality gain.                             |
| `a2a_missing_contract`         | Source role, target role, evidence refs, or expected response contract is missing.  |
| `a2a_missing_budget`           | Delegation or revision can repeat without a cap.                                    |
| `a2a_missing_aggregation_rule` | Multiple outputs exist without synthesis or disagreement policy.                    |
| `a2a_consistency_risk`         | Agents may interpret Phase purpose or evidence differently.                         |
| `a2a_boundary_risk`            | Communication may cross module or ownership boundaries without governance refs.     |

## Example

For a `supervisor` Phase with `fan_out_fan_in` nested behavior:

```ts
const policy = {
  mode: 'a2a_policy_controlled',
  phaseRef: 'agent-runtime-refactor-phase-6',
  patternRef: 'supervisor/fan_out_fan_in',
  decisionReasons: [
    'collaboration roles have distinct output contracts',
    'participant, checkpoint, and handoff-edge findings must be reviewed independently',
    'synthesis must preserve unresolved model-change concerns',
  ],
  rejectedReasons: [],
  contracts: [
    {
      method: 'orchestrator_delegation',
      sourceRole: 'coordinator',
      targetRoleOrGroup: 'collaboration-specialists',
      purpose: 'Inspect collaboration responsibilities from bounded perspectives.',
      evidenceRefs: ['plan phase section', 'current collaboration model', 'public contract refs'],
      expectedResponseContract: 'finding report with recommendation and stop condition',
      budget: 'bounded to Phase evidence',
      workerCap: 3,
    },
    {
      method: 'final_synthesis',
      sourceRole: 'synthesizer',
      targetRoleOrGroup: 'phase-output',
      purpose: 'Combine accepted findings without losing lower-level evidence.',
      evidenceRefs: ['specialist reports', 'validation refs'],
      expectedResponseContract: 'accepted, rejected, and unresolved findings summary',
      disagreementPolicy: 'unresolved model-change concern becomes proposal evidence',
    },
  ],
  riskControls: [
    'worker cap is fixed',
    'hidden memory is forbidden',
    'unresolved ownership change stops implementation',
  ],
  observationKinds: [
    'communication_quality',
    'agent_role_fit',
    'synthesis_loss',
    'budget_pressure',
  ],
  findings: [],
};
```

For a simple `pipeline` Phase that only needs ordered local edits:

```ts
const policy = {
  mode: 'local_phase_execution',
  phaseRef: 'baseline-check-phase',
  patternRef: 'pipeline/generator_validator',
  decisionReasons: [
    'ordered evidence can be collected in one execution context',
    'validation is deterministic',
  ],
  rejectedReasons: [
    'independent agent judgment is not required',
    'A2A would increase cost without improving confidence',
  ],
  contracts: [],
  riskControls: ['record command evidence', 'stop on validation failure'],
  observationKinds: ['validation_outcome'],
  findings: [],
};
```
