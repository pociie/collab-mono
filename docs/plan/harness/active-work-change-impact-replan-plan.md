# Active Work Change Impact And HITL Replan Plan

## Purpose

This plan adds a report-only workflow for receiving a new requirement while
repository work is already active. The workflow inventories current worktrees,
assignments and untracked agent sessions, collects bounded impact reports from
current owners, synthesizes one proposed replan, and requires a digest-bound
human decision before materially changing scope, ownership, dependencies,
acceptance, or contribution validity.

The workflow extends existing shared-worktree, runtime-session and plan
readiness governance. It does not create a second task ledger, infer ownership
from filesystem access, or grant an agent permission to approve its own plan.

## Source Documents And Skills

- `AGENTS.md`
- `docs/operations/agent-workflow.md`
- `artifacts/loop-architecture/package/shared-worktree-coordination-contract.md`
- `artifacts/loop-architecture/hooks/shared-worktree-preflight.md`
- `artifacts/loop-architecture/core/runtime-work-session-governance.md`
- `artifacts/loop-architecture/hooks/session-checkpoint.md`
- `artifacts/loop-architecture/hooks/plan-readiness-review.md`
- `artifacts/loop-architecture/lifecycle/loop-lifecycle.md`
- `artifacts/loop-architecture/package/agent-composition-binding-contract.md`
- `artifacts/loop-architecture/package/agent-responsibility-catalog.json`
- Orca CLI and Orca orchestration version-matched skill guides

## Applied External Practice References

The following external practices informed the workflow shape; they are design
inputs, not repository authority:

- Addy Osmani's [Agentic Engineering](https://addyosmani.com/blog/agentic-engineering/)
  emphasizes planning before implementation and treating tests and human review
  as part of the engineering loop. This plan therefore makes readiness,
  deterministic fixtures and independent review explicit phase gates.
- [Agentic Autonomy Levels](https://addyosmani.com/blog/agentic-autonomy-levels/)
  distinguishes agency from orchestration and identifies overlapping slices as
  false parallelism. This plan permits parallel read-only impact collection but
  requires isolated worktrees, exact write claims and one fan-in owner for
  source-changing work.
- [Your parallel Agent limit](https://addyosmani.com/blog/cognitive-parallel-agents/)
  treats human review capacity as a real concurrency constraint. This plan uses
  bounded owner packets, a maximum of three delegated children and one
  consolidated HITL decision rather than one interruption per agent.
- The [Context Collapse glossary](https://addyosmani.com/agentic-engineering/context-collapse/)
  recommends smaller tasks, written constraints and checkpoints. This roadmap
  separates the report-only contract from shared workflow integration and live
  dogfood, with a fresh readiness review at each transition.

## Current Pressure

The repository can discover dirty paths, exact-path overlap, semantic conflict
domains, target drift and active dispatches. It does not yet have one reusable
contract that connects a mid-flight requirement change to:

- a frozen repository and assignment baseline;
- current-owner impact acknowledgement;
- classification of tracked and untracked active sessions;
- a single fan-in replan proposal;
- a human decision bound to the proposal digest;
- plan-generation, readiness and Task DAG updates;
- preservation, fencing or supersession of existing contributions.

Without that connection, a new requirement can be implemented in parallel
before current owners are consulted, or an old plan can be edited without
recording which active validations and assignments became stale.

## Target State

```text
new requirement
  -> immutable active-work baseline
  -> owner impact consultation
  -> impact fan-in
       -> successor_only -> minimal phase entry
       -> material_change -> HITL replan decision
       -> safety_conflict -> block
  -> accepted plan generation
  -> guarded readiness when required
  -> ownership and dependency rebinding
  -> isolated execution and independent validation
```

Reusable contracts define the protocol. Orca Run, Task, Dispatch, terminal,
worktree and current Git values remain runtime evidence and must not be copied
into the reusable package.

## Contract Placement And Ownership

- Common contract:
  `artifacts/loop-architecture/package/active-work-change-impact-contract.md`
- Operational hook:
  `artifacts/loop-architecture/hooks/active-work-change-impact-review.md`
- Context package:
  `artifacts/agent-loop/operation/active-work-change-impact/`
- Report-only deterministic checker:
  `artifacts/agent-loop/operation/active-work-change-impact/scripts/active_work_change_impact.py`
- Runtime facts: existing Orca orchestration state and the canonical runtime
  work-session ledger when available.
- Human decision: an explicit Orca decision gate or another durable decision
  ref bound to the reviewed packet digest.

The checker may classify evidence. It must not pause workers, mutate a Task
DAG, resolve a gate, transfer ownership, edit a plan, or perform Git actions.

## Agent Workflow Architecture

Primary pattern: `fan_out_fan_in` nested inside a `supervisor` workflow.

| Role                | Output                                           | Authority              |
| ------------------- | ------------------------------------------------ | ---------------------- |
| change coordinator  | immutable baseline and fan-in packet             | coordination only      |
| current lane owner  | bounded impact acknowledgement                   | own assignment only    |
| impact reviewer     | path, semantic, dependency and contract findings | read-only validation   |
| plan revision owner | approved plan delta                              | bounded document owner |
| integration owner   | accepted contribution integration                | scoped integration     |
| human owner         | accept, defer, reject or rescope decision        | user intent only       |

The human decision does not replace security, migration, destructive-operation,
public-contract or other capability-owner gates.

Fan-out may collect owner packets in parallel because they are read-only.
There is exactly one fan-in packet and one plan revision owner. Source-writing
lanes remain serialized by exact path and semantic conflict domain.

## Active Slice

### Phase 0 — Plan And Readiness

Intent:

- materialize this plan and establish the isolated implementation boundary.

Work:

1. Record the exact baseline commit and dirty parent checkout condition.
2. Run document validation and the report-only readiness analyzer.
3. Select one report-only contract/checker slice.

Stop if:

- a current writer claims any exact active-slice path;
- the child baseline is not `418ff0dda6cb16708e0d782da8874fb805fee25b`;
- a second integration owner starts modifying the child.

### Phase 1 — Report-Only Contract And Checker

Intent:

- define and validate the active-work change-impact packet without runtime or
  orchestration mutation.

Owned paths:

- `docs/plan/harness/active-work-change-impact-replan-plan.md`
- `docs/plan/harness/active-work-change-impact-replan-readiness.md`
- `docs/plan/harness/active-work-change-impact-replan-phase-1-delivery.md`
- `artifacts/loop-architecture/package/active-work-change-impact-contract.md`
- `artifacts/loop-architecture/hooks/active-work-change-impact-review.md`
- `artifacts/agent-loop/operation/active-work-change-impact/**`

Work:

1. Define change request, immutable baseline, assignment impact, replan proposal
   and human decision fields.
2. Define materiality, freshness, acknowledgement and safety decisions.
3. Add JSON Schema, a deterministic report-only checker and adversarial tests.
4. Add a package-local operating skill and governance structure.

Non-scope:

- Agent Runtime or Gateway source changes;
- Orca CLI or orchestration runtime changes;
- production task pause, cancellation, reassignment or gate resolution;
- shared index, catalog and README files already modified in the parent
  integration checkout;
- promotion from report-only to warning or hard gate.

### Phase 2 — Workflow And Plan Integration

Start only after Phase 1 is independently accepted and current owners settle
overlapping shared documents.

Planned work:

- add the short routing rule to `AGENTS.md`;
- connect `docs/operations/agent-workflow.md`;
- connect plan readiness, lifecycle, session checkpoint and plan templates;
- add human-gate vocabulary after catalog ownership is accepted;
- update loop README, hook index and registry through the current integration
  owner.

### Phase 3 — Orca Dogfood

Use anonymized evidence shaped from a real run with:

- two tracked active writers;
- one untracked active agent session;
- a dirty integration checkout;
- disjoint paths with a shared semantic conflict domain;
- one preserved accepted contribution;
- one material replan requiring HITL.

No live worker is paused or reassigned by the checker.

### Phase 4 — Hardening And Promotion

Promotion requires fixture coverage, at least two successful report-only real
runs, no known ownership false negative, a migration/rollback path and an
explicit governance decision.

## Impact Decisions

The initial checker returns one primary decision:

- `allow_successor`: no material active-slice impact;
- `allow_approved_replan`: material impact has a fresh digest-bound approval;
- `require_impact_acknowledgement`: one or more affected owners have not
  published a current packet;
- `require_ownership_resolution`: a writer or integration owner is untracked
  or unresolved;
- `require_hitl_replan`: material scope, owner, dependency, acceptance or
  contribution change lacks a fresh approval;
- `require_revalidation`: target, contract or assignment baseline drifted;
- `block_safety`: a non-overridable safety condition is present.

## HITL Decision Contract

The review packet must show:

- requested change and digest;
- repository, target, worktree, Task, Dispatch and assignment baseline;
- affected paths and semantic domains;
- current and proposed owners;
- dependency and successor changes;
- preserved, fenced and superseded contributions;
- invalidated validation and readiness evidence;
- available options, recommendation and residual risk;
- the exact actions that become eligible after approval;
- expiry conditions.

Approval is stale when the request digest, fan-in packet digest, target HEAD,
governing contract digest or affected assignment set changes.

## Plan Generation And Execution Readiness

- Plan status: `ready_with_warnings`
- Document role: `execution_plan`
- Base commit: `418ff0dda6cb16708e0d782da8874fb805fee25b`
- Source-control mode: `isolated_child_required`
- Child worktree: `issue42-active-work-change-impact`
- User intent evidence: the 2026-08-10 request to write the documents and
  proceed with the previously described work
- Review path: `full`
- Latest readiness review ref:
  `docs/plan/harness/active-work-change-impact-replan-readiness.md`
- Accepted active slice: Phase 1 only
- Warning: shared root README, hook README, session checkpoint, responsibility
  catalog and registry are owned by unresolved parent-checkout changes and are
  deferred to Phase 2
- Stop condition: any exact-path or semantic-domain ownership conflict without
  an accepted predecessor

## Context, Evidence, Tool And Retry Budget

Context budget:

- The implementation owner reads this plan, the two new contract surfaces and
  the existing shared-worktree contract/hook. It does not load unrelated Issue
  42 runtime history.
- A reviewer receives the immutable commit, this plan, the schema, checker and
  tests. Runtime worktree and Task inventories are fixture inputs rather than
  copied conversation history.
- No delegated implementation worker is active in Phase 1. If a reviewer is
  added, it is read-only and receives one bounded context capsule.

Evidence strategy:

- The checker input is the canonical evidence packet for one review attempt.
- Checker JSON and Markdown are generated views of that packet.
- Git commit/tree, validation command output and the plan readiness result are
  delivery evidence; they do not become reusable contract defaults.
- Orca Run/Task/Dispatch values remain in Orca or the runtime work-session
  ledger and are referenced, never duplicated as a second mutable ledger.

Tool readiness:

- `orca status --json` must report a ready runtime before worktree or session
  discovery.
- `python3`, the standard-library `unittest` runner and repository loop checker
  scripts must be locally executable.
- Phase 1 has no network, credential, external mutation or production runtime
  dependency.
- A missing checker capability blocks that validation level; it does not
  authorize a substitute mutation.

Retry policy:

- A schema or focused checker failure permits one bounded correction followed
  by rerunning only the focused unit tests.
- A loop package or link failure permits one bounded document/package
  correction followed by the invalidated checker and then the integration
  level.
- The same normalized finding may be corrected at most twice. A third
  observation blocks the slice and requires re-scope; changing wording or
  worker identity does not create a new fingerprint.
- Target or governing-contract drift is revalidation, not a correction retry.

## Validation

Validation ladder:

1. Focused: JSON Schema examples and checker unit tests.
2. Package: the active-work change-impact loop package checker.
3. Integration: loop links and loop architecture validation.
4. Final: changed-file formatting and diff review; repository fitness after
   deferred registry/catalog integration in Phase 2.

```sh
python3 artifacts/loop-architecture/scripts/review_plan_readiness.py \
  docs/plan/harness/active-work-change-impact-replan-plan.md

python3 -m unittest \
  artifacts/agent-loop/operation/active-work-change-impact/scripts/test_active_work_change_impact.py

python3 artifacts/loop-architecture/scripts/check_loop_package.py \
  artifacts/agent-loop/operation/active-work-change-impact

python3 artifacts/loop-architecture/scripts/check_loop_links.py
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
```

Run broader fitness only after Phase 2 registers the package and current shared
document ownership is settled.

## Source Control And Delivery

- Base: `418ff0dda6cb16708e0d782da8874fb805fee25b`
- Branch: `judangs/issue42-active-work-change-impact`
- Commit policy: one bounded Phase 1 commit
- Push: not authorized by this plan
- Integration: independent validation followed by commit-preserving integration
- Parent dirty paths must not be staged, reverted, reformatted or copied into
  this child.

## Completion Criteria

- The contract distinguishes requirement intake, impact review, human approval,
  plan revision, ownership transfer and execution.
- Untracked writers and missing owner acknowledgements fail closed.
- Material changes cannot proceed without a fresh digest-bound decision.
- Safety conflicts cannot be converted into ordinary approval.
- The checker is deterministic and report-only.
- Tests cover successor-only, missing acknowledgement, unknown ownership,
  stale approval, target drift, approved replan and safety block cases.
- Deferred shared-document integration is explicit rather than silently
  omitted.
