# Execution Supervision And HITL Stabilization Loop Plan

## Purpose

This plan governs a reusable report-only supervision loop for repository work
that is already running across multiple agents and worktrees. It determines
whether active work may continue, should reach a safe checkpoint, requires a
fresh human decision, or must stop for a stable safety violation.

The loop preserves existing source, commit, integration, runtime, security and
production authority. A supervision result is evidence and a recommendation;
it is not permission to mutate workers, Git, tasks, gates or external systems.

## Status

- Plan status: `ready_with_warnings`
- Document role: `execution_plan`
- Revision cycle: `1`
- Accepted active slice: Phase 1 — Report-Only Contract And Checker
- Delivery mode: isolated new-file-only candidate
- Integration: deferred behind active-work Phase 2 and current writer settlement

## Source Documents And Protocols

- `AGENTS.md`
- `docs/operations/agent-workflow.md`
- `docs/architecture/project-structure.md`
- `docs/architecture/module-operating-model.md`
- `artifacts/loop-architecture/core/runtime-work-session-governance.md`
- `artifacts/loop-architecture/core/slice-delivery-observability-governance.md`
- `artifacts/loop-architecture/package/shared-worktree-coordination-contract.md`
- `artifacts/loop-architecture/package/active-work-change-impact-contract.md`
- `artifacts/loop-architecture/hooks/shared-worktree-preflight.md`
- `artifacts/loop-architecture/hooks/active-work-change-impact-review.md`
- `artifacts/loop-architecture/skill/loop-plan-generation/SKILL.md`
- `artifacts/loop-architecture/skill/loop-operation/SKILL.md`

The accepted dependency baseline is
`d8ebc0505ada20b6d9bdbf7a4478076d250a5df8`, which contains the independently
accepted report-only Active Work Change Impact Phase 1 contract. This plan does
not replay or alter its deferred shared-path Phase 2 work.

## Capability And Non-Responsibilities

The execution-supervision operation owns:

- normalization of one immutable live-work snapshot;
- comparison of facts with assignment, ownership, validation and gate bounds;
- deterministic anomaly classification and intervention recommendation;
- validation of a digest-bound HITL decision packet;
- report-only evidence for a coordinator, capability owner or human owner.

It does not own:

- source implementation or repair;
- worker pause, stop, release, replacement or terminal input;
- Task, Dispatch, Run or gate lifecycle mutation;
- claim acquisition, release or transfer;
- plan approval, product direction or security exceptions;
- commit creation, integration, push, pull request or production activation;
- a second session ledger or a replacement for canonical runtime facts.

## Explicit Non-Scope

- No product source, package manifest, root workspace configuration, module
  boundary map, shared README, registry or existing checkpoint is edited.
- No live Orca worker, terminal, Run, Task, Dispatch, claim or gate is mutated.
- No automatic pause, stop, replacement, integration or activation is enabled.
- No current Issue 42 contribution is accepted, rejected or integrated by this
  slice.

## Current Pressure

The current Issue 42 workspace demonstrates the pressure this loop addresses:

- a dirty integration checkout is active while isolated writers and reviewers
  continue in child worktrees;
- terminal and worktree projections can be stale or unnamed;
- validator instructions have not always prevented source mutation;
- repeated Dispatch capability failures have required manual lifecycle
  recovery;
- one Run can report no safe shared writes while a separately authorized
  new-file lane proceeds, leaving cross-Run scope ambiguous;
- a worker can receive a valid HITL answer through a mailbox without the
  decision being bound to the immutable assignment and baseline.

These are control-plane gaps. They should not be corrected by weakening source
boundaries or by adding another mutable status store.

## Target State

One normalized supervision input composes references to existing facts and
projections. A deterministic checker emits exactly one primary decision:

- `allow_continue`;
- `continue_with_warning`;
- `hold_integration`;
- `require_safe_checkpoint`;
- `require_hitl`;
- `stop_safety`.

The result names stable reason codes, affected assignments and candidates,
freshness failures, required next action and the evidence digest. It performs
no lifecycle or filesystem effects.

## Contract Placement And Ownership

- Reusable decision vocabulary and invariants belong in
  `artifacts/loop-architecture/package/execution-supervision-contract.md`.
- The review trigger and ordering belong in
  `artifacts/loop-architecture/hooks/execution-supervision-review.md`.
- Runtime schemas, checker, fixtures, local skill and operation guidance belong
  under `artifacts/agent-loop/operation/execution-supervision/`.
- Run-specific snapshots and reports belong in generated artifact/evidence
  directories and must not be written into reusable architecture documents.
- Existing Active Work Change Impact owns requirement-change materiality and
  owner consultation. Execution Supervision consumes its decision refs but
  does not duplicate its impact fan-in.
- Existing Shared Worktree Coordination owns routing, claims, isolation and
  integration preflight. Execution Supervision recommends a route but does not
  acquire claims or create worktrees.
- Runtime Work Session Governance remains canonical for facts, projections and
  decisions. The supervision snapshot is a digest-bound view, not a ledger.

No package root, workspace configuration, public source facade or module
boundary map changes are part of Phase 1.

## Agent Workflow Architecture

### Execution Policy Candidate

- Work purpose: governance implementation and validation
- High-level AI execution mode: `supervised`
- Capability requests: repository read, bounded new-file write, local test and
  formatting commands
- Evidence tier: digest-bound local artifact evidence
- Coordinator mode: `coordination_only`
- Execution surface: isolated Orca child worktree
- Human gates: lifecycle enforcement promotion, authority grant, destructive
  action, integration-base selection and production activation
- Unresolved alternative: automatic runtime intervention remains disabled

These labels do not grant authority.

### Pattern Selection

| Phase                        | Pattern                               | Reason                                          | Output                         |
| ---------------------------- | ------------------------------------- | ----------------------------------------------- | ------------------------------ |
| Plan and contract generation | `pipeline`                            | Readiness must precede implementation           | accepted plan and contract set |
| Checker implementation       | `generator_validator`                 | Deterministic policy needs adversarial fixtures | report-only checker candidate  |
| Real-run shadow trial        | `supervisor` with report-only adapter | Several live lanes require one synthesis        | supervision report             |
| Enforcement promotion        | `pipeline` with HITL gate             | Runtime effects require explicit authority      | accepted capability change     |

### Role And Authority

| Role                       | Owns                                             | Non-authority                  | Output                |
| -------------------------- | ------------------------------------------------ | ------------------------------ | --------------------- |
| supervision snapshot owner | fact/ref normalization                           | lifecycle mutation, approval   | digest-bound snapshot |
| supervision evaluator      | deterministic classification                     | worker or Git effects          | decision report       |
| independent validator      | schema/checker/adversarial review                | source repair, gate resolution | acceptance report     |
| portfolio coordinator      | fan-in and routing through existing capabilities | product/security approval      | next-action decision  |
| human/capability owner     | scoped decision                                  | safety-policy bypass           | HITL packet           |
| integration owner          | accepted-path integration                        | widening accepted scope        | integration record    |

The evaluator and validator are read-only with respect to active product source.
Only the Phase 1 implementation owner writes the new operation package.

### Fan-In And Disagreement

- Shared evidence packet: one supervision snapshot, assignment-set digest,
  governing-contract refs, candidate refs and HITL packets.
- Fan-in owner: portfolio coordinator.
- Aggregation: hard safety takes precedence, then HITL, safe checkpoint,
  integration hold, warning and allow.
- Disagreement: preserve all findings and select the stronger containment until
  the named authority resolves it.
- Stop: missing owner, stale digest or ambiguous authority cannot be converted
  to allow by majority or worker status.

### Context Capsule And Budget

The Phase 1 writer receives only this plan, the four governing contracts, the
two operation protocols, the declared new-path allowlist and validation
commands. Historical run transcripts and product source are opened only when a
fixture requires a named fact. The plan is the roadmap; a delegated worker
packet must contain only the active slice, source refs, non-scope, output
contract, stop conditions and focused validation. No monetary or token budget
is granted by this document.

### Canonical Evidence Strategy

Canonical runtime facts remain in their existing ledger. This slice stores no
live state. Each evaluation binds one normalized snapshot and assignment-set
digest, while Markdown or JSON reports are generated views. Plan readiness,
checker validation, independent acceptance and integration remain distinct
evidence refs rather than being copied into competing status documents.

### Tool Readiness And Capability Smoke

Before Phase 1 execution, verify Git read access, Python execution, JSON
parsing and repository formatting availability in the child. Before any future
supervised dispatch, verify Task/Dispatch binding, one heartbeat, completion
capability acknowledgement and worker release on a disposable assignment. A
failed capability smoke blocks dispatch; it is not retried without a changed
environment or dispatch binding.

## Intervention Classes

### Stable Hard Stops

Phase 1 recognizes these report-only hard-stop findings:

- active writer path or semantic-domain overlap;
- a read-only validator mutating source;
- expected and observed immutable candidate/base identity drift;
- unauthorized authority expansion;
- destructive or activation effect without the required gate;
- sensitive payload exposure in supervision evidence.

### Safe-Checkpoint Conditions

- unknown active write intent or unresolved owner;
- stale heartbeat when no stronger liveness evidence exists;
- review or integration backpressure;
- canonical/projection lifecycle divergence;
- repeated Dispatch capability failure without an environment change.

### HITL Conditions

- material replan, owner transfer, integration-base selection, policy-value
  choice, destructive action or activation remains unresolved;
- a decision packet is missing, stale, scope-incomplete or not bound to the
  current snapshot, target HEAD, assignment set and governing contracts.

## HITL Decision Packet

A valid packet records:

- gate, decision and decision-owner refs;
- selected action and decision scope;
- snapshot, target HEAD, assignment-set and governing-contract digests;
- allowed and forbidden writes;
- resolved and deferred fields;
- authority and activation effects;
- capability-owner policy refs when authority is granted;
- evidence refs, observation time, optional expiry and mandatory invalidation
  conditions.

At minimum, invalidation conditions cover snapshot, target HEAD, assignment
set and governing-contract changes. A worker mailbox reply may be referenced as
evidence but does not replace this packet when the gate is material.

## Phase Plan

### Phase 0 — Baseline And Isolation

Intent:

- preserve active work and avoid adding another writer to the dirty parent.

Work:

1. Run Git operation and shared-worktree preflight.
2. Create an isolated child at the accepted Active Work Change Impact commit.
3. Limit the slice to new paths and declare integration predecessors.

Stop if:

- the accepted dependency commit is unavailable;
- any proposed new path is already claimed;
- the child does not start at the exact selected commit.

### Phase 1 — Report-Only Contract And Checker

Intent:

- make supervision and HITL freshness machine-checkable without runtime
  mutation.

Work:

1. Add common contract and review hook.
2. Add operation structure, schemas and local operating skill.
3. Implement a standard-library-only deterministic checker.
4. Add allow, warning, hold, checkpoint, HITL and hard-stop fixtures.
5. Prove that the checker never invokes Orca, Git or filesystem mutation.

Commit boundary:

- one reviewable Phase 1 commit containing only the declared new files.

### Phase 2 — Registry And Workflow Publication

Intent:

- publish the accepted package through existing shared indexes and workflow
  documentation.

Entry gate:

- Phase 1 independent acceptance;
- accepted active-work Phase 2 integration order;
- current shared-path owner acknowledgements;
- refreshed active-work impact decision and shared-worktree preflight.

This phase may update registry, README, AGENTS, agent-workflow or shared
checkpoint paths only after claims are acquired. It is not active in this
branch.

### Phase 3 — Real Report-Only Shadow Trials

Run at least two real supervision snapshots with no lifecycle effects. Record
false positives, false negatives, stale projection behavior and coordinator
decision differences.

### Phase 4 — Bounded Intervention Promotion

Promotion is a separate model/capability change. Begin with safe-checkpoint and
HITL request effects. Automatic hard stops are eligible only for stable safety
invariants after shadow evidence, rollback guidance and explicit approval.

## Slice Rules

- One writer owns all new Phase 1 files in one isolated child.
- Product source, existing shared package indexes and current active plan files
  are read-only.
- The checker consumes materialized evidence; it does not discover or control
  Orca directly.
- A changed schema invalidates checker and fixture evidence.
- A changed governing contract fences the candidate and requires revalidation.
- No correction fingerprint receives more than two attempts.

## Retry Policy And Validation Scope

- Schema correction: rerun JSON parsing, schema fixtures, checker parity and
  all checker unit tests.
- Decision-policy correction: rerun the affected fixture first, then the full
  checker suite and schema parity.
- Documentation-only correction: rerun formatting, link, loop-architecture and
  readiness checks.
- Governing-contract or base drift: do not count a correction retry; fence the
  candidate, refresh preflight and revalidate on the accepted base.
- The same normalized failure fingerprint may receive at most two correction
  attempts. A third occurrence settles blocked or requires a changed strategy.

## Stop Conditions

Stop implementation when:

- Phase 1 requires an edit outside the declared new paths;
- the checker would need to mutate runtime state to produce its result;
- the schema cannot distinguish facts, projections and decisions;
- automatic stop authority would be implied by a report-only result;
- Active Work Change Impact or Shared Worktree Coordination ownership would be
  duplicated;
- validation reveals a known ownership false negative;
- the selected base or governing contracts drift before validation.

## Validation Ladder

```sh
python3 -m unittest \
  artifacts/agent-loop/operation/execution-supervision/scripts/test_execution_supervision.py

python3 -m py_compile \
  artifacts/agent-loop/operation/execution-supervision/scripts/execution_supervision.py \
  artifacts/agent-loop/operation/execution-supervision/scripts/test_execution_supervision.py

node -e "JSON.parse(require('fs').readFileSync(process.argv[1])); JSON.parse(require('fs').readFileSync(process.argv[2]))" \
  artifacts/agent-loop/operation/execution-supervision/schemas/execution-supervision-snapshot.schema.json \
  artifacts/agent-loop/operation/execution-supervision/schemas/hitl-decision-packet.schema.json

npx prettier --check \
  docs/plan/harness/execution-supervision-hitl-stabilization-loop-plan.md \
  docs/plan/harness/execution-supervision-hitl-stabilization-readiness.md \
  artifacts/loop-architecture/package/execution-supervision-contract.md \
  artifacts/loop-architecture/hooks/execution-supervision-review.md \
  artifacts/agent-loop/operation/execution-supervision

python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
python3 artifacts/loop-architecture/scripts/loop_fitness.py \
  artifacts/agent-loop/operation/execution-supervision --strict
npm run fitness
git diff --check
```

Use the repository-declared Node 22.x and npm 10.9.2 toolchain for npm-based
validation. Record an environment mismatch instead of presenting its failure as
a source defect.

## Plan Generation And Execution Readiness

- Plan status: `ready_with_warnings`
- Document role: `execution_plan`
- Generation evidence refs: current Orca inventory; Git operation report;
  shared-worktree preflight `require_isolated_child`; accepted Active Work
  Change Impact commit `d8ebc0505ada20b6d9bdbf7a4478076d250a5df8`
- Document-validation refs: Prettier-formatted plan; readiness contract
  coverage complete
- Readiness analyzer ref:
  `docs/plan/harness/execution-supervision-hitl-stabilization-readiness.md`
- Review path: `full`
- Revision cycle: `1`
- Prior readiness review ref: none
- Latest readiness review ref:
  `docs/plan/harness/execution-supervision-hitl-stabilization-readiness.md`
- Accepted active slice: Phase 1 — Report-Only Contract And Checker
- Warning owners and containment: integration owner owns shared-path and
  predecessor settlement; Phase 1 remains new-file-only and report-only
- Blocker or re-review trigger: base, proposed path set, governing contract,
  owner, authority or integration predecessor change

## Branch Operation Contract

- Base commit: `d8ebc0505ada20b6d9bdbf7a4478076d250a5df8`
- Work branch: `judangs/issue42-execution-supervision-hitl`
- Source-control mode: `new_worktree_from_selected_accepted_commit`
- Worktree: `issue42-execution-supervision-hitl`
- Branch scope: Phase 1 new-file-only candidate
- Commit policy: one Phase 1 commit after validation
- Push: not authorized by this plan
- Integration target: `judangs/implement-issue-42`, after declared predecessors
- Update policy: do not rebase or rewrite accepted history
- Integration policy: independent acceptance plus scoped integration only

## Completion Criteria

Phase 1 is complete only when:

- plan readiness accepts the bounded active slice;
- both schemas are strict and parse successfully;
- the checker emits one deterministic primary decision and stable reason codes;
- fixtures cover every decision class, overlap, validator mutation, digest
  drift, stale/missing HITL, backpressure and capability failure;
- docs, links, loop structure, formatting and diff checks pass;
- the exact new-file allowlist is committed in the isolated child;
- an independent validator accepts the immutable commit;
- integration remains explicitly deferred until its predecessors settle.
