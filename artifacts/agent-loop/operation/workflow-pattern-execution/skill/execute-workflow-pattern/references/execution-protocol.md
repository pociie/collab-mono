# Workflow Pattern Execution Protocol

## Intake And Reassessment

Accept only an already accepted six-mode/pre-route candidate or an
independently validated dynamic-loop blueprint. Bind the exact objective and
phase revision, candidate digest, effective execution envelope, assignments,
outputs, claims, budgets, capability probe, prompt contracts, validation, and
delivery handoff.

Reassess through pre-route resolution when the objective, effect, iteration,
contribution graph, capability, lifecycle readiness, material source conflict,
or session action changes. Do not revise the selected pattern silently.

## Kernel, Strategy, And Responsibility Resolution

Resolve the closed canonical kernel descriptor from the kernel registry. Resolve
its responsibility slots through a registered, dynamic, or third-party profile
without editing the kernel. Resolve a separately namespaced execution strategy
whose surface, supported kernels, capability/evidence schemas, budgets, and
fallback are compatible. Each fallback route names its applicable kernels;
both strategies must support every named kernel, and the per-kernel fallback
graph must be acyclic. A fallback cannot silently serialize or downgrade an
unsupported architecture. Provider or runtime identity is strategy metadata and
must never become a pattern.

Use generic execution units and handoffs in v2. A deterministic local strategy
needs only its local command/output evidence. Subagent and orchestration
receipts are required only when their selected strategy schema requires them.

## Prompt Contract Binding

Only for every materially distinct model-backed consumer or stage:

1. bind one `prompt-engineering-contract/v1` ref and digest;
2. bind one role-scoped Knowledge Projection;
3. start with `direct_zero_shot`;
4. add a method only for named activation evidence and failure classes;
5. cap samples, branches, depth, revisions, tool calls, waits, and retries;
6. keep prompt bodies, private reasoning, transcripts, secrets, mutable runtime
   handles, and absolute local paths out of tracked records.

Reject contract and Knowledge Projection refs expressed as Unix absolute or
home-relative paths, Windows drive or UNC paths, `file:` URIs, or `local:`
schemes. Preserve stable repository-relative and `knowledge:` refs.

## Strategy Capability And Evidence

Before activation, validate capability and execution evidence through the
selected strategy schemas, and retain at least one capability-evidence ref plus
the schema-valid capability payload for a selected strategy. Orca orchestration
uses one `unitReceipts` row per execution unit; each row correlates its exact
unit/owner with distinct Task, Dispatch, worker, terminal, and claim refs plus
Task acknowledgement, output delivery, `worker_done` acceptance, Dispatch
closure, terminal disposition, and claim-disposition receipts. A local
deterministic pipeline requires none of those provider receipts.
`input_accepted` proves transport only when transport is selected.

A failed or unchanged capability fingerprint closes equivalent dispatches for
the current revision. Use the declared coordinator-only or alternate-adapter
fallback only before activation and only when all output and independence
contracts remain intact.

## Pattern Operation

### `pipeline`

- Require at least two ordered stages and acknowledged output-to-input edges.
- Require `terminalOutputRef` to equal the final ordered stage output; bind
  validation and post-validation delivery to that exact terminal output.
- Stop at the earliest invalid stage and preserve the completed prefix.
- Resume from the earliest invalidated stage after input, contract, or
  validation recheck.

### `fan_out_fan_in`

- Freeze one immutable shared input ref and digest for every lane.
- Each lane consumes that shared input directly. Lane-to-lane input edges and
  lane-to-lane handoffs are invalid; each lane hands its declared output
  directly to the single synthesis unit.
- Require at least two distinct bounded lanes, unique Task, Dispatch, worker,
  terminal, owner, output, and claim refs plus a concurrency cap.
- Predeclare the aggregation rule and synthesis owner before activation.
- Bind each lane's `assigneeRef` to a distinct `lane_owner`, and correlate its
  Task, Dispatch, worker, terminal, claims, and lifecycle receipts through that
  lane's single `unitReceipts` row and declared resource-universe rows.
- Account for every lane output as `present` or classify it as `rejected`,
  `deferred`, `blocked`, `failed`, `unresolved`, or `undispatched`; retain
  dissent and missing evidence.
- Require acknowledged lane-to-synthesis handoffs, then bind validation and
  delivery only to the synthesis unit's declared output refs.
- Rerun fan-in after a changed required lane output. Do not relabel partial
  completion as full success.

### `expert_pool`

- Require at least two capability candidates and record why each is selected
  or rejected.
- Execute only the selected specialist path; retain fallback and route-miss
  evidence.
- The sole route execution unit uses `slotId=specialist` and an `assigneeRef`
  from that responsibility binding; the router may select but must not own the
  specialist contribution.
- A specialist label without capability difference is not an expert pool.
- Bind validation and delivery only to the selected specialist unit's declared
  output refs.

### `generator_validator`

- Keep generator and validator assignments distinct.
- Bind exact criteria, a finite revision limit, and a stop policy before the
  first attempt.
- Require `pattern.config.criteriaRef` to equal `validation.criteriaRef`.
- Bind every attempt to its exact candidate ref, digest, and fingerprint plus a
  declared unchanged-fingerprint stop route.
- A repeated unchanged rejected candidate/fingerprint is invalid and takes the
  declared replan, HITL, or stop route; it does not create another equivalent
  revision.

### `supervisor`

- Require a dynamic assignment rule, bounded worker and Task counts,
  interruption policy, and final aggregation owner.
- Require unique `taskRef` and Task `outputRef` values. Settle every declared
  Task independently under that Task unit's bound worker assignee; one
  aliased or owner-mismatched settlement entry cannot cover a Task.
- Map each Task unit's `assigneeRef` to the worker responsibility binding. For
  orchestration execution, count distinct correlated Task `workerRef`
  resources against `workerCap`; an aliased assignee label cannot hide extra
  workers. Require every Task to acknowledge handoff of its exact output
  directly to the sole synthesis unit, then bind validation and delivery only
  to that synthesis unit's declared output refs.
- Freeze the discovered Task set at checkpoints and preserve failed,
  cancelled, blocked, and undispatched Tasks.
- Static known lanes remain fan-out/fan-in rather than supervision.

### `hierarchical_delegation`

- Require at least two real ownership levels, finite depth and branching,
  non-overlapping subareas, escalation, and local synthesis.
- Require exactly one level-one root with no parent. Every non-root names an
  existing parent at the preceding depth; orphaned, cyclic, over-depth,
  and over-branching topologies are invalid.
- Each parent unit consumes exactly its immediate child units' declared outputs,
  and validation/delivery identifies the root unit's declared output as the
  final synthesis. Retain leaf refs and dissent through every parent.
- Require one acknowledged handoff from every non-root subtree directly to its
  declared parent, carrying exactly that child's local synthesis output.
- Require subtree `declaredOutputRefs` values to be pairwise distinct across
  all levels; consistently collapsing output contracts or waves does not create
  distinct local synthesis.
- Task parentage or worktree lineage alone does not establish hierarchy.

## Handoffs And Completion

Each v2 `handoffs` row records a unique ref, existing source and destination
unit refs, source-declared payload refs, and `acknowledged`, `rejected`, or
`blocked` state. Provider-specific intent, Dispatch/capability, send,
acknowledgement, reconciliation, and fallback receipts remain in the selected
strategy evidence or its external lifecycle record; the generic handoff row
does not fabricate them. A send attempt or terminal echo is not delivery.

Every execution-unit-declared output must appear exactly once in v2
`outputAccounting.entries`. Each must then be present or have a typed
non-output terminal classification whose ref is
`classification:<subjectRef>:<disposition>` and whose pattern-owned disposition
is `rejected`, `deferred`, `blocked`, `failed`, `unresolved`, or `undispatched`.
Accounting is complete only when every entry's `present` or `classified`
category appears in the selected kernel's `requiredStates`; a disposition's
presence in `classificationStates` does not by itself make it complete.
Only fan-out lanes, generator attempts, and supervisor Tasks expose such typed
classifications; accepted outputs, pipeline stages, specialist outputs,
synthesis outputs, and hierarchy local syntheses must be present. A
classification ref without a pattern binding cannot account for a missing
output.

Acceptance requires an independent validator decision bound to the exact
candidate, digest, output refs, and criteria revision. The validator owner must
be distinct from synthesis and every contributing owner, and
`independentFromRefs` must cover all non-validator responsibility owners. Each
`decisionEvidence` item names its `evidenceType`, validator, candidate digest,
and criteria revision. Lifecycle acceptance evidence must resolve to those
typed evidence refs and remain distinct from activation and runtime operation;
placement, Task acknowledgement, `worker_done`, its acceptance receipt, wave
completion, and terminal/resource disposition receipts cannot be the validator
decision or acceptance evidence.
Selection evidence and execution-strategy `capabilityEvidenceRefs` are equally
ineligible for reuse as validator decisions or lifecycle acceptance evidence.
The same non-reuse rule covers every semantically known record, profile,
assignment, input, execution-unit, output, present/classification evidence,
handoff, candidate, lifecycle, resource, settlement, and strategy/runtime ref.
Collect these through their explicit typed fields, including registry,
semantic-validator, policy, strategy, delivery, profile, kernel, slot, and
parent-chain IDs; do not infer identity ownership from a `Ref`/`Refs` suffix.
Independent typed validator and lifecycle-acceptance evidence remains eligible
only when its own identity is absent from that candidate-owned set.

Join every execution-unit state to its declared output accounting. `completed`
units have only present outputs, `classified` units have only non-present typed
classifications, and pending or active units have only evidence-free `pending`
output entries and force incomplete accounting. A positive completed lifecycle
contains no pending or active units. These joins preserve legitimate mixed
fan-out/supervisor terminal accounting and blocked, deferred, failed,
unresolved, undispatched, or cancelled classifications where the selected
kernel permits them.

Every lifecycle slot permits only its identically named reached state or
`not_reached`; reached states form a monotone prefix with no later reached slot
after a gap. Post-validation delivery repeats the exact validated candidate
ref, digest, and output refs; any substitution is invalid. `delivered` also
requires exact independent accepted validation, typed acceptance evidence, and
reached acceptance and convergence. Pending validation or not-reached
acceptance cannot be delivered; pending, ready, skipped, failed, and blocked
remain non-delivery outcomes.
Execution planning and checker-evidence eligibility additionally require
`lifecycle.selected.state=selected` with nonempty evidence; strategy resolution
alone never establishes selection.

## Observation, Delivery, And Settlement

Record pattern lifecycle and data-quality evidence through the operational
observability contract. Withhold cost-per-accepted-outcome metrics unless the
usage→session→Dispatch→Task→phase→pattern→accepted-output→delivery/settlement
join is exact.

After independent validation, resolve the matching adapter and its exact
ordered, acyclic child-to-root parent chain in the v2 delivery registry. A
reordered chain is invalid even when its members are unchanged. A context adapter may extend one
canonical parent without executor changes, but it must preserve the same kernel,
protected invariants, exact candidate identity, and every restricted execution
surface in its ancestry. It may narrow an `any` parent but cannot broaden or
replace a restricted parent surface. The
adapter owns contribution, commit, checkpoint, recovery, and final-report
semantics.

Bind the declared resource universe to a distinct external `bindingRef` and a
digest of its resource rows. For Orca execution it must contain, per unit, the
Task, Dispatch, worker, terminal, and every claim named by `unitReceipts`.
Settle every declared resource independently. The settlement universe ref and
digest must repeat the declaration, and its rows must match every declared
resource exactly by ref, kind, owner, and expected disposition. Every settled
Task and worker therefore repeats its declared activation owner.
An explicit retained disposition requires an owner, sanitized portable reason
ref, wake condition, and receipt. `settlement.overall` is derived: any unknown
resource makes it `unknown`, otherwise any retained resource makes it
`retained`, and only an all-settled inventory is `settled`. Unknown disposition
keeps convergence false.

## Deterministic Check

```sh
node artifacts/agent-loop/operation/workflow-pattern-execution/scripts/check_workflow_pattern_execution_record.cjs \
  --pretty <record.json>
```

The checker is report-only. For selected v2 records it validates registry and
schema resolution, the six kernel-specific unit/handoff rules above,
per-unit assignee and orchestration-receipt correlation, output accounting,
monotonic lifecycle, typed validation identity/independence/non-reuse,
delivery candidate refs/digest, and declared-universe settlement consistency.
It does not dereference external evidence, execute the pattern, prove
real-world semantic quality, accept outputs, acknowledge messages, settle
resources, or perform delivery.

Version dispatch keeps `workflow-pattern-execution-record/v1` readable. New
records use v2. Migrate v1 deterministically with the source record ref/digest;
validate v1 before projection, reject an invalid source, and point migrated
present-output evidence back to the validated v1 field rather than inventing a
receipt. If its execution strategy or criteria revision cannot be proven,
preserve `require_context`; the migration remains readable but is not accepted
as v2 evidence and cannot infer activation or later lifecycle states.
