# Loop Operation Protocol

Use this protocol when continuing, auditing, updating, or executing a documented work loop.

## 1. Classify The Request

Classify before opening code:

- Status audit: determine what is complete, pending, blocked, or superseded.
- Next-slice planning: identify the next behavior-preserving unit of work.
- Slice execution: implement one slice and update loop documents.
- Document operation: update current, next, operating, checklist, work-order, roadmap, or proposal files.
- Model-change pause: explain why the current model cannot safely reach the next goal.

If the request is ambiguous, perform a status audit and recommend the next slice.

## 2. Load The Minimal Source Set

For most loops, load these markdown roles first:

1. Boundary document.
2. Interface or modeling rule document.
3. Operating plan.
4. Current plan.
5. Next plan.

Then load the roadmap, checklist, work order, or specialized supporting plan only when the task needs phase ordering, completion checks, implementation classification, or a narrower concern.

Ignore `.svg` files unless the user explicitly asks for diagrams.

## 3. Establish The Loop State

Extract:

- loop goal;
- module or workstream ownership;
- non-responsibilities;
- public or external contracts that must remain stable;
- active target slice;
- stop conditions;
- validation commands;
- documents that should be updated after the work.

When a loop directory has many similar plans, choose the canonical documents by role and treat older drafts as supporting context.

## 4. Confirm The Boundary Before Code

Before implementation, confirm that the slice preserves the loop's public boundary.

Examples of public boundaries:

- public facade files;
- inbound ports;
- read models;
- composition entries;
- CLI/API contracts;
- persisted data shapes;
- UI-facing event names;
- externally consumed DTOs.

If a public boundary must change, stop and write or update a model-change proposal.

## 5. Confirm Source Control Before Code

When the loop action may edit files, follow
[source-control-protocol.md](source-control-protocol.md):

- classify the source-control mode;
- inspect branch, worktree, dirty-checkout, and remote-base status;
- prefer the verified Task Root with exact scoped claims for conflict-free
  parallel slices; use a child only for a closed collision, base, tooling,
  recovery, or availability reason;
- stop before editing when unknown or intersecting local changes would be
  mixed into the slice.

Apply Worktree Settlement before reusing the current checkout, resuming an
interrupted chat, or retiring a child. Keep workspace-manager lineage, Git
ancestry, contribution state, and canonical session state separate. Admit a
known disjoint writer in the Task Root only after atomic scoped preflight;
serialize shared effects, and stop for explicit ownership resolution when dirty
work or writer identity is unknown.

## 6. Select One Slice

Choose a slice that changes only one kind of thing:

- one procedural judgment;
- one reusable read decision;
- one lifecycle transition;
- one compatibility wrapper;
- one helper classification;
- one provider-neutral material projection;
- one governance or fitness rule;
- one documentation status update.

Do not combine broad file movement, model redesign, behavior change, and validation rewrite in the same slice.

## 7. Classify The Logic

Classify each candidate before moving it:

- Domain behavior: lifecycle transition, invariant, business rule, policy judgment, domain service coordination, value object meaning.
- Application behavior: use-case orchestration, assembler, projector, compatibility wrapper, public output preservation.
- Adapter behavior: SDK, CLI, MCP, filesystem, provider, storage, framework, network, or UI detail.
- Composition behavior: concrete implementation selection and dependency assembly.
- Governance behavior: import rules, public facade rules, directory shape, fitness checks, validation expectations.

If the loop has its own vocabulary, use that vocabulary instead of generic labels.

## 8. Execute Behavior-Preservingly

Before model-backed dispatch, resolve one provider-neutral model-cost decision
for the accepted slice. Record workload facts, role bounds, quality class,
reasoning effort, service class, price snapshot, and cost envelope separately
from execution mode and authority. If a required fact or approval is missing,
ask the user directly and stop the slice instead of launching another readiness
or successor-slice inspection.

When code changes are requested:

1. Add the smallest concept that names the behavior.
2. Keep old public names or output shapes through compatibility wrappers when needed.
3. Move the nearest consumer first.
4. Prefer guard clauses over avoidable `else` branches.
5. Keep technical detail out of pure domain/model code.
6. Keep validation focused and close to the changed slice.

When documentation changes are requested:

1. Update the canonical loop document for that role.
2. Remove or mark stale guidance only when the new source of truth is clear.
3. Keep examples as examples, not as mandatory implementation details for every future loop.

## 9. Supervise Running Work

After dispatch, apply the
[Session Execution Supervision Hook](../../../../../observation/execution-supervision/execution-supervision-governance-structure.md).

- Read canonical task and dispatch state before terminal output or card state.
- Record meaningful progress and liveness on separate clocks.
- Represent dependency waits and human decisions explicitly; use a managed
  gate rather than encoding `GATE` only in task prose.
- Prefer the execution surface's bounded event wait to `sleep` plus repeated
  status reads. A timeout is a checkpoint, not a worker failure.
- When completion arrives, materialize and validate output, then reuse, retain,
  or release the worker before waiting again.
- When the same no-progress fingerprint repeats to the configured limit, stop
  equivalent retries and pause, rescope, request a decision, or reconcile the
  lifecycle.

Turn duration, terminal connectivity, recent spinner output, and heartbeat age
alone do not prove progress, completion, or failure.

## 10. Stop Conditions

Stop implementation and report the required model change if:

- public contracts must change;
- ownership boundaries are insufficient;
- two components require shared mutable state that the current model cannot express;
- a lower layer must import higher-layer or foreign-module implementation detail;
- validation reveals current behavior conflicts with the proposed model;
- a factory/composition boundary would need to own business judgment that belongs elsewhere;
- the loop goal cannot be reached with a behavior-preserving slice.

When stopped, write a concise proposal:

- what failed;
- why the current model cannot express it;
- which boundary or concept must change;
- expected compatibility impact;
- first safe implementation slice after approval.

## 11. Validate

Use the loop's own commands first. If absent, propose a validation ladder:

```sh
# focused tests for the changed slice
npm --prefix <package> test -- <focused-test-file>

# typecheck/build for the affected package
npm --prefix <package> run typecheck

# broader tests when public behavior or shared architecture changed
npm --prefix <package> test
```

Add search checks for governance concerns:

```sh
rg "<forbidden-import-or-pattern>" <affected-path>
rg "<public-contract-name>" <affected-path>
```

If validation cannot run, record why and do not present the slice as fully complete.

At existing session checkpoints, record uncached input, cached input, cache
write, output, tool or container charges, estimated or actual cost, outcome,
and escalation count. Optimize expected cost per successful task, not the
headline model rate. Permit at most one bounded escalation for the same failure
fingerprint; a second repetition must stop, change strategy, or request human
input.

## 12. Update The Loop

After a slice:

- Operating plan: current execution status, evidence, blocker, or supersession.
- Current plan: accepted direction changes.
- Next plan: immediate next slice.
- Checklist: repeatable verification items.
- Work order: classification surface or target queue.
- Roadmap: phase ordering or milestone changes.
- Model-change proposal: stop-condition outcome.

Avoid adding another plan file unless the new document has a distinct role that no existing managed document covers.

## 13. Deliver Or Handoff

When the slice is ready for review, follow the source-control protocol to create
meaningful commits, push the branch, and open a pull request. If delivery cannot
complete, record the blocker and leave the branch ready for handoff.

## 14. Report Back

Summarize:

- request classification;
- active loop state;
- source-control mode, branch, and delivery status;
- worktree settlement, checkpoint, recovery/retirement disposition, and any
  operational improvement fingerprint;
- slice selected or executed;
- files changed;
- public contract status;
- validation result;
- model-cost decision, price snapshot, usage completeness, escalation count,
  and cost-per-success status when model-backed execution was used;
- supervision classification, last meaningful progress, last liveness,
  declared wait or repeated fingerprint, and worker disposition;
- loop documents updated;
- next slice or blocker.
