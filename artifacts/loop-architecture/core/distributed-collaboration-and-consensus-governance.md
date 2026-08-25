# Distributed Collaboration And Consensus Governance

## Purpose

This document governs bounded agent deliberation, peer ownership transfer,
synthesis-owner recovery, and future distributed-control strategies without
turning every coordination problem into one ambiguous `consensus` mechanism.
It extends the canonical workflow kernels; it does not add a seventh kernel.

## Separate Meanings

| Meaning                      | Question                                        | Mechanism family                                   | Must not imply                |
| ---------------------------- | ----------------------------------------------- | -------------------------------------------------- | ----------------------------- |
| `decision_aggregation`       | How are independent results combined?           | synthesis, vote, quorum, veto                      | ownership or acceptance       |
| `collaborative_deliberation` | Who may speak, rebut, stop, and dissent?        | moderated rounds or bounded consultation           | source-write authority        |
| `ownership_transfer`         | Who is the active owner of an exact scope?      | accepted handoff plus claim/lease transition       | result validity               |
| `leader_election`            | Which eligible owner may resume after failure?  | manual selection or provider-backed lease/election | human or integration approval |
| `state_machine_replication`  | How do replicas retain one durable control log? | consensus-backed replicated state machine          | agent opinion agreement       |
| `human_acceptance`           | Who accepts residual risk or product direction? | existing human/acceptance authority                | automatic majority rule       |

No relation in the table is inferential. A delivered message is not an owner
transfer; an elected synthesis owner is not an acceptance owner; a debate
majority is not a replicated-state commit.

## Composition Layers

Compose the smallest sufficient layers in this order:

```text
canonical workflow kernel
  + optional collaboration protocol
  + ownership and continuity contract
  + provider-neutral execution strategy
  + observation and comparison contract
```

Use a collaboration protocol when the dependency topology remains a canonical
kernel but speaker, round, rebuttal, quorum, termination, or dissent behavior
needs a reusable contract. Use an ownership contract for exclusive mutation.
Use an execution strategy for provider or transport mechanics. Introduce a new
kernel only when dependency topology, execution-unit accounting, lifecycle,
and responsibility slots cannot be expressed by the closed kernel set.

## Collaboration Protocol Rules

Every moderated or consultative protocol freezes:

- eligible participants and separate moderator, validator, and synthesis roles;
- finite participant, round, turn, and context budgets;
- speaker ordering and missing-speaker behavior;
- claim identity, evidence references, and rebuttal targets;
- explicit quorum, tie, no-new-material, maximum-round, and escalation routes;
- abstention, veto, minority evidence, and unresolved-dissent retention;
- round checkpoint and resume material that excludes prompts, transcripts,
  private reasoning, secrets, credentials, and runtime handles.

An independent one-round panel composes with `fan_out_fan_in`. Iterative
consultation and moderated debate compose with `generator_validator`. The
moderator manages bounded turns; the independent validator owns rubric-based
validation. Neither role receives acceptance or integration authority.

## Active-Owner Transfer

Keep publication, acceptance, and ownership transition as separate facts. An
active-owner transfer binds one exact scope, handoff digest, claim set, source
owner, target owner, increasing epoch, old-lease release, new-lease acquisition,
and fencing token. Activation is invalid until all bindings reconcile.

```text
proposed -> offered -> accepted -> source_fenced -> target_acquired -> activated
                    \-> rejected|expired
accepted|source_fenced|target_acquired -> blocked
```

Lease expiry alone never authorizes stealing. Stale-epoch output is rejected.
A transfer changes only the named active-owner scope; validation, acceptance,
integration, settlement, and human authority remain separately bound.

## Synthesis-Owner Continuity

Checkpoint received and missing child outputs, local synthesis, leaf evidence,
dissent, validation state, claims, causal cursor, owner epoch, and fencing
token. Recovery follows:

```text
healthy -> suspected -> fenced -> checkpoint_verified
        -> successor_selected -> ownership_transferred -> resumed
checkpoint_verified -> no_quorum|blocked
```

Use manual owner transfer first. Provider-backed lease/election is eligible
only with atomic ownership evidence, stable epochs or revisions, stale-owner
fencing, bounded candidate eligibility, fault-injection evidence, and a safe
no-quorum stop. Replicated-log consensus is a separate strategy considered
only when several control-plane replicas must retain one canonical durable log.

## Non-Compensatory Rubric

The rubric has four criterion kinds:

- mandatory: authority separation, bounded topology, typed identities and
  digests, safe abstention/no-quorum, evidence and dissent retention, fencing,
  exact recovery, privacy, and resource settlement;
- qualifying: schema validity, deterministic replay, representative fixtures,
  independent review, provider capability, and workload comparability;
- comparative: coordinator active time, queue depth, root payload, critical
  path, total cost, recovery time, and rework;
- observational: compression, intervention, speaker participation, and failure
  distributions used for later learning.

Mandatory failure or unavailable critical evidence cannot be offset by a
comparative improvement or aggregate score. Promotion requires non-inferior
quality and safety plus an explicit reduction in a selected bottleneck; the
rubric itself has `authorityEffect: none`.

## Shadow Comparison

Compare central fan-in and hierarchical local synthesis only when workload,
acceptance criteria, model/profile/tool revisions, budgets, source population,
and sampling policy are equal. Run one effectful primary at most; a shadow uses
frozen input or report-only replay. Preserve every required leaf output and
dissent before comparing performance.

High compression is not success when required evidence is lost. Prefer a
Pareto or non-inferiority decision: the hierarchy is eligible only when safety
and accepted quality are not worse and coordinator load or root-context burden
is lower. Keep all thresholds owner-selected and revision-bound.

## Observability

Represent one workflow execution as a root trace, local synthesis as child
spans, and handoffs as span links. Keep high-cardinality task, owner, subtree,
handoff, and checkpoint identities in traces or evidence records, not metric
dimensions. Metric catalog entries must not rank individual people or agents.

## Contract And Promotion

Use the [Distributed Collaboration Contract](../package/distributed-collaboration-contract/README.md)
for report-only records and checks. Documentation, examples, and passing
fixtures do not prove a live runtime pilot. Promotion proceeds separately from
structural validation to frozen replay, guarded shadow, fault injection,
independent review, runtime parity, rollback acceptance, and an authorized
activation decision.

Active-workflow topology changes, Contract Net, auction-consensus, work
stealing, in-flight work partitioning, hysteresis, and architecture rollback
are governed by [Adaptive Agent Architecture Transition Governance](./adaptive-agent-architecture-transition-governance.md).
Collaboration agreement alone cannot activate that transition.

## References

- [OpenAI Agents SDK: multi-agent orchestration](https://openai.github.io/openai-agents-python/multi_agent/)
- [OpenAI Agents SDK: handoffs](https://openai.github.io/openai-agents-python/handoffs/)
- [Microsoft AI agent orchestration patterns](https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/ai-agent-design-patterns)
- [Raft consensus paper](https://raft.github.io/raft.pdf)
- [etcd concurrency election API](https://etcd.io/docs/v3.6/dev-guide/api_concurrency_reference_v3/)
- [Kubernetes Leases](https://kubernetes.io/docs/concepts/architecture/leases/)
- [OpenTelemetry traces](https://opentelemetry.io/docs/concepts/signals/traces/)
- [NIST AI Measurement and Evaluation](https://www.nist.gov/ai-measurement-and-evaluation)
