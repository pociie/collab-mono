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
  readonly improvementMetrics: readonly PhaseImprovementMetric[];
  readonly reportOnly: boolean;
}
```

This shape is evidence-oriented. It should carry refs and requirements, not
provider classes, runtime drivers, adapter paths, or persisted execution state.

## Required Fields

| Field | Requirement |
|---|---|
| `loopRef` | Identifies the loop, plan, package, or prompt evidence boundary. |
| `phaseRef` | Identifies the extracted phase inside that boundary. |
| `owner` | Names the boundary owner responsible for synthesis or output contract. |
| `purpose` | States what problem the phase resolves. |
| `primaryPattern` | Selects the dominant architecture pattern. |
| `nestedPatterns` | Names supporting patterns used inside the phase. |
| `inputEvidenceKinds` | Lists evidence the phase requires. |
| `outputContractKinds` | Lists the concrete evidence or contract the phase must produce. |
| `reportOnly` | Must be true unless lifecycle hardening promoted enforcement. |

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

## Communication Policy

A communication policy should include:

- source role;
- target role or group;
- phase ref;
- method;
- purpose;
- evidence refs;
- expected response contract.

Allowed methods:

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

Conditional fields:

- token or time budget;
- deadline;
- aggregation rule;
- quorum rule;
- disagreement policy;
- interruption kind;
- resume material.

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
| Phase | Pattern | Roles | Fan-in gate | Improvement focus |
|---|---|---|---|---|
| Contract audit | fan_out_fan_in | source reviewer, UX reviewer, governance reviewer | all findings classified with owner and severity | root cause discovery, speed |
| Patch proposal | generator_validator | generator, validator | validator passes or returns bounded revision notes | quality, governance safety |
```

## Boundary Rules

- Keep candidates reusable across execution surfaces.
- Do not encode provider, SDK, socket, or filesystem mechanics as phase
  contract.
- Do not promote report-only findings without lifecycle hardening.
- Do not use candidate objects to bypass source-control governance.
