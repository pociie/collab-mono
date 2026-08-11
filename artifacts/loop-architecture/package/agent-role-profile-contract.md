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

A package may add deterministic checks for role profile shape when the schema is
stable, but those checks should not block existing loop operation until the
lifecycle hardening process accepts them.
