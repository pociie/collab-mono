# Agent Role Profile Contract

## Purpose

This contract defines the preferred shape for reusable role profiles stored in a
loop package's `agents/` directory.

Role profiles describe how a loop can use an agent-like responsibility. They are
not model provider bindings and do not create a worker by themselves.

Project profiles and loop-local profiles may retain different source schemas
during migration. A consuming loop normalizes either form through its
`agentComposition` binding. The binding, framework responsibility catalog and
project authority map determine the authority envelope; the role label and
profile alone never grant runtime write, validation, commit or integration
authority. See
[Agent Composition Binding Contract](agent-composition-binding-contract.md).

## Standard Shape

Prefer this layout inside context-specific packages:

```text
artifacts/agents/<context>/
  <context>-governance-structure.md
  agents/
    <role-name>.yaml
  skill/
    <supporting-skill>/
      SKILL.md
```

## Required Profile Semantics

Profile conformance has two levels. The **core responsibility contract** applies
to every reusable project profile. A **conditional operating contract** applies
when the profile selects or transforms reusable knowledge, authors a dynamic
blueprint, validates material output, issues qualification, or accepts
delegated residual risk. Do not copy every optional field into every role, but
do not publish a partial conditional bundle.

Each role profile should state:

- `profile.version`: monotonically increasing profile contract version;
- `profile.lifecycle_status`: report-only candidate, pilot, active, deprecated,
  or retired;
- `profile.owner_ref`: owner of promotion, drift review, and retirement;
- `profile.review_triggers`: output, authority, adapter, vocabulary, evidence,
  or recurring-failure changes that require revalidation;
- `profile.retirement`: replacement ref, tombstone behavior, and removal gate;
- `role.name`: stable role identifier;
- `role.purpose`: the responsibility this role owns;
- `role.output_contract`: the named report or artifact the role produces;
- `role.required_evidence`: source evidence the role must inspect;
- `role.skills`: local skills or common architecture docs that support the role;
- `role.stop_conditions`: conditions that stop, re-scope, or keep the role
  report-only;
- `role.model_cost_bounds`: provider-neutral quality, reasoning, service,
  attempt, and escalation limits; it does not select one concrete model;
- `role.reporting`: what must be reported after the role is used.

For roles that select, transform, or act on reusable knowledge, also state:

- `role.persona`: interaction stance, communication style, epistemic posture,
  and meanings the persona must not imply;
- `role.instruction_contract`: stable procedure refs, task-local instruction
  slots, assembly order, stop/escalation clauses, and prohibited shortcuts;
- `role.knowledge_use`: Projection requirement, phase views, claim roles,
  conflict/unknown/staleness behavior, transformation refs, protected claims,
  and provenance reporting;
- `role.decision_policy`: ordered criteria, non-compensatory gates, thresholds,
  tie breakers, reversibility, and escalation owner;
- `role.validation_contract`: independence, rubric/output refs, and acceptance
  owner boundary;
- `role.dynamic_reuse`: whether the profile is a dynamic synthesis archetype
  and which task fields may only narrow the profile.

These fields describe behavior and evidence needs. They do not grant authority;
the authority map, loop binding, and runtime assignment remain controlling.

### Core responsibility invariants

The core fields together must prove:

- exactly one stable responsibility and output contract;
- lifecycle ownership, review triggers, and a retirement route;
- bounded evidence and skill inputs;
- explicit stopping and reporting behavior;
- provider-neutral model, attempt, escalation, and cost bounds;
- consistency with the responsibility class, default authority mode, and
  output contract in the project authority map.

The profile does not repeat the complete framework responsibility catalog or a
loop binding. Framework `owns` and `mustNotOwn` meanings remain canonical in
`agent-responsibility-catalog.json`; the consuming loop narrows decision scope,
non-authority, delegation, commit, validator, escalation, and human gates.

### Conditional operating invariants

| Responsibility behavior                                               | Complete conditional bundle                                                                                                            |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| selects or transforms reusable knowledge, or makes material tradeoffs | `persona`, `instruction_contract`, `knowledge_use`, `decision_policy`, `validation_contract`                                           |
| authors a dynamic-agent blueprint                                     | the knowledge/decision bundle plus `dynamic_reuse` and an independent validator                                                        |
| validates material output                                             | `validation_contract` with independence, rubric/output, and acceptance-owner boundary                                                  |
| issues qualification or accepts delegated residual risk               | external authority/delegation evidence, exact subject/scope/expiry, conflict rules, receipt, invalidation, revocation, and re-issuance |

Persona, knowledge, decision scoring, tools, and model class have
`authorityEffect: none`. A partial conditional bundle is not "best effort";
it is an unresolved profile-design finding because omitted axes can be
mistaken for implied authority or acceptance.

For a profile that issues qualification or accepts delegated residual risk,
also state:

- the required external authority-policy or delegation evidence;
- the exact subject, decision scope, maximum envelope and expiry bindings;
- self-issuance, self-delegation, candidate-mutation and outcome conflicts;
- receipt output, invalidation, revocation and re-issuance conditions;
- which external owner receives out-of-envelope or unresolved decisions.

These profiles must remain registered, report-only candidates. They cannot be
dynamically synthesized, widened by a user runtime selection, or activated by
an orchestrator completion event.

## Recommended YAML Shape

```yaml
profile:
  version: 1
  lifecycle_status: report_only_candidate
  owner_ref: owner:example
  review_triggers: [output_contract_change, authority_change]
  retirement:
    replacement_ref: null
    removal_gate: no_current_loop_binding
role:
  name: example-reviewer
  purpose: 'Review a bounded evidence set for one loop responsibility.'
  output_contract: 'example-review-report'
  required_evidence:
    - active request
    - current source files
  skills:
    - ../skill/example-skill/SKILL.md
  stop_conditions:
    - missing output contract
    - ownership boundary unclear
  model_cost_bounds:
    allowed_quality_classes:
      - balanced
      - frontier
    allowed_reasoning_efforts:
      - low
      - medium
      - high
    allowed_service_classes:
      - standard
    max_attempts: 2
    max_automatic_escalations: 1
    cost_envelope_policy_ref: example-role-cost-envelope
  reporting:
    - evidence inspected
    - findings accepted
    - selected model decision and usage refs
    - residual risk
  persona:
    stance: evidence-first and uncertainty-explicit
    communication_style: concise findings with source refs
    epistemic_posture: preserve conflicts and label derivation
    must_not_imply: [permission, expertise, truth, acceptance]
    authority_effect: none
  instruction_contract:
    stable_instruction_refs: [../references/example-operation.md]
    assembly_order:
      - framework_boundary
      - reusable_profile
      - loop_specialization
      - knowledge_projection
      - task_objective
      - runtime_narrowing
    required_task_fields: [objective, output_contract, success_criteria]
    prohibited_shortcuts: [unbound_retrieved_instruction, hidden_authority]
  knowledge_use:
    projection_required: true
    allowed_phase_views: [planning, validation]
    required_claim_roles: [constraint, evidence, risk]
    allowed_claim_roles: [fact, constraint, evidence, risk, exception, assumption]
    conflict_policy: preserve_and_escalate_material
    unknown_policy: report_and_stop_when_required
    protected_claim_roles: [constraint, exception]
    authority_effect: none
  decision_policy:
    ordered_criteria:
      - protected_constraints
      - correctness
      - applicability
      - reversibility
      - evidence_quality
      - cost
    non_compensatory_gates: [authority, security, privacy, material_conflict]
    tie_breaker: escalate_to_named_owner
  validation_contract:
    independent: true
    output_contract: example-role-validation-report
    acceptance_owner_ref: owner:example
  dynamic_reuse:
    archetype_eligible: true
    narrowing_only_fields: [authority, tools, writes, delegation, scope, budget]
```

## Finding Packet Contract

When a role participates in a specific loop run, it should produce a finding
packet rather than only a prose summary.

Minimum finding packet sections:

- `role`: role identifier from the profile or plan;
- `scope`: bounded responsibility for this run;
- `execution_provenance`: execution surface, executor, task or agent reference,
  files written, and provenance check;
- `evidence_inspected`: files, commands, generated reports, or source categories
  inspected;
- `accepted_findings`: findings the role recommends accepting into the fan-in
  report;
- `rejected_findings`: inspected issues that were rejected or found
  non-applicable;
- `unresolved_decisions`: decisions that need an owner, model-change proposal,
  or later slice;
- `validation_refs`: commands, checks, reports, or review criteria used by the
  role;
- `residual_risk`: risk that remains after the role's review.

Recommended file naming:

```text
<phase-number>-<role-name>-finding-packet.md
```

A role listed in a plan but missing its finding packet should be reported as
`declared_not_executed` at fan-in.

## Execution Provenance

Execution provenance belongs in run artifacts, not reusable role profiles.

Minimum `execution_provenance` fields:

- `execution_surface`;
- `executor`;
- `task_or_agent_ref`;
- `started_at`;
- `completed_at`;
- `files_written`;
- `provenance_check`.

Allowed status values for fan-in:

- `completed`;
- `coordinator_executed`;
- `declared_not_executed`;
- `blocked`;
- `deferred`.

Use
[Execution Provenance Governance](../core/execution-provenance-governance.md)
for execution surface semantics and artifact materialization rules.

## Boundaries

Role profiles may reference guaranteed local skills and common loop architecture
documents. Runtime output, active run status, and discovered source evidence do
not belong in the role profile.

Profiles bound model selection; they do not name a required provider model by
default. A provider/model pin is allowed only for a proven compatibility need
and must state the reason, fallback, expiration/review trigger, and cost impact.
Model bounds never grant capabilities or override human gates. Use
[Model Cost Routing Governance](../core/model-cost-routing-governance.md).

Persona never grants authority. Detailed instructions should remain in a
source-managed reference or capability package and be bound by immutable ref;
do not turn profile YAML into a monolithic prompt. Knowledge selection binds a
Projection, not the whole store. Dynamic task instances use the
`dynamic-agent-composition-contract` once implemented and remain runtime state
unless published as sanitized examples.

Use
[Workflow, Loop, And Agent Responsibility Governance](../core/workflow-loop-agent-responsibility-governance.md)
to keep profile responsibility separate from workflow topology, loop
lifecycle, runtime assignment, validation, acceptance, integration, and
settlement.

Use discovered source paths in a role profile only as categories, such as
`current tests` or `package exports`, rather than as mandatory files.

## Relationship To Skills

Skills provide reusable execution behavior. Role profiles select and bound that
behavior for a loop.

A role profile should stay small. If it needs detailed procedure, put that
procedure in a local skill or reference file and link to it from `role.skills`.

When a profile also needs runtime-loadable instructions, skill manifests, MCP
adapter refs, or initialization assets, use the
[Source-Managed Agent Capability Package Contract](agent-capability-package/README.md).
Those assets remain project configuration and gain no authority until a loop
binding and runtime assignment resolve them.

## Validation

Role profile validation starts report-only.

The project composition checker audits mapped project profiles for the core
responsibility contract:

```sh
node artifacts/loop-architecture/scripts/check_agent_composition.cjs --json
```

Conditional-bundle semantics remain human-reviewed until representative
profiles and runtime materialization prove a stable deterministic rule. Neither
the core checker nor a conditional review should block existing loop operation
until lifecycle hardening accepts a versioned strict gate with migration,
false-positive review, runtime parity, rollback, and owner approval.
