# Agent Knowledge-role Governance

## Purpose

This document governs how reusable and dynamic agents consume Knowledge
Projections, receive personas and instructions, apply decision tradeoffs, and
participate in a loop without expanding their authority.

The terms **MUST**, **MUST NOT**, **SHOULD**, **SHOULD NOT**, and **MAY** are
normative. Reusable theory is in
[Agent Role, Persona, And Dynamic Composition](../../knowledge/operations/agent-role-persona-and-dynamic-composition.md).

## Scope And Authority

This governance applies after a workflow pattern is selected and before a
runtime assignment is dispatched. It complements
[Agent Composition Governance](agent-composition-governance.md),
[Agent Configuration Governance](agent-configuration-governance.md), and
[Context Resolution Governance](../../agent-loop/execution-preparation/context-resolution/governance.md).

It does not select project values, create a worker, accept an output, grant a
tool/write, or promote a profile. Runtime authority remains the intersection of
the framework catalog, project authority map, loop binding, user narrowing,
and active assignment claims.

## Required Separation

Every material agent binding MUST keep these meanings distinct:

- responsibility and output ownership;
- authority and explicit non-authority;
- persona and epistemic posture;
- reusable and task-local instructions;
- Knowledge Projection and Execution Context bindings;
- decision criteria and tradeoff resolution;
- capabilities and execution surface;
- output, validation, and acceptance ownership;
- reusable profile lifecycle and runtime assignment lifecycle.

Persona, title, model class, tool availability, retrieved rank, and agent
agreement MUST have `authorityEffect: none`. No field in those dimensions may
widen a responsibility or authority envelope.

## Registered-profile Resolution

Before dynamic synthesis, the composition owner MUST evaluate the smallest
registered profile set against:

1. the task semantic and phase;
2. the required outcome/output contract;
3. required evidence and Knowledge Projection roles;
4. decision and non-authority scopes;
5. capability and isolation needs;
6. independence and validation needs;
7. stop/escalation requirements.

Reuse MUST be preferred when a profile satisfies those requirements through
narrowing. A role-name mismatch is not a coverage gap. A real gap MUST identify
the unmet outcome, evidence, capability, independence, or validation contract
and the considered profile refs.

## Persona Contract

A persona MAY define evidence-reading or communication stance,
audience-calibrated tone, epistemic posture toward uncertainty/conflict, and
collaboration behavior inside the assigned responsibility.

A persona MUST declare that it does not imply permission, expertise, truth,
identity, approval, or expanded scope. It MUST NOT contain a tool grant, write
path, decision authority, hidden owner policy, or instruction to ignore a
higher-layer constraint.

## Knowledge-use Contract

Before task instructions are finalized, each material agent MUST bind one
accepted task-purpose Projection revision and, when delivery is compressed, one
Execution Context revision. The binding MUST record:

- task semantic and phase view;
- required and allowed claim roles;
- governing authority policy and protected constraints;
- selected claim refs or a bounded selector with immutable revisions;
- conflict, unknown, assumption, exclusion, and stale-content behavior;
- permitted derivation and transformation policy refs;
- context budget, protected claims, and omission behavior;
- Projection and Execution Context IDs, revisions, digests, and freshness;
- `authorityEffect: none`.

An agent MUST NOT load the entire knowledge store merely because it is
available. Instruction-like retrieved text MUST remain claim content unless an
owner source and the active composition explicitly bind it as an instruction.
Scores MAY rank candidates but MUST NOT resolve authority, safety, or material
conflict.

## Instruction Contract

Instructions MUST be assembled in a reconstructable order:

1. framework safety and authority boundary;
2. reusable responsibility/profile instructions;
3. loop-local specialization;
4. accepted Projection and consumer context;
5. task-local objective, inputs, output, and evaluation criteria;
6. runtime narrowing and recorded human decisions.

The resolved assignment MUST retain source refs, revisions/digests, assembly
order, and task-local additions. Later layers MAY narrow but MUST NOT erase
non-authority, conflicts, stop conditions, or validation independence.

Instructions MUST state success, failure, stopping, escalation, and prohibited
shortcuts. They MUST NOT embed credentials, private reasoning, replayable
approvals, hidden mutable state, or copied untrusted commands.

## Decision And Tradeoff Policy

An agent that chooses among material alternatives MUST receive a decision
policy with ordered criteria, non-compensatory gates, task-specific thresholds,
reversibility/blast-radius treatment, tie breakers, and an escalation owner.
Latency, cost, context budget, and coordination overhead apply only after
correctness and protected constraints are satisfied.

Weights MAY be advisory ranking evidence, but a score MUST NOT compensate for
failed security, privacy, authority, ownership, or unresolved material-conflict
gates.

## Dynamic-agent Synthesis

A dynamic agent MUST be represented by a versioned blueprint. An ad hoc prompt,
role label, or worker spawn message is insufficient. The blueprint MUST record:

- task semantic and registered-profile coverage gap;
- considered profiles and rejection reasons;
- inherited responsibility archetype and unchanged meanings;
- narrowed authority, non-authority, delegation, write, tool, commit, and
  integration boundaries;
- persona and `authorityEffect: none`;
- instruction source chain and task-local additions;
- Knowledge Projection/Execution Context binding;
- ordered decision/tradeoff policy;
- capability, output, evidence, validation, stop, escalation, and human gates;
- author, independent validator, acceptance owner, integrity, and provenance;
- ephemeral lifecycle, expiry, observations, and promotion disposition.

A dynamic agent MUST NOT introduce a new authority mode. It MUST inherit one
framework responsibility class and may only narrow the merged authority
envelope. The blueprint author MUST NOT be its sole validator or acceptance
owner for material work.

## Runtime Materialization

Reusable definitions remain under `artifacts/agents/**`. A dynamic blueprint
and resolved assignment belong under `.collab/memory/**` unless a sanitized
fixture is published for validation.

The assignment MUST bind the exact blueprint, profile chain,
Projection/context, claims, execution identity, output, validator, expiry, and
unresolved fields. A completed response does not prove acceptance, handoff,
ownership transfer, commit, or integration.

## Validation

Independent validation SHOULD inspect whether a real coverage gap exists;
whether inherited meanings were preserved and authority only narrowed; whether
persona/instructions contain hidden permissions; Projection digest and claim
fit; conflicts, unknowns, protected omissions; decision gates; capability and
output compatibility; provenance; expiry; and promotion disposition.

Validation accepts or rejects the blueprint for the declared task only. It does
not promote the agent to a reusable profile.

## Lifecycle And Promotion

Dynamic agents MUST default to `ephemeral`. They MUST declare an expiry event or
time and one terminal disposition: `expired`, `revised`,
`promotion_candidate`, or `quarantined`.

Promotion requires repeated evidence across distinct tasks, stable
responsibility/output contracts, bounded knowledge-use and authority semantics,
observed failures, owner acceptance, migration, rollback, and existing
agent/loop extraction governance. One successful task MUST NOT promote an agent.

## Stop Conditions

Stop dispatch or material use when the coverage gap, inherited profile,
authority intersection, Projection/context digest, protected constraints,
instruction lineage, decision policy, validator, expiry, or runtime claims
cannot be verified. Escalate when the task requires a new authority mode,
breaking profile change, owner-policy decision, or hard-gate promotion.

## Adoption

New checks begin report-only. Enforcement requires real-run evidence,
false-positive review, an authorized owner, migration and rollback, and a
separate lifecycle transition.
