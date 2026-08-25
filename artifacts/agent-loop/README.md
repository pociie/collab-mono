# Agent Loop Packages

## Purpose

`artifacts/agent-loop/` contains context loops that compose framework agent
responsibilities, reusable project profiles and optional loop-local profiles
into one executable agent configuration.

An agent loop owns the composition for its context. It does not own framework
role semantics, duplicate reusable project profiles, choose a concrete model
provider, or store live worker state.

Each tracked `loop.yaml` is inventoried by the
[Loop Scope Hierarchy Contract](../loop-architecture/package/loop-scope-hierarchy-contract/README.md).
A manifest with accepted owner and parent evidence declares an exact
`scopeBindingRef`; unresolved manifests remain explicitly report-only instead
of being guessed as framework, team, or personal.

## Component Responsibilities

| Component                      | Responsibility                                                                     |
| ------------------------------ | ---------------------------------------------------------------------------------- |
| `artifacts/loop-architecture/` | composition governance, responsibility catalog, binding contract and checks        |
| `artifacts/knowledge/`         | reusable source-curated knowledge selected into bounded context packets            |
| `artifacts/agents/`            | reusable project profiles, project skills and authority map                        |
| loop-local `agents/`           | context-specific profiles needed only by that loop                                 |
| loop `loop.yaml`               | selected sources, bindings, coordinator mode, human gates and unresolved policy    |
| `.collab/memory`               | mutable assignments, concrete worker refs, claims, approvals and lifecycle state   |
| `.collab/artifacts`            | sanitized immutable dynamic blueprints, outputs, validation, settlement and review |

## Composition Rule

Every loop declares `agentComposition`, including loops with no fixed agents.
Resolve configuration as:

```text
framework responsibility
  -> framework/team/personal scope and parent ceilings
  -> reusable project profile when selected
  -> loop-local specialization when selected
  -> validated dynamic agent only for a registered-profile coverage gap
  -> user runtime selection that may only narrow
  -> explicit .collab/memory assignment
  -> sanitized .collab/artifacts evidence bundle
```

`fixedAgents` remains a compatibility index. A fixed id must have a fixed
binding. Conditional and dynamic profiles are selected during pre-route and
readiness from the loop's declared `projectSources` and local profiles.

Use
[Workflow, Loop, And Agent Responsibility Governance](../loop-architecture/core/workflow-loop-agent-responsibility-governance.md)
when declaring the composition. The manifest owns Workflow topology and the
package owns Loop specialization; reusable profiles retain Agent
responsibility semantics, while `.collab/memory` owns exact assignments. A
manifest must not collapse completion, validation, acceptance, integration,
and settlement into one state.

When no registered loop or bounded loop composition covers the required phase
topology, use `dynamic-loop-blueprint/v1`. The task-specific blueprint belongs
in `.collab/artifacts/**`, not as a new reusable package. A completed bundle
must record the loop/agent/skill improvement disposition; promotion remains a
separate report-only lifecycle decision.

## Execution Policy Candidate

A loop may declare a report-only `executionPolicy` describing the execution
shapes it can support:

```yaml
executionPolicy:
  contractRef: ../../loop-architecture/package/ai-execution-envelope-contract.md
  allowedModes: [investigation, loop]
  allowedPurposes: [diagnose, plan, validate]
  candidateCapabilities: [workspace_read, validation_execute]
  evidencePolicyRef: ../../loop-architecture/package/runtime-evidence-policy-catalog.json
  unresolvedPolicy: require_context
```

This is a loop capability boundary, not an authorization block. The runtime
must still evaluate every capability, resolve agent composition, apply human
gates, and materialize evidence requirements. Existing loop manifests need not
add this field while the shared catalogs are report-only. A later, versioned
runtime-parity migration must precede enforcement.

## Profile Reuse

Prefer a profile from [Project Agent Profiles](../agents/README.md) when its
purpose, evidence and output contract are reusable across contexts. Add a
loop-local profile only when the loop needs a distinct local outcome,
communication contract or stricter authority boundary.

The same project profile may be bound by several loops. Each loop supplies its
own context capsule, outcome, decision scope, non-authority, validation,
delegation and escalation rules.

Scope does not replace profile reuse. Framework scope owns common mechanics,
team scope owns durable context specialization, and personal scope owns only
an identity-free source template whose live narrowing stays under
`.collab/memory/configuration/**`. Runtime assignments are not reusable scope.

## Knowledge Consumption

Use the [Artifact Knowledge Index](../knowledge/index.md) when a loop needs
reusable architecture, domain, evidence-validation, Orca, or Git context. The
loop records the query, catalog snapshot, selected IDs/revisions, exclusions,
unknowns, and freshness policy through the
[Knowledge Context Contract](../loop-architecture/package/knowledge-context-contract/README.md).

Retrieval remains read-only. A loop cannot turn a knowledge claim into scope,
assignment, decision acceptance, tool authority, or publication authority. If
execution reveals a durable gap, propose a knowledge change set and use the
separate validation/target-claim/publication flow.

## Package Categories

- [evidence-validation-reuse](./evidence-validation-reuse/evidence-validation-reuse-governance-structure.md):
  prepares shared evidence baselines, per-run deltas, role-scoped views,
  validation impact graphs, and fail-closed reuse from exact passing receipts.
- [design](./design/README.md): design-source, design-editor and visual-parity
  contexts.
- [document](./document/README.md): plan and document operation contexts.
- [operation](./operation/README.md): agent review, execution, delivery and
  reporting contexts.

## Guardrails

- Do not use an agent id as authority evidence.
- Do not bind a project profile without naming its output in the current loop.
- Do not let user settings widen project or loop authority.
- Do not copy live assignment state into reusable profile YAML.
- Do not make the orchestrator reimplement accepted delegated output by
  default; transfer ownership or record recovery when rework is required.
- Do not treat local acceptance, subtree commit and final integration as one
  event.
- Do not use an AI execution mode or work purpose as tool, write, delegation,
  commit, integration, external-action, or session-control authority.
- Do not inject the whole knowledge repository when a bounded selected packet
  is sufficient, or use stale/tool-generic knowledge for a version-sensitive
  mutation without current observation.
