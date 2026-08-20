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
fallback are compatible. Provider or runtime identity is strategy metadata and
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
the schema-valid capability payload for a selected strategy. Orca orchestration requires distinct worker-side
Task acknowledgement, bounded output delivery, Dispatch closure, and resource
disposition. A local deterministic pipeline requires none of those provider
receipts. `input_accepted` proves transport only when transport is selected.

A failed or unchanged capability fingerprint closes equivalent dispatches for
the current revision. Use the declared coordinator-only or alternate-adapter
fallback only before activation and only when all output and independence
contracts remain intact.

## Pattern Operation

### `pipeline`

- Require at least two ordered stages and explicit output-to-input edges.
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
  terminal, owner, and output refs, explicit read/write/resource claims, and a
  concurrency cap.
- Predeclare the aggregation rule and synthesis owner before activation.
- Record Task/Dispatch acknowledgement, terminal and resource disposition for
  every lane. Each settled lane Task and worker must repeat that lane's
  declared activation owner.
- Classify every lane as `accepted`, `rejected`, `deferred`, `blocked`,
  `failed`, or `unresolved`; retain dissent and missing evidence.
- Rerun fan-in after a changed required lane output. Do not relabel partial
  completion as full success.

### `expert_pool`

- Require at least two capability candidates and record why each is selected
  or rejected.
- Execute only the selected specialist path; retain fallback and route-miss
  evidence.
- A specialist label without capability difference is not an expert pool.

### `generator_validator`

- Keep generator and validator assignments distinct.
- Bind exact criteria, a finite revision limit, feedback provenance, and a stop
  policy before the first attempt.
- Bind every attempt to its exact candidate ref, digest, and fingerprint plus a
  declared unchanged-fingerprint stop route.
- A repeated unchanged rejected candidate/fingerprint is invalid and takes the
  declared replan, HITL, or stop route; it does not create another equivalent
  revision.

### `supervisor`

- Require a dynamic assignment rule, bounded worker and Task counts,
  interruption policy, and final aggregation owner.
- Require unique `taskRef` and Task `outputRef` values. Settle every declared
  Task independently under the declared supervisor activation owner; one
  aliased or owner-mismatched settlement entry cannot cover a Task.
- Freeze the discovered Task set at checkpoints and preserve failed,
  cancelled, blocked, and undispatched Tasks.
- Static known lanes remain fan-out/fan-in rather than supervision.

### `hierarchical_delegation`

- Require at least two real ownership levels, finite depth and branching,
  non-overlapping subareas, escalation, and local synthesis.
- Require exactly one level-one root with no parent. Every non-root names an
  existing earlier parent at the preceding depth; orphaned, cyclic, over-depth,
  and over-branching topologies are invalid.
- Each owner enumerates exactly its immediate child synthesis refs before local
  synthesis, and the final synthesis identifies the root synthesis. Retain leaf
  refs and dissent through every parent.
- Require `localSynthesisRef` values to be pairwise distinct across all levels;
  consistently collapsing output contracts or waves does not create distinct
  local synthesis.
- Task parentage or worktree lineage alone does not establish hierarchy.

## Handoffs And Completion

Each handoff records intent, exact Dispatch/capability binding, input/output ref
and revision, send acceptance or typed rejection, receiver acknowledgement,
canonical reconciliation, and fallback/supersession. A send attempt or terminal
echo is not delivery.

Every execution-unit-declared output must appear exactly once in v2
`outputAccounting.entries`. Each must then be present or have a typed
non-output terminal classification whose ref is
`classification:<subjectRef>:<disposition>` and whose pattern-owned disposition
is `rejected`, `deferred`, `blocked`, `failed`, `unresolved`, or `undispatched`.
Only fan-out lanes, generator attempts, and supervisor Tasks expose such typed
classifications; accepted outputs, pipeline stages, specialist outputs,
synthesis outputs, and hierarchy local syntheses must be present. A
classification ref without a pattern binding cannot account for a missing
output.

Acceptance requires an independent validator decision bound to the exact
candidate, digest, output refs, and criteria revision. The validator owner must
be distinct from synthesis and every contributing owner, and
`independentFromRefs` must cover all of them. Lifecycle acceptance evidence must
be a validator decision or validation artifact allowed by that contract and
distinct from activation and runtime operation; placement, Task acknowledgement,
`worker_done`, its acceptance receipt, wave completion, and terminal/resource
disposition receipts cannot be the validator decision or acceptance evidence.

Lifecycle states are monotonic: a negative or absent earlier state cannot
coexist with a positive later state. Post-validation delivery repeats the exact
validated candidate ref, digest, and output refs; any substitution is invalid.

## Observation, Delivery, And Settlement

Record pattern lifecycle and data-quality evidence through the operational
observability contract. Withhold cost-per-accepted-outcome metrics unless the
usage→session→Dispatch→Task→phase→pattern→accepted-output→delivery/settlement
join is exact.

After independent validation, resolve the matching adapter and its checked
parent chain in the v2 delivery registry. A context adapter may extend one
canonical parent without executor changes, but it must preserve the same kernel,
execution surface, protected invariants, and exact candidate identity. The
adapter owns contribution, commit, checkpoint, recovery, and final-report
semantics.

Settle every declared Task, Dispatch, worker, terminal, read/write/resource
claim, process, port, effect, and other task-owned resource independently. The
settlement inventory must cover each declared resource exactly by ref and kind.
Every settled Task and worker must also repeat its declared activation owner.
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

The checker is report-only. It validates the declared six-kernel topology and
evidence invariants, but it does not execute the pattern, prove real-world
semantic quality, accept outputs, acknowledge messages, settle resources, or
perform delivery.

Version dispatch keeps `workflow-pattern-execution-record/v1` readable. New
records use v2. Migrate v1 deterministically with the source record ref/digest;
validate v1 before projection, reject an invalid source, and point migrated
present-output evidence back to the validated v1 field rather than inventing a
receipt. If its execution strategy or criteria revision cannot be proven,
preserve `require_context`; the migration remains readable but is not accepted
as v2 evidence and cannot infer activation or later lifecycle states.
