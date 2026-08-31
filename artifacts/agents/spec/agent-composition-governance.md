# Agent Composition Governance

## Purpose

This document defines common governance for representing agents inside reusable
loop architecture.

Agent composition is the practice of selecting role profiles, local skills,
evidence packets, and validation responsibilities for a loop run. It is not a
runtime worker implementation by itself.

Role discovery and profile promotion are distinct from configuration
resolution. After selecting roles under this document, resolve framework,
project, loop-local and user layers through
[Agent Configuration Governance](agent-configuration-governance.md) and encode
the result with the
[Agent Composition Binding Contract](../../agents/spec/agent-composition-binding-contract.md).
A selected profile does not itself grant decision, write, validation, commit or
integration authority.

When a role consumes a Knowledge Projection, receives a persona or dynamic
instructions, or is synthesized for an uncovered task, also apply
[Agent Knowledge-role Governance](agent-knowledge-role-governance.md).

## Composition Boundary

Use this document when a loop package needs to explain:

- which agent roles can participate in a loop;
- when a role should be represented as a reusable profile;
- which skills support that role;
- what evidence the role must inspect;
- what output contract the role must produce;
- when a proposed role should stay report-only.

Do not use this document to bind a concrete model provider, socket payload,
stored lifecycle entity, or tool implementation into a loop phase.

## Declaration Versus Use

A role profile declaration is reusable capability evidence. It is not proof that
the role participated in a specific loop run.

For a role to count as used in a run, the run must produce the role's named
output contract. The output should record:

- execution provenance;
- evidence inspected;
- accepted findings;
- rejected or non-applicable findings;
- unresolved decisions or stop conditions;
- validation refs;
- residual risk.

Plans may list candidate roles before execution, but completion claims must
reference the actual run artifacts. Sanitized immutable run artifacts belong in
the current `.collab/artifacts/**` bundle; mutable assignment and claim facts
remain in `.collab/memory/**`. If required output artifacts are missing, report
the role as `declared_not_executed` or keep the phase incomplete.

## Role Execution Provenance

Role execution provenance is run-specific evidence. It should not be stored in a
reusable role profile.

Use [Execution Provenance Governance](../../agent-loop/observation/execution-supervision/execution-provenance-governance.md) when a
role is executed through orchestration, Codex subagents, or coordinator-owned
local work.

A role may be reported as `completed` only when:

- the role output artifact exists;
- the artifact records execution surface, executor, task or agent ref, files
  written, and provenance check;
- the fan-in report synthesizes the artifact.

If the coordinator produces the role artifact without an independent worker,
classify the role as `coordinator_executed`.

If a worker or subagent completes but does not produce or support the required
artifact, treat the worker result as supporting evidence only. Do not mark the
role completed until the required artifact is materialized.

## Evidence-First Role Selection

Agent roles must be selected from source evidence and current loop needs.

Before adding or using a role profile:

1. Identify the loop or workflow boundary.
2. Read the active request, plan, package profile, source files, tests, and
   existing artifacts that define the current work.
3. Detect whether the work has distinct responsibilities with separate output
   contracts.
4. Select the smallest set of roles that preserves those contracts.
5. Keep role binding report-only until the role repeatedly proves useful and has
   a rollback path.
6. Before inventing a task-specific role, record which registered profiles were
   considered and the precise output, evidence, capability, or independence gap.
7. Before inventing a task-specific workflow, record which registered loops and
   bounded compositions were considered and the precise topology, evidence,
   validation, recovery, or settlement gap.

When a fan-out/fan-in workflow is selected, also name the shared evidence packet,
the required finding packets, and the fan-in report before implementation
starts. This prevents role declarations from becoming decorative plan text.
Also name the execution surface and provenance requirements before claiming that
the role architecture operated.

## Role Responsibility Layers

Use [Loop Governance Management](../../agent-loop/management/loop-governance-management/governance.md)
to resolve which governance layer applies to a role.

| Layer      | Role Responsibility                                                                                   |
| ---------- | ----------------------------------------------------------------------------------------------------- |
| Framework  | Common role profile contract, evidence-first selection, stop conditions, and reusable promotion rules |
| Team       | Context package role set, skill bindings, local validation ownership, and escalation path             |
| Individual | Current run evidence inspection, output contract, validation performed, and report delivery           |

Do not promote an individual run assignment into a reusable role profile unless
the role has repeated evidence, a stable output contract, and owner acceptance.

Individual run artifacts should stay in the active plan, generated evidence
directory, or run record. They should not be copied into the reusable role
profile unless they have been generalized through lifecycle hardening.

## Role Promotion Rules

Promote guidance into a reusable agent role only when the role has:

- a distinct purpose that cannot be expressed by an existing role;
- a bounded input evidence set;
- a named output contract;
- clear stop conditions;
- skill references that are local to a registered loop package or common loop
  architecture;
- validation or reporting expectations.

If a proposed role only renames a generic worker, keep the guidance inside a
skill or reference document instead.

A task-specific dynamic agent remains ephemeral and inherits one reusable
responsibility archetype. Its persona does not create a distinct responsibility,
and its task prompt does not create authority.

A task-specific dynamic loop remains ephemeral and composes registered loop and
agent semantics wherever they fit. It must have a finite dependency graph,
independent validation, worktree and settlement policy, and bounded termination.
Use the Dynamic Loop Composition Contract instead of storing one task's
topology as a reusable `loop.yaml`.

## Common Role Profile Fields

Reusable role profiles should follow the contract in
[Reusable Agent Artifact Specification](../../agents/spec/README.md).

The profile should explain role intent and loop use. It should not contain
large prompt bodies, one-off task history, or current run status.

## Relationship To Pre-Route Workflow Resolution

Use [Pre-Route Workflow Resolution](../../loop-architecture/components/execution-routing/pre-route-workflow-resolution.md) before
committing to a role set.

Pre-route workflow resolution determines whether the selected workflow pattern
needs:

- a simple pipeline;
- fan-out/fan-in review;
- an expert pool;
- generator-validator cycles;
- supervisor assignment;
- hierarchical delegation.

Role profiles are reusable evidence for that decision. They do not force a
specific workflow pattern.

## Legacy Skill Conversion

Legacy prompt-style skills may be converted into loop architecture in three
ways:

- common guidance moves to `artifacts/loop-architecture/`;
- context-specific execution behavior moves to
  `artifacts/agents/<context>/skill/<skill-name>/`;
- role-specific participation moves to
  `artifacts/agents/<context>/agents/<role-name>.yaml`.

Do not copy a legacy skill verbatim when it mixes general advice, task-local
examples, and execution instructions. Preserve the source path as discovered
evidence, then promote only reusable guidance into the new package.

## Stop Conditions

Stop or keep the finding report-only when:

- the role has no distinct output contract;
- the selected role has no required run artifact;
- the selected role has no execution provenance requirement;
- the role requires hidden conversation history;
- the role depends on a plan file outside the package as a guaranteed input;
- the role would change runtime contracts before lifecycle hardening;
- the role duplicates another role under a different name;
- the role would make a report-only finding a hard gate.
