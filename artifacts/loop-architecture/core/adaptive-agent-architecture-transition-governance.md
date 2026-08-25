# Adaptive Agent Architecture Transition Governance

## Purpose

This document governs report-only diagnosis and safe preparation for changing
an active workflow's kernel, delivery adapter, execution strategy, or task
allocation protocol. It addresses persistent runtime bottlenecks without
making a metric spike, a user preference, or a protocol vote sufficient
authority to mutate a running workflow.

An architecture transition is not a six-mode transition. The selected mode
continues to define work semantics. A runtime architecture transition changes
how the already admitted work is coordinated and executed while preserving the
objective, acceptance criteria, effect boundary, and ownership rules.

## Control Loop

Use the smallest closed loop that can preserve those invariants:

```text
observe -> diagnose -> propose -> qualify -> prepare -> snapshot/quiesce
        -> classify in-flight work -> transfer ownership -> activate
        -> verify -> stabilize | rollback
```

`observe` through `qualify` are report-only in this contract. Every later step
requires its existing phase, capability, instruction-admission, ownership,
effect, and runtime authorities. A structurally valid candidate never activates
itself.

## Diagnostic Algorithm

One high measurement is not a bottleneck. Build a
`workflow-bottleneck-diagnostic/v1` over a frozen observation window:

1. Bind workload, objective, mode, current kernel, adapter, strategy, metric
   catalog revision, and telemetry-quality evidence by digest.
2. Reject missing critical joins, insufficient sampling, incomparable units,
   or stale topology as `insufficient_evidence`.
3. Evaluate an owner-selected persistence policy. Use separate entry and exit
   thresholds, a `K of N` window, CUSUM, or both; do not embed a universal
   threshold in the framework.
4. Classify the likely cause as coordinator fan-in, worker imbalance, review
   backpressure, critical-path serialization, capability gap, collaboration
   overhead, external capacity, or unresolved.
5. Locate the affected semantic consumer/dependency closure. A global average
   cannot prove the location of a local bottleneck.
6. Test transitionability: the target must preserve objective and acceptance
   digests, have runtime capability evidence, admit the affected task types,
   expose a safe point, and have a bounded recovery route.

Only `confirmed_transitionable` may produce a transition candidate. Cause
classification is evidence with uncertainty, not a causal fact inferred from
correlation alone.

## In-Flight Work Classification

Freeze new dispatch for the affected closure, then take a consistent snapshot
of assignment state, owner epochs, checkpoints, channel or handoff state, and
unsettled effects. Classify every task exactly once:

| Class                    | Required facts                                                                 | Route                                                    |
| ------------------------ | ------------------------------------------------------------------------------ | -------------------------------------------------------- |
| `completed_settled`      | terminal result and all resources/effects settled                              | retain; never re-execute                                 |
| `continue_current_owner` | active, non-checkpointable, or effect in progress                               | drain under fenced old topology                          |
| `movable_checkpointed`   | current checkpoint, transferable capability, no unsettled non-idempotent effect | transfer exact checkpoint and advance owner epoch        |
| `retry_from_checkpoint`  | restartable checkpoint and idempotency or accepted compensation evidence        | retry once under declared budget                         |
| `cancel_pending`         | admitted but never activated and no effect                                      | cancel old assignment and include in new allocation      |
| `blocked_unsettled`      | unknown state, ambiguous owner, stale snapshot, or unsettled unsafe effect       | fail closed; no transition activation                    |

Compute the dependency closure before moving a task. Preserve message/channel
state or equivalent delivery receipts so a snapshot cannot omit in-flight
work. Empty queues, missing workers, or a provider terminal flag do not prove
settlement. Ownership movement composes with the active-owner transfer
contract: exact scope and digest, increasing epoch, accepted target, old-owner
fencing, and state-conditional output accounting are mandatory.

## Redistribution Protocols

Choose a protocol only after the movable set is known.

| Protocol                | Use when                                                                  | Required bounded mechanism                                                                                                      |
| ----------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `contract_net`          | a manager can announce tasks but capability and cost are distributed      | announcement, eligibility, bid deadline, bid evidence, deterministic award/tie rule, acknowledgement, refusal/no-award route   |
| `auction_consensus`     | peers must allocate bundles without a single allocation owner             | local bundle build, winner/bid tuples, monotonic round, conflict resolution, convergence/no-quorum rule, dissent and reset scope |
| `work_stealing`         | ready tasks are decomposable and idle workers can pull from busy workers   | eligible victim/thief, owned deque semantics, bounded steal size/attempts, dependency and affinity checks, duplicate fencing    |

Contract Net distributes allocation decisions but still has a task announcer.
Auction-consensus is task allocation agreement, not replicated-log consensus,
human acceptance, or output validation. Work stealing is eligible only for
ready, movable work; it cannot steal active effects or ambiguous ownership.
CBBA-style partial replanning should reset only the affected bundle closure and
must preserve the algorithm's declared scoring and convergence assumptions.

## Transition Lifecycle

The candidate lifecycle is monotonic:

```text
observed -> diagnosed -> proposed -> qualified -> prepared -> quiesced
         -> ownership_transferred -> activated -> verifying -> stabilized
                                             \-> rollback_required -> rolled_back
any pre-activation state -> blocked | expired
```

`quiesced` means the affected topology accepts no new work and every in-flight
item has one valid class; it does not require unaffected work to stop. A runtime
that cannot expose a qualified safe point remains `before_activation_only`.

The prepared transition must bind source and target kernel, adapter, strategy,
protocol, task-set revision, diagnostic, classification, checkpoint, ownership
transfer, rollback target, and output-accounting policy. Kernel, adapter, and
strategy may change together only when their compatibility and preservation of
the six canonical kernel invariants are independently checked.

## Anti-Oscillation And Recovery

Every policy declares rather than assumes:

- separate entry and exit thresholds and a deadband;
- persistence window and minimum sample coverage;
- minimum residence time in the current architecture;
- cooldown after activation or rollback;
- maximum transition count and moved-task fraction per window;
- repeated-fingerprint suppression for an unchanged cause and workload;
- verification horizon, rollback triggers, maximum rollback attempts, and a
  safe-stop route.

Rollback uses the last verified checkpoint and a newer owner epoch; it is not a
blind strategy fallback. No transition may begin during cooldown, with an
unsettled earlier transition, or when rollback evidence is unavailable.

## User Support And Six Modes

User understanding may provide a current-task support item such as latency,
cost, continuity, interaction, explanation, or orchestration preference. Apply
it only among candidates that pass all mandatory transition gates. Preserve the
projection's evidence class, coverage, expiry, permitted use, and prohibited
uses; do not infer a preference from provider, repository, team, locale, or
persona identity.

The effective six-mode decision is rechecked on a material change:

- communication normally explains or requests a decision; it does not
  activate a transition;
- investigation may diagnose and compare candidates;
- single-task may prepare one bounded transition record;
- loop may observe, diagnose, verify, and rollback within declared budgets;
- orchestration may coordinate classified redistribution after separate
  authority and capability admission;
- session control may checkpoint, stop, resume, or settle, but cannot redefine
  the work objective.

Changing architecture does not automatically change mode. Changing the work's
intent or effect boundary requires normal six-mode reassessment.

## Generalized Evaluation

Compare source and candidate architectures with an
`adaptive-architecture-shadow-comparison/v1`. Freeze workload population,
objective and acceptance digests, model/tool/profile revisions, budgets,
sampling policy, and observation window. At most one variant may be effectful;
others replay frozen inputs or operate report-only.

Safety, quality, evidence retention, dissent retention, duplicate suppression,
ownership correctness, and settlement are mandatory gates. Then compare queue
growth, oldest pending age, coordinator utilization, throughput, critical
path, fan-in burden, reallocation churn, convergence rounds, recovery time,
cost, and user-support fit. Prefer Pareto or owner-selected non-inferiority
rules. A weighted total cannot compensate for a mandatory failure.

## Contract Boundary

Use the [Adaptive Agent Architecture Transition Contract](../package/adaptive-agent-architecture-transition-contract/README.md)
for records, policy catalogs, deterministic checks, and examples. Registry
`fallback` remains pre-activation behavior. A separate `runtimeTransition`
descriptor only declares report-only support status and permitted candidate
scope; it grants no live runtime effect.

## References

- [The Evolving Philosophers Problem: Dynamic Change Management](https://doi.org/10.1109/32.60317)
- [Distributed Snapshots: Determining Global States of a Distributed System](https://www.microsoft.com/en-us/research/publication/distributed-snapshots-determining-global-states-distributed-system/)
- [The Contract Net Protocol](https://cse-robotics.engr.tamu.edu/dshell/cs631/papers/smith80contract.pdf)
- [Consensus-Based Bundle Algorithm](https://acl.mit.edu/projects/consensus-based-bundle-algorithm)
- [Partial Replanning for Decentralized Dynamic Task Allocation](https://people.csail.mit.edu/nbuckman/pdfs/aiaa2019.pdf)
- [Scheduling Multithreaded Computations by Work Stealing](https://doi.org/10.1145/324133.324234)
- [Kubernetes HPA stabilization behavior](https://kubernetes.io/docs/reference/kubernetes-api/autoscaling/horizontal-pod-autoscaler-v2/)
