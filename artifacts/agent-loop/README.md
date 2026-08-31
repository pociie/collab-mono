# Agent Loops

## Purpose

`artifacts/agent-loop/` contains reusable Loops organized as
`purpose-or-domain/unit`. A canonical `agent-loop/v2` unit owns one bounded
functional requirement set, public ports, local lifecycle, role
specializations, Gate bindings, recovery, and settlement.

An agent loop owns the composition for its context. It does not own framework
role semantics, duplicate reusable project profiles, choose a concrete model
provider, or store live worker state.

New Loops follow the [Agent Loop Specification](./spec/README.md). The retired
`artifacts/loop-architecture/package/**` root is forbidden as a semantic owner;
its requirements now belong to native Loop, Agent, Workflow, Gate, Knowledge,
External, and high-level Loop Architecture owners. Historical plans may retain
old path text as history, but executable and reusable artifacts may not.

Legacy `harness-loop/v1` files may still carry package-era fields while their
consumers migrate. Those fields are compatibility inputs, not requirements for
new native Loops and not a reason to create a replacement catalog.

## Component Responsibilities

| Component                    | Responsibility                                                                      |
| ---------------------------- | ----------------------------------------------------------------------------------- |
| `artifacts/agent-loop/spec/` | Loop-owned requirement, port, lifecycle, binding, recovery, and settlement shape    |
| `artifacts/knowledge/`       | reusable source-curated knowledge selected into bounded context packets             |
| `artifacts/agents/`          | reusable Agent profiles, static Agent Architecture, skills, and authority ceilings  |
| `artifacts/gates/`           | independently reusable Gate meaning                                                 |
| `artifacts/workflows/`       | inter-Loop graph, typed port handoff, fan-in, output, and convergence               |
| Loop-local `requirements/`   | one independently reviewable functional outcome owned by that Loop                  |
| Loop-local `governance.md`   | responsibility, invariants, guardrails, invalidation, and non-authority             |
| Loop-local `policy/`         | machine-readable functional rules owned by the same Loop                            |
| Loop-local `skill/`          | bounded repeatable procedure that applies, but does not own, policy                 |
| Loop-local support assets    | schemas, examples, and deterministic checkers used only by that Loop                |
| Loop `loop.yaml`             | public ports, local stages, role/Gate bindings, iteration, recovery, and settlement |
| `.collab/memory`             | mutable assignments, concrete worker refs, claims, approvals and lifecycle state    |
| `.collab/artifacts`          | sanitized immutable dynamic blueprints, outputs, validation, settlement and review  |

## Role Separation And Evidence

The guaranteed local references of each Loop are only those declared by its checked source
unit: its requirements, ports, role bindings, Gate bindings, policies, and
completion shape. Current people, capabilities, provider availability,
worktree state, approvals, and acceptance are discovered evidence. They must
be refreshed from their runtime owners and cannot be inferred from a reusable
descriptor.

## Composition Rule

An `agent-loop/v2` unit declares its own requirements, public ports, finite
`localWorkflow`, reusable Agent Profile and Architecture refs, exact Gate
bindings, recovery budget, and completion policy. Agent Profile responsibility
is owned in the Profile descriptor; no central role catalog or profile
registration is required. The Loop narrows that Profile to a local
`agentBindings[].responsibility` and `nonAuthority` boundary.

```text
Loop-owned functional requirement
  -> public input/output ports
  -> finite localWorkflow
  -> native Agent Profile + Architecture refs
  -> exact Gate bindings
  -> typed completion or unresolved disposition
```

Use
[Workflow, Loop, And Agent Responsibility Governance](../loop-architecture/spec/workflow-loop-agent-responsibility-governance.md)
for semantic decision order. Runtime assignments, concrete capabilities,
approvals, evidence, and settlement remain outside reusable source. A valid
Loop descriptor grants none of them.

When no reusable Loop covers a task-specific topology, a bounded runtime
blueprint may be emitted under `.collab/artifacts/**`. Promotion into
`artifacts/agent-loop/**` is a separate source lifecycle decision.

## Work-Item Binding Rule

Reusable contracts, schemas, policies, vocabularies, and Loop descriptors must
not select a concrete plan, phase revision, commit, repository issue, person,
or runtime evidence locator. Those values are bindings of one work item.

- `examples/` demonstrates a reusable shape and may contain clearly fictional
  or historical bindings; it has no authority effect.
- `records/<work-item>/` preserves an exceptional tracked work-item corpus when
  its deterministic checker or migration evidence must remain reviewable. The
  directory name and contract must identify it as a record, and no other Loop
  may consume it as reusable policy.
- `.collab/artifacts/<work>/<run>/` owns newly produced immutable execution,
  validation, handoff, settlement, and review evidence.
- `.collab/memory/**` owns mutable assignment, current state, approvals, and
  runtime handles.

When a tracked record reveals a reusable invariant, extract only that invariant
into the owning Loop's contract, schema, policy, Gate, Agent profile, Knowledge,
or Skill. Do not promote the record itself or create a catalog for it.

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
Loop records selected knowledge refs, revisions, exclusions, unknowns, and
freshness in its own context-facing requirement or port.

Retrieval remains read-only. A loop cannot turn a knowledge claim into scope,
assignment, decision acceptance, tool authority, or publication authority. If
execution reveals a durable gap, propose a knowledge change set and use the
separate validation/target-claim/publication flow.

## Domains And Formats

- [work](./work/README.md): Loops that realize a requested outcome and settle
  the resulting work boundary.
- [meta](./meta/README.md): Loops that route, supervise, review, evaluate, or
  reconcile another Loop without acquiring its authority.
- [improvement](./improvement/README.md): Loops that assess and change reusable
  capability from exact observations and separate lifecycle decisions.
- [observation](./observation/README.md): runtime and settlement observation,
  evidence retention, and reconciliation Loops.
- [assessment](./assessment/README.md): exact-subject review, evaluation,
  calibration, and Gate assessment Loops.
- [management](./management/README.md): cross-Loop policy applicability,
  control-strength, exception, drift, and governance-baseline Loops.
- [inspection](./inspection/README.md): exact-target, read-only conformance and
  limitation-reporting Loops that do not repair or accept the target.
- [execution-preparation](./execution-preparation/README.md): native
  context, working-memory, tool-capability, and prompt-assistance preparation
  Loops.
- [spec](./spec/README.md): canonical Loop-owned requirement, port, lifecycle,
  role-binding, Gate-binding, and settlement format.
- [evidence-validation-reuse](./evidence-validation-reuse/evidence-validation-reuse-governance-structure.md):
  prepares shared evidence baselines, per-run deltas, role-scoped views,
  validation impact graphs, and fail-closed reuse from exact passing receipts.
- [design](./design/README.md): design-source, design-editor and visual-parity
  contexts.
- [document](./document/README.md): plan and document operation contexts.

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
