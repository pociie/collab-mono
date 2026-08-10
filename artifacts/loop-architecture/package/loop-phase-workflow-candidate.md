# Loop Phase Workflow Candidate

## Purpose

A loop phase workflow candidate is a reusable evidence object that describes how
one extracted phase should be operated before it becomes a concrete execution
route.

It lets plan documents and loop packages name the architecture pattern, roles,
communication policy, hooks, skills, tool grants, validation, and improvement
expectations for a phase without binding a concrete agent implementation.

## Candidate Shape

Recommended TypeScript-style shape:

```ts
interface LoopPhaseWorkflowCandidate {
  readonly contractVersion: 'loop-phase-workflow-candidate/v2';
  readonly loopRef: string;
  readonly phaseRef: string;
  readonly owner: string;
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
  readonly requiredArtifactRefs: readonly string[];
  readonly completionEvidenceRefs: readonly string[];
  readonly executionSurfaces: readonly PhaseExecutionSurface[];
  readonly dispatchPlan?: PhaseDispatchPlan;
  readonly provenanceRequirements: readonly PhaseProvenanceRequirement[];
  readonly contextCapsuleRefs: readonly string[];
  readonly contextCapsuleRequirements: readonly PhaseContextCapsuleRequirement[];
  readonly executionBudget?: PhaseExecutionBudget;
  readonly modelCostPolicy?: PhaseModelCostPolicy;
  readonly validationStrategy?: PhaseValidationStrategy;
  readonly toolReadinessRefs: readonly string[];
  readonly evidenceLedgerRef?: string;
  readonly workSessionBinding?: PhaseWorkSessionBinding;
  readonly deliveryArchitecture?: PhaseDeliveryArchitecture;
  readonly fanInGate?: PhaseFanInGate;
  readonly agentRoleRequirements: readonly PhaseAgentRoleRequirement[];
  readonly communicationPolicyRefs: readonly string[];
  readonly communicationPolicies: readonly PhaseCommunicationPolicy[];
  readonly handoffPolicies: readonly PhaseHandoffPolicy[];
  readonly checkpointPolicy: PhaseCheckpointPolicy;
  readonly governanceRefs: readonly string[];
  readonly hookBindings: readonly PhaseHookBinding[];
  readonly skillBindings: readonly PhaseSkillBinding[];
  readonly toolGrants: readonly PhaseToolGrant[];
  readonly validationRefs: readonly string[];
  readonly interruptionKinds: readonly string[];
  readonly observationKinds: readonly string[];
  readonly configurationResolutionRefs: readonly string[];
  readonly improvementMetrics: readonly PhaseImprovementMetric[];
  readonly reportOnly: boolean;
}
```

This shape is evidence-oriented. It should carry refs and requirements, not
provider classes, runtime drivers, adapter paths, or persisted execution state.

## Required Fields

| Field                        | Requirement                                                                                                                                            |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `contractVersion`            | Selects the structured context, communication, handoff, checkpoint, and provenance contract.                                                           |
| `loopRef`                    | Identifies the loop, plan, package, or prompt evidence boundary.                                                                                       |
| `phaseRef`                   | Identifies the extracted phase inside that boundary.                                                                                                   |
| `owner`                      | Names the boundary owner responsible for synthesis or output contract.                                                                                 |
| `purpose`                    | States what problem the phase resolves.                                                                                                                |
| `primaryPattern`             | Selects the dominant architecture pattern.                                                                                                             |
| `nestedPatterns`             | Names supporting patterns used inside the phase.                                                                                                       |
| `inputEvidenceKinds`         | Lists evidence the phase requires.                                                                                                                     |
| `outputContractKinds`        | Lists the concrete evidence or contract the phase must produce.                                                                                        |
| `requiredArtifactRefs`       | Names the files, reports, packets, or generated evidence required before the phase can be considered executed.                                         |
| `completionEvidenceRefs`     | Names the validation or synthesis evidence that proves the phase output contract has been satisfied.                                                   |
| `executionSurfaces`          | Names allowed execution surfaces for operating the selected pattern.                                                                                   |
| `dispatchPlan`               | Required when the phase uses waves, parallel workers, or supervised delegation.                                                                        |
| `provenanceRequirements`     | Names the provenance fields and verification required for each execution surface.                                                                      |
| `contextCapsuleRefs`         | Compatibility index of bounded evidence packets; it does not replace the structured requirements.                                                      |
| `contextCapsuleRequirements` | Freezes capsule identity, assignment binding, freshness, discovery, budget, output, and stop rules.                                                    |
| `executionBudget`            | Names advisory worker, revision, context, time, or evidence limits for an expensive phase.                                                             |
| `modelCostPolicy`            | Required for model-backed execution; binds workload evidence, role bounds, provider/price snapshots, cost envelope, usage observation, and escalation. |
| `validationStrategy`         | Defines validation levels, local retry scope, and full-rerun triggers.                                                                                 |
| `toolReadinessRefs`          | Names capability smoke evidence and fallback contracts for required tools.                                                                             |
| `evidenceLedgerRef`          | Names the canonical execution ledger when several reports project the same lifecycle facts.                                                            |
| `workSessionBinding`         | Required for resumable or parallel runtime work; names session creation or resume, assignments, claims, checkpoints, and transfer policy.              |
| `deliveryArchitecture`       | Required before commit or completion claims; projects primary, nested, context-defined, and inferred patterns into normalized delivery adapters.       |
| `fanInGate`                  | Required when the selected pattern synthesizes multiple role outputs.                                                                                  |
| `communicationPolicies`      | Defines the permitted A2A edges and response contracts by canonical vocabulary reference.                                                              |
| `handoffPolicies`            | Separates output publication, target acceptance, and any later ownership transfer.                                                                     |
| `checkpointPolicy`           | Names the causal projection and the lifecycle boundaries at which it must be recorded.                                                                 |
| `reportOnly`                 | Must be true unless lifecycle hardening promoted enforcement.                                                                                          |

## Artifact Refs And Completion Evidence

Artifact refs make the difference between a selected workflow and an executed
workflow visible.

Use `requiredArtifactRefs` for artifacts that must exist before the phase can be
called executed, such as:

- a shared inventory packet;
- one finding packet per reviewer role;
- a generated report;
- a model-change proposal;
- a validation result file.

Use `completionEvidenceRefs` for artifacts or commands that prove the phase has
been synthesized and validated. A passing command is completion evidence only
when it checks the same contract that the phase claims to satisfy.

If artifact refs are not known before implementation, keep the phase candidate
report-only and record the missing evidence as an unresolved decision.

## Execution Surface And Provenance

Execution surfaces explain where and by whom a selected architecture pattern
will be operated. They are independent from the high-level AI execution modes
defined by [AI Execution Governance](../core/ai-execution-governance.md).

Recommended mode type:

```ts
type PhaseExecutionSurface = 'orca_orchestration' | 'codex_subagent' | 'local_coordinator_only';
```

Use `executionSurfaces` to list the surfaces allowed for the phase. Use
`provenanceRequirements` to state what each surface must record before the phase can
be called executed.

Recommended provenance requirement shape:

```ts
interface PhaseProvenanceRequirement {
  readonly surface: PhaseExecutionSurface;
  readonly requiredFields: readonly string[];
  readonly verificationRef: string;
  readonly materializedArtifactRef: string;
}
```

Minimum required fields for role-based execution:

- `execution_surface`;
- `executor`;
- `task_or_agent_ref`;
- `started_at`;
- `completed_at`;
- `files_written`;
- `provenance_check`.

See
[Execution Provenance Governance](../core/execution-provenance-governance.md)
for surface semantics, artifact materialization, and completion-claim rules.

## Dispatch Plan

Use a dispatch plan when a phase uses parallel workers, subagents, supervised
tasks, or coordinator-owned waves.

Recommended shape:

```ts
interface PhaseDispatchPlan {
  readonly agentCompositionRef: string;
  readonly coordinatorMode: 'local_owner' | 'coordination_and_integration' | 'coordination_only';
  readonly waves: readonly PhaseDispatchWave[];
  readonly maxParallel?: number;
  readonly blockedUntil: readonly string[];
}

interface PhaseDispatchWave {
  readonly wave: number;
  readonly owner: string;
  readonly parallelizable: boolean;
  readonly requiredOutputs: readonly string[];
  readonly stopConditions: readonly string[];
  readonly agentBindingRefs: readonly string[];
}

interface PhaseWorkSessionBinding {
  readonly canonicalRoot: '.collab/memory';
  readonly mode: 'create' | 'resume';
  readonly sessionRef?: string;
  readonly assignmentRefs: readonly string[];
  readonly agentBindingRefs: readonly string[];
  readonly ownershipClaimRefs: readonly string[];
  readonly checkpointRef: string;
  readonly eventTracePolicyRef: string;
  readonly handoffPolicyRefs: readonly string[];
  readonly ownershipTransferPolicyRef: string;
  readonly checkpointPolicyRef: string;
  readonly ownershipConflictPolicy: 'reject_overlapping_write';
  readonly ownershipTransferOwner: string;
}

interface PhaseDeliveryArchitecture {
  readonly patternStack: readonly string[];
  readonly adapterRefs: readonly string[];
  readonly contributionKinds: readonly string[];
  readonly aggregationRule: string;
  readonly decisionAuthority: string;
  readonly commitPolicy:
    | 'automatic_after_validation'
    | 'approval_required'
    | 'manual_only'
    | 'no_commit';
  readonly commitAuthority: string;
  readonly partialCompletionPolicy: string;
  readonly recoveryScope: string;
  readonly metricAggregationRefs: readonly string[];
}
```

A dispatch plan should make it clear which shared evidence must exist before
parallel review starts, which artifacts independent workers produce, and which
fan-in artifact unblocks implementation.

Before using a dispatch plan, confirm that each role has a bounded context
capsule, the execution tool passed a capability smoke, and the expected fan-in
cost remains lower than serial execution.

Assignment and claim refs must remain distinct from role labels. A role
describes responsibility; an assignment identifies the concrete worker lane;
and a claim grants bounded access to a workspace resource. See
[Runtime Work Session Governance](../core/runtime-work-session-governance.md).

Resolve role requirements through
[Agent Configuration Governance](../core/agent-configuration-governance.md)
before dispatch. Each assignment must point to one resolved binding and retain
its responsibility, profile source chain, authority mode, output contract,
validator, delegation limit, commit boundary and escalation triggers.

Primary and nested pattern names do not define delivery by themselves. Bind
them through the normalized contract in
[Slice Delivery And Observability Governance](../core/slice-delivery-observability-governance.md).

## Execution Budget And Validation Strategy

Use advisory budgets for phases whose context, coordination, validation, or
evidence cost is material.

```ts
interface PhaseExecutionBudget {
  readonly maxParallel?: number;
  readonly maxRevisionCycles?: number;
  readonly maxContextUnits?: number;
  readonly maxEvidenceArtifacts?: number;
  readonly decisionAtBudget: 'continue_with_reason' | 'rescope' | 'change_strategy' | 'stop';
}

interface PhaseModelCostPolicy {
  readonly policyRef: string;
  readonly workloadFactRefs: readonly string[];
  readonly assignmentRoleBoundRefs: readonly string[];
  readonly providerCatalogRefs: readonly string[];
  readonly pricingSnapshotRefs: readonly string[];
  readonly costEnvelopeRef: string;
  readonly selectionHookRef: string;
  readonly usageObservationKinds: readonly string[];
  readonly maxAutomaticEscalations: 0 | 1;
  readonly repeatedFailurePolicy: 'change_strategy_or_ask_human';
  readonly missingUserDecisionPolicy: 'ask_human';
  readonly authorityEffect: 'none';
}

interface PhaseValidationStrategy {
  readonly levels: readonly string[];
  readonly correctionRetryScope: string;
  readonly fullRerunTriggers: readonly string[];
}
```

Budgets do not authorize skipped safety checks. They force an observable
decision when execution expands. A validation strategy should retry the
smallest invalidated scope and reserve full acceptance runs for shared-contract,
fixture, harness, or final integration boundaries.

Model cost policy uses the common
[Model Execution Cost Policy Contract](model-execution-cost-policy-contract.md).
It must estimate the whole assignment and phase path, not one call, and record
failed or rejected attempts in phase/session cost. Mode, pattern, role, or a
more expensive model never grants authority.

## Fan-In Gate

Use a fan-in gate whenever the workflow aggregates more than one role output.

Recommended shape:

```ts
interface PhaseFanInGate {
  readonly requiredInputs: readonly string[];
  readonly executionMatrixArtifactRef?: string;
  readonly aggregationRule:
    | 'all_inputs_required'
    | 'accepted_with_deferred_findings'
    | 'quorum'
    | 'owner_decision';
  readonly conflictPolicy:
    | 'stop_for_model_change'
    | 'defer_with_owner'
    | 'coordinator_decides'
    | 'escalate';
  readonly stopConditions: readonly string[];
  readonly synthesisArtifactRef: string;
}
```

A fan-in gate is incomplete when it names reviewers but does not say which
finding packets are required, how conflicts are handled, or where synthesis is
recorded.

A fan-in gate for role-based execution should also name the execution matrix
artifact or section that records role status, execution surface, and task or agent
refs.

## Agent Role Requirement

Allowed role requirement fields:

- role;
- responsibility;
- required capabilities;
- optional capabilities;
- forbidden capabilities;
- skill binding refs;
- tool grant refs;
- hook binding refs;
- output contract.

Disallowed fields:

- concrete agent profile;
- provider name;
- runtime driver class;
- adapter path;
- implementation path;
- hidden memory requirement.

Every role must produce a distinct output contract. If two roles produce the same
contract from the same evidence, merge them.

## Context And Communication Policy

`contextCapsuleRefs` and `communicationPolicyRefs` remain compatibility indexes.
Version 2 candidates must also carry the structured contracts below:

```ts
interface PhaseContextCapsuleRequirement {
  readonly capsuleRef: string;
  readonly agentBindingRef: string;
  readonly assignmentRef: string;
  readonly evidenceRefs: readonly string[];
  readonly freshnessEvidenceRefs: readonly string[];
  readonly outputContract: string;
  readonly broaderDiscoveryPolicy: 'context_request_only' | 'forbidden';
  readonly contextBudget: number;
  readonly timeBudgetMinutes: number;
  readonly stopConditions: readonly string[];
}

interface PhaseCommunicationPolicy {
  readonly policyRef: string;
  readonly phaseRef: string;
  readonly sourceBindingRef: string;
  readonly targetBindingRefs: readonly string[];
  readonly vocabularyRef: string;
  readonly methodRef: string;
  readonly purpose: string;
  readonly evidenceRefs: readonly string[];
  readonly expectedResponseContract: string;
  readonly correlationScopeRef: string;
  readonly stopConditions: readonly string[];
  readonly budgetRef?: string;
  readonly deadlineRef?: string;
  readonly aggregationRule?: string;
  readonly disagreementPolicy?: string;
  readonly interruptionKind?: string;
  readonly resumeMaterialContract?: string;
}
```

`vocabularyRef` must resolve to the canonical
[Phase Communication Policy Vocabulary](harness-phase-contract/vocabularies/phase-communication-policy-vocabulary.json).
Do not copy its method enum into readiness or delivery schemas. A documentation
validator should resolve `methodRef` through that vocabulary. Every non-root
message records correlation and causation ids in the canonical session event.

Communication coordinates work. It does not publish an accepted output or
transfer a claim. A policy therefore also freezes the expected response and a
stop condition for missing, stale, or out-of-budget responses.

## Handoff And Checkpoint Policy

```ts
interface PhaseHandoffPolicy {
  readonly handoffPolicyRef: string;
  readonly sourceAssignmentRef: string;
  readonly targetAssignmentRef: string;
  readonly requiredContextCapsuleRefs: readonly string[];
  readonly requiredOutputRefs: readonly string[];
  readonly requiredEvidenceRefs: readonly string[];
  readonly resourceDigestPolicy: 'exact_match';
  readonly freshnessPolicy: 'fresh_only';
  readonly acceptanceOwnerBindingRef: string;
  readonly acceptanceContract: string;
  readonly ownershipTransferPolicyRef?: string;
  readonly nextAction: string;
  readonly stopConditions: readonly string[];
}

interface PhaseCheckpointPolicy {
  readonly checkpointPolicyRef: string;
  readonly eventTracePolicyRef: string;
  readonly requiredKinds: readonly string[];
  readonly projectionFields: readonly string[];
  readonly backpressurePolicyRef: string;
  readonly recoveryPolicyRef: string;
}
```

A handoff publication identifies its source and target assignments, capsule,
output and evidence refs, changed resources and exact digests, completed and
rejected approaches, validation, unresolved failures, next action, freshness,
and stop conditions. Acceptance records the accepting binding and accepted
digests. An ownership transfer, if permitted, is a later coordinator-owned
decision with old-lease release and new-lease acquisition evidence. None of
these facts implies another.

## Hook Binding

Hook bindings identify checkpoints, not runtime plugins.

Allowed timings:

- `before_phase`;
- `before_validation`;
- `after_validation`;
- `on_interruption`;
- `on_resume`.

Each hook binding should name:

- hook document ref;
- phase ref;
- trigger timing;
- required evidence;
- expected report or finding shape.

## Skill Binding

Skill bindings identify reusable capability material. They do not grant tools.

Allowed sources:

- common loop architecture;
- context loop package;
- project harness;
- personal settings as narrowing/defaults only.

Each binding should name why the skill is needed and which output contract it
helps produce.

## Tool Grant

Tool grants are explicit and narrow.

Allowed grant values:

- `allowed`;
- `requires_approval`;
- `forbidden`.

Personal or local preferences may narrow tool use. They may not widen project or
framework policy.

## Validation Reference

Validation refs should state:

- command or review check;
- owner;
- pass/fail interpretation;
- whether the check is report-only or a hard gate;
- which output contract it validates.

When validation is documentation-only, state that code tests are not expected.

## Improvement Metrics

Each candidate should state which improvement dimensions matter. Use a small
bounded list rather than trying to optimize everything.

Recommended metric shape:

```ts
interface PhaseImprovementMetric {
  readonly dimension:
    | 'root_cause_discovery'
    | 'token_use'
    | 'speed'
    | 'quality'
    | 'governance_safety'
    | 'reusability';
  readonly baselineSignal: string;
  readonly targetSignal: string;
  readonly measurementRef: string;
}
```

Examples:

- root cause discovery: repeated failure category is mapped to an owner and stop
  condition;
- token use: shared evidence packet replaces repeated full-context reading;
- speed: independent review phases are fan-out/fan-in instead of serialized;
- quality: validator output contract blocks vague completion claims;
- governance safety: report-only findings do not become hard gates;
- reusability: phase candidate can be projected into plan and prompt-run
  diagnostics.

## Plan Section Example

```markdown
| Phase          | Pattern             | Roles                                             | Fan-in gate                                        | Improvement focus           |
| -------------- | ------------------- | ------------------------------------------------- | -------------------------------------------------- | --------------------------- |
| Contract audit | fan_out_fan_in      | source reviewer, UX reviewer, governance reviewer | all findings classified with owner and severity    | root cause discovery, speed |
| Patch proposal | generator_validator | generator, validator                              | validator passes or returns bounded revision notes | quality, governance safety  |
```

## Boundary Rules

- Keep candidates reusable across execution surfaces.
- Do not encode provider, SDK, socket, or filesystem mechanics as phase
  contract.
- Do not promote report-only findings without lifecycle hardening.
- Do not use candidate objects to bypass source-control governance.
