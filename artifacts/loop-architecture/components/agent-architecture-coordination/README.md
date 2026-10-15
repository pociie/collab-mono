# Agent Architecture Coordination

## Responsibility

Apply the selected coordination policy to an injected reusable Agent
Architecture and, when the topology requires it, an Agent Swarm descriptor.
Resolve a finite pattern-specific operation plan, preserve attributable
outcomes, resolve a bounded agreement round, and decide whether the
coordination snapshot is closed.

Closure is evaluated only after the selected Workflow pattern, its coordination
policy, and the Agent Architecture form one exact compatible binding. An
`architecture_and_swarm` binding additionally requires exact Swarm
compatibility; an `architecture_only` binding carries null Swarm identity and
empty Swarm compatibility lists. Agreement or participant settlement cannot
repair a mismatched topology.

The coordination planner also consumes the exact Workflow qualification
decision. A digest-bound, independently validated run-private candidate may
replace a missing raw activation signal during pre-operation qualification,
but it cannot replace coordination-policy, topology, role, authority, closure,
or settlement validation. This prevents the Workflow and Subject-capability
ports from depending circularly on one another without weakening downstream
coordination checks.

The Component separates five decisions that must not be collapsed:

1. `coordination-plan-resolution` derives communication waves and role turns;
2. `human-communication-projection` turns one exact role-to-role intent into a
   complete-sentence narrative and parallel plain-text, Markdown, and semantic
   HTML views while preserving evidence-bound lifecycle observations;
3. `swarm-agreement-resolution` consumes the selected Swarm pattern's
   participant, threshold, veto, abstention, evidence, dissent, and timeout
   declaration; and
4. `swarm-operation-evidence-resolution` proves that selected expert roles were
   bound to acknowledged runtime subjects and produced content-bound artifacts,
   validation, fan-in communication, aggregation, and settlement evidence; and
5. `coordination-closure` checks delivery, terminal packets, and settlement.

Agreement can make an output eligible for aggregation. It does not establish
semantic truth, output acceptance, ownership transfer, replicated-log
consensus, or effect authority.

Selection is likewise not operation. An Architecture or Swarm descriptor,
coordination plan, worker count, or message trace cannot satisfy orchestration
completion without the `agent-swarm-operation-receipt/v1` emitted from actual
member, contribution, artifact, validation, communication, aggregation, and
settlement evidence.

Human communication projection is likewise not transport. It can be rendered,
read, or copied without an orchestration product. A runtime adapter may deliver
the projection and return opaque evidence refs, but provider commands, session
handles, terminal identifiers, and delivery APIs never enter the common
contract. Delivery, receiver acknowledgement, semantic alignment, application,
verification, acceptance, ownership transfer, and settlement remain separate.
See [the communication projection contract](./communication-projection-contract.md).

## Owned Capability

- `component.json`: pattern, architecture, optional Swarm, algorithm, and evidence ports;
- `patterns/`: Component-local delivery, agreement, dissent, aggregation, and
  settlement policy variants;
- `compliance/requirements.json`: injection, acknowledgement, dissent,
  aggregation, and settlement constraints;
- `research/coordination-plan-resolution.research.json`: six-pattern operation
  evidence mapped to deterministic planning requirements;
- `algorithms/coordination-plan-resolution/`: provider-neutral planning for
  pipeline, fan-out/fan-in, expert-pool, generator-validator, supervisor, and
  hierarchical-delegation;
- `research/coordination-closure.research.json`: policy and reusable-artifact
  evidence mapped to closure requirements;
- `algorithms/coordination-closure/`: deterministic closure state machine and
  its local verification surface;
- `research/swarm-agreement-resolution.research.json`: agreement, consensus,
  minority-disposition, and authority boundaries mapped to exact cases;
- `algorithms/swarm-agreement-resolution/`: deterministic per-pattern Swarm
  agreement resolution with finite-round hold, revision, replan, and human
  mediation dispositions;
- `research/role-context-projection.research.json`: official and local
  evidence for least-context handoff and provider-boundary requirements; and
- `algorithms/role-context-projection/`: deterministic active-role context,
  explicit Author/Validator/Aggregator/Coordinator semantics, active/omitted-edge
  ledger, dependency-wave turn plan, native per-turn communication obligations,
  bounded aggregation replay, and post-candidate independent validation;
- `research/human-communication-projection.research.json`: official, local
  contract, and sanitized work-history evidence for provider-independent
  communication and observer safety; and
- `algorithms/human-communication-projection/`: deterministic narrative
  validation, plain-text/Markdown/semantic-HTML rendering, lifecycle
  separation, and content-free portable receipts; and
- `algorithms/swarm-operation-evidence-resolution/`: deterministic actual-
  operation verification, contribution artifact ledger, validation/fan-in
  closure, and content-bound Swarm operation receipt.

## Does Not Own

Agent role meaning, Agent Swarm membership, transport delivery, worker state,
semantic interpretation, actor communication authorship, semantic acceptance,
settlement effects, or provider execution.
