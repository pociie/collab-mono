# Agent Workflow Orchestration, Transition, And Reallocation

## Knowledge Identity

- Knowledge ID: `knowledge:source:agent-workflow-orchestration-transition-reallocation`
- Knowledge type: `source-analysis`
- Status: `current`
- Scope: `provider-neutral workflow scheduling, agent coordination, topology transition, and bounded work reallocation`
- Owners: `loop-architecture and agent-operation knowledge owners`
- Tags: `workflow, agent-architecture, agent-swarm, coordination, transition, reallocation, matching, settlement`
- Last reviewed: `2026-08-26`
- Review cadence: `90 days or on Workflow, Agent Architecture, Agent Swarm, A2A, or coordination-policy change`
- Content revision: `agent-workflow-orchestration-transition-reallocation/v1`
- Reuse role: `portable algorithm-design constraints and runtime-adapter boundaries`

## Summary

Keep Workflow dependency, agent communication, operational agreement,
Architecture/Swarm selection, and authority as separate decisions. A Workflow
graph owns declared nodes, typed edges, joins, and convergence. A deterministic
control kernel may compute ready or held nodes from that graph, but it must not
invent edges or treat a provider event as completion. Agent Architecture owns
static roles; Agent Swarm owns bounded dynamic membership and dispatch;
Loop Architecture supplies compatible pattern, coordination, transition, and
reallocation decisions without executing them.

## Scope And Applicability

Use this analysis when implementing deterministic, provider-neutral Loop
Architecture algorithms for coordination planning, Workflow frontier
resolution, compatible topology transition, or bounded work reallocation. It
applies only after the consuming Workflow, Agent Architecture, Agent Swarm, and
coordination policies are resolved by exact revision.

It does not define live transport, provider authentication, capability grants,
work priority, semantic correctness, fairness, acceptance, publication, or
effect authority. Provider observations must be normalized and independently
admitted before these algorithms consume them.

## Source Findings

### Deterministic orchestration and handoff

The [OpenAI Agents SDK orchestration guide](https://openai.github.io/openai-agents-python/multi_agent/)
separates manager-owned agents-as-tools from control-transferring handoffs and
distinguishes model-selected orchestration from code-selected orchestration.
It describes structured output chains, bounded evaluator loops, and parallel
execution only for independent tasks. The
[handoff guide](https://openai.github.io/openai-agents-python/handoffs/) makes a
handoff target explicit and supports a typed handoff input and input filtering.

Local inference: structural selection, ready-node computation, transition
eligibility, and reallocation should be deterministic Python over structured
records. Model reasoning may produce evidence or candidates, but it must not
silently mutate the graph, topology binding, or authority boundary.

### Inspectable Workflow graphs

The [Microsoft Agent Framework Workflow concepts](https://learn.microsoft.com/en-us/agent-framework/concepts/workflows/)
describe explicit graph workflows with typed executors, edges, conditions,
fan-out/fan-in, events, and checkpoints at superstep boundaries. This supports
keeping execution order and join semantics in the Workflow artifact while a
separate algorithm derives the next ready frontier.

Local inference: one orchestration step consumes an immutable Workflow
revision plus node/edge observations and emits a ready frontier, held nodes,
and convergence status. It does not persist runtime state or make a later
superstep ready before all declared predecessors and joins settle.

### Task lifecycle and authority separation

The [A2A Protocol specification](https://a2a-protocol.org/latest/specification)
defines a Task with explicit status and artifacts, supports input-required and
authorization-required states, and states that an authorization-required
transition is not itself authorization. It also separates task discovery,
message exchange, status, artifacts, authentication, and implementation-owned
authorization.

Local inference: unknown, submitted, working, input-required,
authorization-required, failed, canceled, and rejected observations are not
successful predecessor completion. Runtime events wake reconciliation; the
source-managed algorithm consumes normalized observations and grants no
effect.

### Capability solicitation and bounded reassignment

The [FIPA Contract Net specification](https://www.fipa.org/specs/fipa00029/SC00029H.html)
defines one initiator, a task and conditions, proposal/refusal responses, a
reply deadline, explicit proposal acceptance/rejection, and terminal result or
failure. It also notes that cancellation, asynchrony, abnormal termination,
and nested protocols require additional application rules.

Local inference: dynamic specialist selection and reallocation require exact
eligible capabilities, finite capacity, explicit rejected candidates, and a
deadline/failure disposition. A proposal or algorithmic match remains a
candidate until the existing assignment and effect owners activate it.

### Matching and work stealing limits

Hopcroft and Karp's original
[maximum bipartite matching paper](https://epubs.siam.org/doi/10.1137/0202019)
provides a maximum-cardinality method for matching two compatible vertex sets.
Blumofe and Leiserson's
[work-stealing analysis](https://doi.org/10.1145/324133.324234) applies to
well-structured multithreaded computations and derives bounds under those
assumptions.

Local inference: work-item-to-role capability assignment can use deterministic
maximum-cardinality bipartite matching as a report-only coverage mechanism.
Work stealing is not a general authorization model for agent work: it is
inapplicable when ownership, shared writes, reviewer independence, provider
capability, or settlement is unresolved. This repository therefore reallocates
only unstarted or explicitly releasable work, never in-flight owned work.

## Required Engineering Invariants

- The Workflow artifact remains the sole owner of node order, conditions,
  joins, and convergence.
- Pattern, Architecture, Swarm, and coordination policy references must form
  one exact compatible binding before a node becomes activation-eligible.
- Every coordination plan has finite participants, rounds, deadlines or stop
  conditions, one aggregation owner, attributable dissent, and settlement.
- A topology transition is successor-only and requires the prior topology to
  be closed, held, or explicitly retained; it never mutates prior evidence.
- Reallocation considers only pending or releasable items and preserves
  capability, independence, write-conflict, capacity, and owner constraints.
- Maximum matching optimizes coverage, not competence, authority, acceptance,
  priority, fairness, or semantic correctness.
- Unknown delivery, missing acknowledgement, stale revision, input-required,
  authorization-required, and unsettled resources fail closed.
- All decisions remain report-only and contain no prompt body, transcript,
  credential, provider handle, worker identity, or live assignment state.

## Evaluation Guidance

Evaluate each deterministic kernel with exact outputs, repeated execution,
input immutability, permutation-equivalent fixtures, typed invalid inputs, and
counterexamples. Add cases for cycles, stale revisions, missing joins,
pattern-policy mismatch, role loss, capacity exhaustion, shared-writer
conflicts, author-validator collapse, repeated fingerprints, and unresolved
settlement. Runtime promotion additionally requires provider-specific delivery
and settlement observation; source-level tests cannot prove those facts.

## Knowledge Claims

| Claim ID                                        | Kind      | Statement                                                                                                                                                          | Confidence  | Source refs                                                            |
| ----------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------- | ---------------------------------------------------------------------- |
| `claim:orchestration:exact-topology-tuple`      | inference | Workflow-pattern, coordination-policy, Agent Architecture, and Agent Swarm refs must form one exact compatible tuple; parallel allowlists are insufficient.        | high        | `source:openai:orchestration`, `source:local:workflow-spec`            |
| `claim:orchestration:workflow-frontier`         | inference | A deterministic kernel may derive a ready frontier from an immutable Workflow graph but must not add edges, manufacture completion, or activate nodes.             | high        | `source:microsoft:workflow`, `source:local:workflow-spec`              |
| `claim:orchestration:lifecycle-fail-closed`     | inference | Unknown, input-required, authorization-required, failed, canceled, or unsettled observations do not prove successful predecessor completion.                       | high        | `source:a2a:specification`                                             |
| `claim:orchestration:finite-coordination`       | inference | Dynamic coordination requires explicit eligible participants, finite rounds or deadlines, one aggregation owner, attributable outcomes, and terminal disposition.  | high        | `source:fipa:contract-net`, `source:openai:handoffs`                   |
| `claim:orchestration:matching-is-coverage-only` | inference | Deterministic maximum-cardinality matching can optimize capability-compatible coverage but cannot prove competence, correctness, authority, priority, or fairness. | high        | `source:hopcroft-karp:matching`                                        |
| `claim:orchestration:no-inflight-stealing`      | inference | Agent work may be reallocated only while unstarted or explicitly releasable; work-stealing results do not justify taking in-flight owned work.                     | medium-high | `source:blumofe-leiserson:work-stealing`, `source:local:workflow-spec` |

## Sources And Provenance

| Source ID                                | Authority        | Locator                                                                                                              | Revision or observation                     | Supports                                   | Limitations                                                        |
| ---------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------ |
| `source:openai:orchestration`            | primary-external | [OpenAI Agents SDK orchestration](https://openai.github.io/openai-agents-python/multi_agent/)                        | official documentation observed 2026-08-26  | manager, handoff, code/model orchestration | SDK behavior is not repository authority                           |
| `source:openai:handoffs`                 | primary-external | [OpenAI Agents SDK handoffs](https://openai.github.io/openai-agents-python/handoffs/)                                | official documentation observed 2026-08-26  | explicit target and typed handoff input    | provider-specific runtime mechanism                                |
| `source:microsoft:workflow`              | primary-external | [Microsoft Agent Framework Workflow concepts](https://learn.microsoft.com/en-us/agent-framework/concepts/workflows/) | official documentation observed 2026-08-26  | graph, edges, fan-out/fan-in, checkpoints  | framework semantics do not prove local graph correctness           |
| `source:a2a:specification`               | primary-external | [A2A Protocol specification](https://a2a-protocol.org/latest/specification)                                          | current specification observed 2026-08-26   | task states and authorization separation   | protocol status authenticity still requires an adapter             |
| `source:fipa:contract-net`               | primary-external | [FIPA Contract Net interaction protocol](https://www.fipa.org/specs/fipa00029/SC00029H.html)                         | specification observed 2026-08-26           | proposals, deadlines, acceptance, failure  | cancellation and abnormal termination need application rules       |
| `source:hopcroft-karp:matching`          | primary-external | [Maximum bipartite matching](https://epubs.siam.org/doi/10.1137/0202019)                                             | original paper metadata observed 2026-08-26 | maximum-cardinality matching               | cardinality is not authority, quality, priority, or fairness       |
| `source:blumofe-leiserson:work-stealing` | primary-external | [Scheduling multithreaded computations by work stealing](https://doi.org/10.1145/324133.324234)                      | JACM paper observed 2026-08-26              | bounded scheduling assumptions             | computational-task assumptions do not transfer to governed work    |
| `source:local:workflow-spec`             | owner-document   | [Reusable Workflow specification](../../workflows/spec/README.md)                                                    | current repository revision                 | graph and topology-binding ownership       | report-only structure; no provider observation or execution effect |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `Loop Architecture implementation owner against primary documentation, standards, research papers, local ownership contracts, and executable counterexamples`
- Method: `source-to-requirement mapping, authority-boundary review, exact-output evaluation, repeatability, permutation, schema, and negative-case tests`
- Residual uncertainty: `provider delivery fidelity, real workload fairness and latency, live capability, and runtime settlement remain unproven`

## Unknowns And Conflicts

The cited SDKs and protocol specify different runtime layers and do not prove
that one topology is optimal for this repository. The matching and
work-stealing papers model computational scheduling, not human or agent
authority. The local mapping is an architecture inference constrained by the
repository's native Workflow, Agent, Agent Swarm, Gate, and Loop ownership
rules.

## Relationships

- `knowledge:operation:agent-consensus-communication-coordination`
- `knowledge:source:work-coordination-graph-algorithms`
- `knowledge:source:responsibility-domain-tool-boundary-algorithm-evaluation`
- [Loop Architecture artifact composition](../../../docs/architecture/loop-architecture-artifact-composition.md)
- [Reusable Agent Swarm specification](../../agent-swarms/spec/README.md)

## Retrieval Cues

`agent swarm workflow`, `coordination algorithm`, `workflow ready frontier`,
`agent architecture transition`, `work redistribution`, `maximum matching`,
`authorization-required`, `contract net`, `work stealing limitation`.

## Invalidation And Refresh

Refresh when the Workflow or Agent Swarm schemas, coordination pattern set,
A2A task states, cited SDK orchestration semantics, matching constraints, or
runtime promotion criteria change. On stale or conflicting sources, retain the
last accepted revision and mark dependent algorithm research unresolved.

## Non-Authority Boundary

This analysis cannot select or dispatch an Agent, activate a Swarm, mutate a
Workflow, release or reassign work, authorize a provider, accept an output,
publish knowledge, or settle a runtime resource.

## Change History

- 2026-08-26: Added source-grounded coordination, Workflow frontier, compatible
  topology transition, and bounded work-reallocation constraints with explicit
  runtime and authority limitations.
