# Worktree Request Coordination Contract

## Purpose

This contract governs a request that enters a worktree while one or more user
sessions can observe or mutate that checkout. It composes current work-session,
shared-worktree, active-work impact, objective-change, plan-readiness and
worktree-lifecycle contracts into one report-only admission decision.

It prevents terminal count, conversational context or filesystem access from
being mistaken for ownership. It does not send prompts, pause agents, create a
worktree, edit a plan, transfer a claim or mutate Git.

## Operating Invariants

1. The physical running checkout may host multiple conflict-free scoped writers
   through enforced `shared_disjoint_writers`, or private candidate deltas
   through `shared_candidate_writers`. Direct unclaimed mutation is denied and
   one integration owner retains final fan-in.
2. Every request is a versioned intent advertisement bound to originator,
   monotonic sequence, propagation path, objective/plan revision, Git target,
   governing contracts and canonical session set.
3. Received intent, selected intent, outbound assignments, private candidates,
   intended transaction, running checkout and operational evidence are
   separate states.
4. Conflict is evaluated across read/write path ancestry, semantic domains,
   mutable resources, generated outputs, contracts and objectives. Disjoint
   output paths do not prove independence.
5. A dedicated-loop worktree also binds the current loop objective and
   revision. Unknown or material objective impact is settled before dispatch.
6. A model may classify impact, but only a referenced prompt-engineering
   contract, evidence refs and a human decision can support a material goal
   change. Prompt bodies and private reasoning are not packet fields.
7. A write request without conflict still needs an accepted plan binding and
   either an enforced atomic scope claim, private candidate, or write-broker
   capability. A clean Git merge is not equivalent-rebase proof.
8. Replacements and withdrawals supersede old assignments explicitly. A stale
   sequence or propagation loop is rejected before prompt delivery.
9. Checker output is advice. Existing capability owners perform checkpoint,
   claim transfer, worktree creation, plan mutation, Task redistribution and
   objective propagation.
10. Git index/ref operations are serialized under one effect owner at a time;
    promotion of composed candidates remains with one integration owner.
    Candidate-local generation is allowed only when all producer inputs and
    output groups are contained and declared.
11. Completion requires selected intent, current assignments, promoted state
    and operational evidence to converge; worker completion, delivery, commit
    or passing tests alone is insufficient.
12. Dependency, conflict, propagation, causal, capability, provenance and state
    graphs are separate revision-bound projections. Their algorithms produce
    decision evidence only and never mutate canonical records or authority.

## Canonical Packet

The record kind is `worktree-request-coordination/v1`. Its canonical digest is
the SHA-256 digest of normalized request, control-plane, baseline, workflow,
sessions, proposed work, parallel-write policy and safety objects. The session-
set digest sorts sessions and every read/write path, domain, and
mutable-resource claim; the policy separately binds serialized command classes.

The control-plane object records current node, originator, intent identity,
sequence, prior selected sequence, propagation path, candidate mode/base/delta,
withdrawal and replay cursor. Sessions and proposed work declare read as well
as write footprints. The parallel policy retains capacity, integration owner,
enforcement and running-datastore command boundaries. The packet contains
normalized refs, revisions, commits, digests, enums and timestamps only. It
must not contain raw prompts, transcripts, model reasoning, secrets,
environment dumps or runtime-private handles.

## Conflict Classes

| Class              | Signal                                                           | Required treatment                      |
| ------------------ | ---------------------------------------------------------------- | --------------------------------------- |
| write/write        | equal or ancestor/descendant candidate write paths               | serialize, replan or isolate candidate  |
| read/write         | one candidate writes a path/domain another candidate read        | rebase equivalence check or replan      |
| semantic           | shared schema, API, registry, plan or validation dependency      | order, compose or isolate candidate     |
| mutable resource   | shared database, generated output, port, cache or external lease | serialize or allocate separately        |
| ownership          | untracked or ownerless active writer                             | resolve owner before mutation           |
| intent freshness   | non-increasing sequence, stale selected/base revision            | reject or rebuild candidate             |
| propagation loop   | current coordinator already occurs in visited path               | reject advertisement                    |
| candidate boundary | parallel writer uses direct checkout without an enforced scoped claim, or uses an unproven broker | require scoped admission, private candidate or isolation |
| dirty attribution  | running dirty path has no known origin/candidate                 | freeze promotion and preserve files     |
| global command     | candidate writer can stage, change refs or mutate running state  | enforce boundary or serialize           |
| capacity           | writer count or review/integration queue exceeds declared limit  | apply backpressure                      |
| target             | expected and observed target differ                              | rebuild the baseline                    |
| objective          | request changes scope, dependency, acceptance or final objective | fresh human goal decision               |
| safety             | capability-owner blocker                                         | stop; ordinary approval cannot override |

## Graph-Derived Coordination

The evaluator derives a bounded conflict graph from the sealed packet. Nodes
are active writer candidates plus the incoming writer request. Edges retain
canonical endpoint order and every direct path/domain/resource conflict kind.
It then computes:

- undirected connected components for complete coordination/replan groups;
- deterministic DSATUR-style color classes;
- capacity-bounded candidate-wave proposals; and
- the algorithm/revision and report-only authority boundary.

A component includes transitively connected candidates even when its endpoints
do not directly conflict. Per-session dispositions must preserve and fence the
whole affected component when the selected base or plan is invalidated.

Candidate waves prove only that no declared conflict edge occurs within each
proposed wave. They do not prove complete read sets, current ownership, plan
readiness, candidate capability or execution admission. The current decision
precedence remains authoritative over the proposal.

Dependency/critical-path, capability matching, causal snapshot and provenance
analysis use the separate
[Work Coordination Graph Contract](../issue-worktree-orchestration/work-coordination-graph-contract.md). The
request evaluator must not infer those graphs from conflict edges.

## Decision Precedence

The report-only evaluator applies this order:

1. `block_safety` for a safety blocker;
2. `require_revalidation` for packet, session-set or target drift;
3. `block_propagation_loop` when the advertisement returned through the current
   coordinator;
4. `reject_stale_intent` when its sequence is not newer than the selected
   sequence;
5. `record_intent_withdrawal` for a current, valid withdrawal;
6. `require_owner_resolution` for an unresolved active candidate owner;
7. `require_goal_decision` for an unknown or unapproved material impact on a
   dedicated loop objective;
8. `hold_current_plan` for a fresh defer or reject decision;
9. `require_rebase_or_replan` for read/write or stale-base conflicts;
10. `require_replan_and_redistribution` for write/write, semantic or resource
    conflicts;
11. `require_candidate_isolation` when a parallel writer lacks a private
    candidate or enforced broker;
12. `block_unattributed_mutation` when running state has unknown origin;
13. `require_backpressure` when candidate or fan-in capacity is
    exceeded;
14. `allow_read_only` for a read-only request beside valid selected state;
15. `append_successor_plan` for successor-only work;
16. `require_plan_binding` when the write plan is absent or incomplete;
17. `allow_shared_scoped_execution` for conflict-free direct mutation with
    enforced atomic scope claims and serialized shared command classes;
18. `allow_shared_candidate_preparation` for a conflict-free private candidate
    or enforced broker over the current selected base;
19. `allow_serialized_execution` when no parallel candidate is active and all
    bindings are
    current.

`allow_*` does not bypass plan readiness or execution admission. A required
action decision remains closed until its owning contract emits the necessary
receipt.

## Dedicated Loop Objective Review

A dedicated-loop worktree records `loopRef`, `objectiveRef`, objective revision
and objective digest. The incoming request is classified as one of:

- `none` or `supports_current`;
- `successor_only`;
- `scope_change`, `dependency_change`, `acceptance_change` or
  `objective_replacement`;
- `unknown`.

Material classes require a human decision bound to the coordination packet,
request, objective, target HEAD and session-set digests. After approval, the
coordinator uses Active Work Change Impact Review, revises the selected plan,
then delivers the accepted revision through the Work Objective Change
Contract. Delivery, owner acknowledgement, plan acceptance and Task mutation
remain distinct receipts.

## Plan And Redistribution Route

When a conflict or stale advertisement exists:

1. preserve the current writer's contribution and request a safe checkpoint;
2. withdraw or replace the affected outbound assignment revision;
3. fence dependent fan-in and retain the private candidate;
4. identify unaffected candidates and readers;
5. attempt deterministic rebase only when intended delta and acceptance remain
   identical;
6. otherwise revise scope, predecessors, owners and acceptance through the
   selected plan and redistribute or isolate the candidate;
7. renew shared-worktree preflight and plan readiness;
8. propagate the new selected sequence and collect acknowledgements;
9. resume only after candidate, lifecycle and ownership receipts converge.

For unattributed running mutation, freeze promotion, snapshot the manifest and
digest, preserve every file and mark origin unknown. Recovery chooses explicit
attribution, replan, candidate reconstruction or isolation. It never assumes a
protocol withdrawal reversed source or external effects.

The checker emits per-session dispositions but performs none of these effects.

## Shared Candidate Writer Admission

`shared_candidate_writers` allows parallel preparation for one logical
worktree. Admission requires:

- a current selected intent/base and monotonic advertisement sequence;
- no propagation loop and a replayable event cursor;
- one coordinator and one integration owner;
- a `private_overlay` capability or an `enforced_write_broker` with evidence;
- declared candidate read/write paths, semantic dependencies, mutable
  resources and generated producer/output groups;
- no unresolved write/write or read/write conflict edge;
- a complete plan binding and available validation/integration capacity;
- worker denial of running-checkout Git index/ref and integration operations.

`direct_shared_checkout` is never a positive parallel candidate mode. If
private candidate tooling is unavailable, use child worktrees or serialize.
Candidate capacity starts at two for operational learning but is governed by
backpressure rather than correctness.

When a base changes, a consumer may automatically rebase only after deterministic
recomputation proves the normalized intended delta, objective/acceptance
bindings and validation result unchanged. Otherwise it emits a withdrawal,
preserves the old candidate and returns to plan revision/redistribution.

At fan-in, the integration owner freezes candidates, rechecks current read and
write sets, composes one intended transaction, validates, atomically promotes
the physical checkout, records operational evidence and reconciles until
converged. Worker completion is only a candidate checkpoint.

## User Interface Projection

A human view should lead with one canonical intent/control-plane card, not a
list of terminal transcripts. It displays:

- current objective and plan revision;
- target worktree, branch/HEAD freshness and dirty-state class;
- received and selected intent revisions, originator, sequence, replacement or
  withdrawal and propagation path;
- coordinator, integration owner, candidate capacity, current candidates and
  read/write/domain/resource footprint;
- candidate, intended, running and operational-state deltas;
- per-recipient delivery/candidate/apply acknowledgements and convergence;
- conflict-component membership and advisory candidate waves with graph
  revision/capacity;
- incoming request relation to the objective;
- conflict class, decision, next authority and blocked successor;
- event timeline for request, checkpoint, approval, propagation and settlement.

Terminal, chat and worker panels are drill-down evidence. They are not the
status or ownership authority. Every positive action is suppressed when the
baseline is stale or ownership is unknown.

## Prompt Delivery Boundary

Prompt delivery uses an instruction reference and digest, origin session,
intent id/sequence, propagation path, objective/plan revision, target/base,
candidate mode, read/write footprint, denied running commands and expiry.
Transport delivery, candidate acknowledgement, application and convergence are
separate. Material reusable prompt
design must reference the prompt-engineering contract package. Raw request
prose may remain in the authorized runtime transport, but it is excluded from
this tracked packet and generated views.

## External Tool And Session Event Boundary

This contract owns provider-neutral request, intent, conflict and convergence
semantics. It does not own a provider's command syntax, terminal discovery,
authentication, retry procedure or mutable runtime handles. Those details stay
in the selected adapter and its version-matched owner guide. A material use is
represented by an
[`external-tool-operation-binding/v1`](../../execution-preparation/tool-capability-resolution/tool-adapter/contract.md) ref and
a separate local execution envelope.

A message visible to every terminal or chat in a worktree is an ambient
observation. It cannot:

- select or replace the receiving session's intent;
- bind that session to the observed assignment or attempt;
- trigger ownership discovery, coordinator election or context convergence;
- acknowledge completion, transfer a claim or admit a physical checkout write;
- cause the receiver to inspect a mutable checkout as an acceptance subject.

An actionable instruction binds exactly one session, assignment and attempt,
plus its instruction ref and digest. A lifecycle signal additionally binds the
exact run and canonical run consumer and requires acknowledgement through that
consumer. A recipient whose tuple does not match ignores the event and
preserves its current assignment.

The provider adapter maps normalized events onto its public surface, but it
must not infer a task, owner or write permission from shared worktree identity,
terminal presence, message visibility or worker completion. Ownership effects,
source effects and write-baton transitions remain separately admitted and
separately receipted.

## Report-Only Boundary And Promotion

The initial implementation may validate a packet and simulate a route. It
cannot perform runtime or source effects, so an
`allow_shared_candidate_preparation` result is not executable authority by
itself. Promotion requires separately reviewed private overlay or write-broker,
read-set collection, event replay/acknowledgement, deterministic equivalence
comparison, atomic candidate promotion and operational reconciliation
capabilities; fixtures for write/write, read/write, propagation-loop, stale
sequence, replacement, withdrawal, target, objective, capacity, conflict
component, wave and safety cases; shadow runs; no known conflict false negative;
rollback/recovery paths; and explicit governance acceptance.

## Relationships

- [Work Coordination Graph Contract](../issue-worktree-orchestration/work-coordination-graph-contract.md)
- [Work Coordination Graph Algorithms](../../../knowledge/sources/work-coordination-graph-algorithms.md)
