# Work Queue Coordination

This component coordinates persistent work lanes without owning the work that
runs inside a lane. It derives a bounded dispatch frontier, arbitrates
concurrent claim proposals against one immutable snapshot, normalizes the
small terminal receipt needed to release a lane, and reconciles whole-population
progress from exact item-bound claims and receipts. A settled lane can receive
its next eligible item without waiting for unrelated lanes, while a changed
framework revision is adopted at the next safe lane boundary.

`framework-source-revision-admission` makes that safe boundary byte-observable.
It compares the claim-bound allow-listed source-set digest with a fresh
observation. Drift before dispatch requires refresh. Drift during an active
external operation does not abandon or reinterpret the process: the runtime
first observes exact terminal settlement, marks cross-revision claim evidence
inadmissible, and retries the item under a changed framework revision. The
Component reports this disposition but never kills a process, changes source,
or commits the queue.

The component consumes immutable, digest-bound queue observations. A frontier
decision also consumes a resource observation bound to the same queue revision,
event cursor, and event-head digest; active and running item identities must
match before the decision can report dispatch or convergence. It does not
store the queue, commit a claim, execute a task, inspect a lane's Workset
Terminal Reward Round, interpret findings, choose improvements, or mutate a
Workflow. A runtime owner applies report-only decisions with an atomic
compare-and-swap, then writes append-only queue events and a successor snapshot
in Working Memory.

Each item carries only an opaque `workRef`. The lane resolves that reference
and internally owns the complete Working Memory -> Workset Simulation -> final
Engineering Evaluation -> Workset Terminal Reward invocation. Rubric, reward,
model-effort, Artifact lifecycle, Architecture, and Swarm semantics never enter
the queue contract.

`maxConcurrency` is the runtime-observed direct lane-claim capacity for one
snapshot. It is not an Agent Swarm's configured hierarchy ceiling. For example,
a reusable Swarm may admit up to twelve Agents across its controller,
top-level lane roles, validator, and nested Subjects while this component sees
only five logical lanes and a smaller currently dispatchable lane capacity.

`lane-settlement-normalization` closes the return path. It binds an opaque,
digest-addressed terminal round receipt to the exact item, lane, worker, queue
head, and frozen framework revision. It also binds the observable operation
attempt state without interpreting task semantics. A completed disposition
requires a finished attempt; a held or require-context disposition may precede
execution only when it carries an exact wake-condition ref and digest. It checks
resource closure and safe revision refresh; receipt contents remain owned and
validated by the lane-local Workflow.

`population-settlement-accounting` closes the aggregate reporting gap without
inspecting receipt contents. Its input carries the frozen population items,
exact active claims, and exact terminal receipts; pending, executed, terminal,
and held-without-attempt sets are derived. `populationDispositionComplete` and
`executionComplete` are distinct: a population can have dispositions for every
item while still requiring wake-and-reentry execution. A representative or
sampled outcome therefore changes
only its own item. It cannot mark unobserved shard members held, settled, or
complete.

An item-scoped `held`, `failed`, or `cancelled` receipt closes the current
disposition for that item but not necessarily its execution obligation and not
its lane. When any distinct frozen item remains pending, the
component reports `continue_claiming`. A runtime may stop the lane or
population only from separately authenticated evidence that the failed
precondition is shared by the proposed scope; it cannot infer that scope from
one item receipt.

`atomic-lane-claim-admission` resolves concurrent claim races. It preserves
existing claims, rejects stale expected queue identities, admits at most one
proposal per lane, worker, and item in deterministic order, and emits the exact
queue revision, cursor, and event-head precondition required for a runtime
compare-and-swap commit.

Settled findings are not sent to another high-level selection component. The
current-session orchestrator reads their owner-routed terminal receipts,
researches the relevant sources, makes and validates reusable-source changes,
and publishes a changed framework revision. Queue coordination only makes that
revision visible at safe lane boundaries.
