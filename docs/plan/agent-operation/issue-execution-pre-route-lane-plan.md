# Issue Execution Pre-Route Lane Plan

## Plan Contract

- Selected objective: make every issue-driven execution perform knowledge,
  reuse, plan-readiness, worktree/tool, validation, and supervision checks
  before writer dispatch.
- Owner: `artifacts/agent-loop/operation/issue-worktree-orchestration`.
- Active phase: `pre-route-intake-contract`.
- Compatibility: report-only additive loop metadata and a new validation
  record; no persisted runtime entity, public application API, socket payload,
  or acceptance authority changes.
- Non-scope: GitHub provider mutation, Orca runtime persistence, automatic
  worker interruption, PR delivery, and promotion to a hard runtime gate.

## Source Evidence

- `artifacts/loop-architecture/core/pre-route-workflow-resolution.md`
- `artifacts/loop-architecture/core/plan-execution-efficiency-governance.md`
- `artifacts/loop-architecture/hooks/knowledge-discovery.md`
- `artifacts/loop-architecture/hooks/plan-readiness-review.md`
- `artifacts/loop-architecture/hooks/session-execution-supervision.md`
- `artifacts/agent-loop/operation/issue-worktree-orchestration/`
- `artifacts/agents/agent-operation/agents/work-orchestration-coordinator.yaml`

## Phase: pre-route-intake-contract

### Active Slice And Dependencies

The active slice is the additive issue intake contract and its reusable
documentation. Its prerequisites are a readable issue orchestration package,
knowledge catalog, agent profile catalog, and cleanly attributable worktree
baseline. It is blocked until any overlapping writer or governing-contract
change is settled.

### Entry Gate

- The issue execution loop, project agent profiles, knowledge stores, and
  applicable repository workflow are readable.
- The integration checkout has one known writer for the listed paths.
- Existing issue #52 source work remains isolated in its child worktree and
  has no path or semantic-contract overlap with this documentation/governance
  slice.

### Owned Scope

- issue-worktree orchestration governance and loop manifest;
- work-orchestration coordinator profile;
- `issue-execution-intake/v1` schema, checker, and regression tests;
- reusable event-driven supervision knowledge;
- project reference source map and its index.

### Agent Workflow Architecture

Use a serial `pipeline` for knowledge discovery, reusable capability inventory,
phase plan/readiness, preflight, and supervision-policy binding. The coordinator
is the single synthesis owner. `context-curator`, `skill-router`, and
`plan-slicer` are conditional profiles only when a distinct output is missing;
they are not automatically dispatched.

The context capsule budget is the active request, this phase plan, the selected
knowledge IDs, directly referenced owner contracts, and affected files. Workers
must not receive the full issue history, terminal transcript, or unrelated plan
archive.

After `execute_now`, use bounded writer and independent-validator lanes only
when ownership, worktree, and review capacity permit. Fan-in consumes immutable
contribution and validation refs. Completion uses canonical orchestration
events and acknowledges deliveries; terminal state is liveness-only.

### Completion Criteria

- `pre-route-intake` is the first declared issue orchestration phase.
- The coordinator owns and reports the intake evidence.
- The schema and checker reject terminal-idle completion and unsafe
  `execute_now` decisions.
- Knowledge and project reference indexes resolve the new procedure.
- Loop, link, knowledge, formatting, and repository fitness checks pass.

### Validation Ladder

1. intake checker unit tests and one valid/invalid semantic check;
2. issue-worktree loop package and link checks;
3. artifact knowledge fitness and documentation links;
4. `npm run fitness` at the integration boundary.

After a local correction, rerun only the invalidated step. Repeat the full
fitness gate only after the integrated candidate is stable.

### Canonical Evidence Strategy And Tool Readiness

Canonical Run, Task, Dispatch, message, checkpoint, and claim facts remain in
the runtime ledger under `.collab/memory/**`; docs and GitHub receive generated
sanitized views only. Before dispatch, smoke-test repository reads, the intake
checker, Orca structured event wait and delivery acknowledgement, and the
selected validation runner. A missing completion capability stops dispatch or
selects `local_coordinator_only` when provenance remains sufficient.

### Retry, Replan, And HITL

- One bounded correction is allowed for a new checker or contract fingerprint.
- The same fingerprint twice routes to the reusable profile/checker owner
  instead of another plan or worker.
- Missing user intent that changes scope, compatibility, authority, acceptance,
  or successor selection produces one `ask_human` packet and pauses writer
  activation.

### Rollback And Stop

Revert this additive slice if loop/package validation shows an incompatible
manifest contract or the record duplicates canonical runtime state. Stop and
rescope if implementation would require a new persisted runtime entity, a
provider payload change, or a hard authorization gate.

### Evidence And Successor

The durable outputs are the changed source files and validation receipts.
Mutable Run, Task, Dispatch, delivery, and checkpoint state stays in
`.collab/memory/**`. After acceptance, issue execution may select the next
ready issue phase; this plan does not select or activate that successor.
