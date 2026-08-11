# Distributed Work Coordination Governance

## Purpose

This governance connects a durable work-item graph to isolated execution lanes,
objective-change propagation, semantic integration, and one reviewable pull
request. It extends Active Work Change Impact Review: that review decides what
is affected, while this governance defines how an accepted revision reaches
the affected owners and how the coordinator proves convergence.

The common contract is provider-neutral. GitHub, Orca, Git, messaging systems,
and model providers are adapters; none is the architecture's source of truth
for every axis.

## Four Authority Axes

| Axis            | Canonical responsibility                                | Example adapter        |
| --------------- | ------------------------------------------------------- | ---------------------- |
| durable intent  | work item, priority, dependency, acceptance, decisions  | GitHub issue           |
| live execution  | Run, Task, Dispatch, worker, gate, delivery receipt     | Orca                   |
| contribution    | commit, tree, branch, worktree, semantic reconciliation | Git                    |
| external effect | runtime, schema, provider, public contract, deployment  | owning product adapter |

An identifier or status from one axis is evidence for reconciliation, not a
write capability over another axis. Closing an issue does not stop a worker;
sending a message does not revise a plan; completing a Task does not integrate
a commit; merging a PR does not activate a runtime effect.

## Priority-To-Delivery Flow

1. Snapshot open work items and normalize parent, dependency, blocker,
   authority, effect, write-path, conflict-domain, and evidence fields.
2. Rank only `ready` items. Preserve the priority reason and the snapshot
   digest; do not derive readiness from labels or list order alone.
3. Select a concurrency budget bounded by independent ownership, integration
   capacity, validation capacity, and available isolated worktrees. Review
   capacity is the upper bound even when more workers are available.
4. Create one bounded objective and versioned plan. Each executable slice names
   dependencies, owner, exact write scope, semantic conflict domains,
   acceptance, validation, checkpoint, and fan-in disposition.
5. Run shared-worktree preflight. Source writers use isolated child worktrees;
   review-only workers may share a clean read surface when ownership permits.
6. Bind Tasks and Dispatch attempts to the objective and plan revision. Runtime
   bindings are discovered evidence and never committed into reusable profiles.
7. Integrate by accepted intent and invariants. A patch conflict or an already
   stronger target implementation still requires an explicit contribution
   disposition and invariant-to-target evidence.
8. Validate the clean integration candidate, publish one branch, and create or
   update one PR against the declared target.
9. Reconcile the PR, contribution, runtime, and work-item states separately.

## Objective Revision And A2A Propagation

An objective revision is material when scope, owner, dependency, acceptance,
governing contract, contribution validity, safety, or external-effect authority
changes. The coordinator must first run Active Work Change Impact Review and
obtain any required human decision. It then emits a
`work-objective-change/v1` envelope for each affected assignment.

Delivery is at-least-once and idempotent by `messageId`, `objectiveRef`, and
`nextRevision`. Every required recipient records a delivery receipt and an
acknowledgement with exactly one disposition:

- `continue`: the accepted assignment is unchanged;
- `checkpoint_and_replan`: preserve work, then accept a new binding;
- `fence_and_revalidate`: output may remain useful but cannot enable fan-in;
- `supersede`: preserve provenance and stop successor enablement;
- `reject_stale`: the message targets an older or unrelated binding;
- `escalate`: authority, safety, ownership, or intent remains unresolved.

Acknowledgement means the recipient observed and classified the revision. It
does not approve the revision, transfer ownership, change the Task graph, or
grant a write capability. Only the declared plan-revision owner can publish the
new plan; only the runtime owner can mutate Tasks and Dispatches; only the
source owner can change a worktree; only a human or existing gate can grant the
declared approval.

Fan-in remains fenced while any required recipient is missing, stale, unknown,
or bound to the previous revision. Duplicate messages must return the prior
receipt without replaying effects. A later revision supersedes an earlier
undelivered message but does not erase its audit record.

## Architecture-Specific Propagation

| Pattern                 | Propagation and convergence rule                                                                                  |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------- |
| pipeline                | Notify from the earliest invalidated stage; fence downstream stages; resume from that stage after revalidation.   |
| fan-out/fan-in          | Notify affected branches in parallel; fan-in waits for every required acknowledgement and selected replan result. |
| expert pool             | Router sends only to affected expertise lanes; route selection and fallback remain router-owned.                  |
| generator-validator     | Fence the candidate when its rubric, input, or contract changes; validator acceptance must be renewed.            |
| supervisor              | Supervisor revises the dynamic Task set; workers report impact but cannot mutate peers.                           |
| hierarchical delegation | Propagate down the authority chain and aggregate acknowledgement, dissent, and unresolved ownership upward.       |
| local coordinator       | Record direct local action and receipt; do not manufacture an A2A hop when no distinct agent boundary exists.     |

Cross-Run or cross-host delivery must preserve the same envelope and authority
rules. Transport capability discovery may choose a direct message, orchestrator
mailbox, durable queue, or manual handoff. If delivery cannot be proven, the
affected lane is `delivery_unknown` and remains fenced.

## Operational Guardrails

- One integration owner owns the plan fan-in and PR branch.
- One writer owns a path at a time. Semantic conflict domains require explicit
  coordination even when paths do not overlap.
- A worker may propose a plan delta only for its lane. Peer mutation and global
  approval are forbidden.
- Never treat terminal count, retained metadata, issue assignment, or branch
  existence as proof of active ownership.
- Do not send raw prompts, private reasoning, secrets, terminal transcripts, or
  unrestricted repository state in an objective-change envelope.
- Unknown recipient, missing current binding, stale revision, changed target
  HEAD, or changed governing digest fails closed for dependent dispatch.
- Requirement-driven checkpoint, supersession, or revalidation is not a worker
  failure and does not consume a correction retry budget.
- Concurrency may increase only when integration and validation queues remain
  within their declared budgets.

## Harness Feedback

The coordinator records delivery latency, missing and duplicate receipts,
stale-revision rejection, replan amplification, cross-lane contradiction,
integration wait, validation backlog, and semantic-reconciliation disposition.
Cross-loop reporting maps these facts to the
[Operational Observability Contract](../package/operational-observability-contract/README.md),
including objective-change delivery, acknowledgement, convergence, stale
revision, review queue, fan-in wait, validation coverage, and integration
metrics. Source completeness and join coverage travel with every comparison;
the metric remains advisory.
Repeated confusion must move into a checker, hook, adapter, or scoped reference
instead of expanding root context files.

This follows the practical guidance in Addy Osmani's writing on
[scoped AGENTS.md context](https://addyosmani.com/blog/agents-md/),
[agentic autonomy and isolated worktrees](https://addyosmani.com/blog/agentic-autonomy-levels/),
[review capacity as the parallelism bottleneck](https://addyosmani.com/blog/cognitive-parallel-agents/),
and [bounded specifications and validation gates](https://addyosmani.com/blog/good-spec/).
