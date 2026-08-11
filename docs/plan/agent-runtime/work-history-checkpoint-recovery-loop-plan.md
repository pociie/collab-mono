# Work History, Checkpoint, And Recovery Loop Plan

## Status And Purpose

- Document role: implementation roadmap
- Governing issue: `#42`
- Completed selected slice: Phase 0 contract integration and the
  behavior-preserving Phase 1 domain/application policy
- Next candidate: guarded Phase 2 schema-4 ledger and checkpoint storage;
  implementation authority remains pending its declared entry gate
- Canonical runtime root: `<workspace>/.collab/memory`
- Canonical persistence design:
  [Memory Ledger V4 Design Contract](./ai-execution-mode-evidence-routing-loop/contracts/memory-ledger-v4-design.md)
- Existing runtime roadmap:
  [Runtime Work Session Multi-Session And Ownership Plan](./runtime-work-session-multi-session-ownership-plan.md)

This plan adds detailed work-history tracking, recoverable checkpoints,
rollback planning, checkpoint-based forks, and resumable execution without
creating a second runtime ledger or rewriting accepted history.

## Source Evidence And External Practice

The local source of truth is the current repository, not an external workflow
template. The following Addy Osmani articles supply operating principles that
are adapted to local governance:

- [Stop Using /init for AGENTS.md](https://addyosmani.com/blog/agents-md/): keep
  `AGENTS.md` as a small routing and non-obvious-trap protocol; load focused
  context on demand and convert repeated prose mistakes into structure or
  deterministic checks.
- [My LLM coding workflow going into 2026](https://addyosmani.com/blog/ai-coding-workflow/):
  write the specification before code, split work into reviewable increments,
  and test after each increment.
- [Long-running Agents](https://addyosmani.com/blog/long-running-agents/): keep
  state outside model context, use an append-only session log, checkpoint at
  meaningful units, and resume from structured handoff material.
- [Agent Harness Engineering](https://addyosmani.com/blog/agent-harness-engineering/):
  treat persistence, hooks, sandboxes, observation, recovery, and deterministic
  feedback as harness responsibilities; add enforceable checks for repeated
  failures instead of relying only on prompts.
- [Agentic Code Review](https://addyosmani.com/blog/agentic-code-review/): require
  intent, bounded diffs, test output, and proof of execution; keep the human or
  declared authority owner responsible for destructive recovery and delivery.
- [How to write a good spec for AI agents](https://addyosmani.com/blog/good-spec/):
  classify actions as always allowed, approval required, or forbidden and put
  executable success criteria in the plan.

These articles do not define this repository's schema, module ownership, Git
policy, or artifact paths. In particular, their general checkpoint-commit
advice is narrowed here: runtime checkpoints are recovery anchors, while
source commits remain `phase_atomic` delivery facts under local source-control
governance.

## Non-Negotiable Invariants

1. `.collab/memory/session.db` remains the only canonical runtime ledger.
2. `artifacts/**` stores reusable contracts; current run history stays in
   `.collab/memory`; exported reports may use `.collab.artifact`.
3. Rollback appends compensating facts and starts a new recovery epoch. It does
   not delete or rewrite prior events.
4. `resume`, `restore_owned_paths`, and `fork_from_checkpoint` are distinct
   decisions. Fork is the default safe continuation when current work must be
   preserved.
5. Domain and application code remain provider-, filesystem-, SQLite-, and
   Git-independent. Concrete capture and recovery live in outbound adapters.
6. A worker label, model, checkpoint projection, or expired lease grants no
   authority.
7. Secret values, replayable authority, private reasoning, raw environment
   dumps, and unredacted tool output never enter general history payloads.
8. Schema 3 remains untouched until the guarded Phase 2 migration slice is
   independently accepted against the existing v4 design contract.
9. Existing public runtime, Gateway, Socket, CLI, and recall behavior remains
   authoritative until an explicit integration phase proves parity.
10. Destructive source restoration and irreversible external compensation
    require the declared human or integration authority.

## Active Slice Non-Scope

The completed Phase 0/1 active slice does not change schema 3, public exports,
composition, Gateway behavior, Git state, source files outside the new bounded
domain/application paths, or external systems. It does not claim that runtime
checkpoint persistence or recovery execution is active.

## Context Capsule Budget

Phase 0/1 uses only this roadmap, the selected phase plan, the common runtime
session/checkpoint/source-control contracts, the memory-ledger-v4 design, the
refactor hexagonal/test references, current target files, and focused test
output. Later phases must create a new bounded context capsule and must not
inject this complete roadmap or unrelated issue history into every assignment.

## Canonical Evidence Strategy

Before Phase 2, source-controlled plans, focused tests, and delivery summaries
are execution evidence. After Phase 2, `.collab/memory/session.db` is the
canonical evidence ledger and timeline/checkpoint files are generated summary
views. No plan or projection duplicates live mutable state as a second source
of truth.

## Tool Readiness And Retry Policy

Phase 0 requires Python 3 and the loop report scripts. Phase 1 requires the
repository-pinned Node/npm toolchain, Vitest, TypeScript, ESLint, Prettier, and
the report-only hexagonal checker. Phase 2 must separately smoke-test
`node:sqlite`, WAL, migration fixtures, failpoints, atomic projection
publication, and operation-receipt lookup before source work.

After a correction, rerun only the failed focused test/check and its nearest
invalidated scope. Run package tests/typecheck at a stable phase boundary and
cross-repository checks only when a selected phase crosses module boundaries.

## Boundary And Data Placement

| Concern                                                | Owner                              | Durable location                                      |
| ------------------------------------------------------ | ---------------------------------- | ----------------------------------------------------- |
| Work-history, checkpoint, rollback, recovery language  | Agent Runtime domain/application   | source code                                           |
| Event, checkpoint, receipt, and projection persistence | Agent Runtime outbound adapters    | `.collab/memory/session.db`                           |
| Replaceable timeline and current views                 | projection adapter                 | `.collab/memory/sessions/<session-id>/generations/**` |
| Git and owned-path restore mechanics                   | source-control/filesystem adapters | repository plus content-addressed runtime objects     |
| Runtime ingress and command mapping                    | Chat Gateway                       | runtime adapter/composition                           |
| Completion and publication reports                     | Reporting                          | reporting event stream                                |
| Cross-record traversal                                 | Provenance                         | read-side graph                                       |
| Reusable policy and hooks                              | Loop Architecture                  | `artifacts/loop-architecture/**`                      |

Reporting does not become the canonical runtime ledger, and Provenance remains
read-only. The existing report event-sourcing implementation is a reference
pattern, not a dependency inversion around Agent Runtime history.

## Recovery Model

```text
active execution
  -> append causal work facts
  -> create immutable recovery anchor
  -> continue execution
  -> pause and freeze new writes
  -> inspect target and current drift
  -> create rollback plan
  -> approval when required
  -> create safety checkpoint
  -> apply compensating source/projection operations
  -> validate recovered state
  -> append recovery result
  -> resume in recovery epoch N + 1
```

A checkpoint is accepted only when canonical event position, projection
revision, state digest, owned-resource snapshots, validation evidence, claims,
external effects, and continuation material reconcile. A Git commit may be one
of its refs but is not required for every checkpoint.

## Delivery Phases

| Phase | Outcome                                                                         | Runtime/schema effect    | Plan                                                                                               |
| ----- | ------------------------------------------------------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------- |
| 0     | common contracts, vocabulary, hook, plans, report-only fitness                  | none                     | [Phase 0](./work-history-checkpoint-recovery-loop/phases/phase-0-contract-and-baseline.md)         |
| 1     | provider-neutral history/checkpoint/recovery domain and planning use case       | none                     | [Phase 1](./work-history-checkpoint-recovery-loop/phases/phase-1-domain-and-application.md)        |
| 2     | accepted v4 append-only persistence, checkpoint artifacts, projection rebuild   | schema 3 -> 4 after gate | [Phase 2](./work-history-checkpoint-recovery-loop/phases/phase-2-ledger-and-checkpoint-storage.md) |
| 3     | drift inspection and side-effect-free rollback dry-run                          | read-only                | [Phase 3](./work-history-checkpoint-recovery-loop/phases/phase-3-rollback-planning.md)             |
| 4     | owned-path recovery, checkpoint fork, and resumable recovery epoch              | bounded source mutation  | [Phase 4](./work-history-checkpoint-recovery-loop/phases/phase-4-recovery-execution.md)            |
| 5     | Gateway controls, observer timeline, Reporting/Provenance projection, hardening | cross-boundary           | [Phase 5](./work-history-checkpoint-recovery-loop/phases/phase-5-integration-and-hardening.md)     |

Only one phase is implementation-active at a time. Completing a plan document
does not authorize its phase. Phase 2 and later require guarded readiness
because they include schema, destructive-source, or cross-boundary effects.

## Branch Operation Contract

- Base: current issue `#42` branch unless the selected phase requires a clean
  remote-base worktree.
- Dirty state: current runtime-context work is preserved and excluded from this
  plan's write set.
- Phase 0 owned paths: the new plan and loop-architecture contract files plus
  bounded registry/checker entries.
- Phase 1 owned paths: new Agent Runtime `domain/work-history/**`, matching
  application ports/use case, and focused tests.
- Existing dirty `inbound.ts`, composition, README, Gateway, boundary-map, and
  runtime-context files are not Phase 1 targets.
- Commit granularity: `phase_atomic`; no commit is implied by this plan.
- Rollback during Phase 0/1: remove only newly introduced files and revert only
  the bounded registry/checker hunks after explicit diff review; never reset or
  clean the worktree.

## Global Acceptance Criteria

- Every history fact has session scope, stable ordering, correlation,
  causation, actor, classification, and evidence refs.
- Checkpoint creation fails on stale event/projection position, changed owned
  digests, unsafe content, or unresolved claims.
- Rollback planning distinguishes safe resume, owned-path restore, checkpoint
  fork, external compensation, approval, and hard-stop cases.
- Rollback retains prior facts and records a safety checkpoint and new recovery
  epoch.
- Projection deletion or corruption can be rebuilt only from canonical facts.
- Source recovery never touches paths outside accepted claims.
- Existing schema-3 recall and Gateway behavior remains compatible until its
  separately accepted migration/integration phase.
- Focused tests, package typecheck/tests, loop checks, and cross-boundary
  fitness are recorded at the phases that invalidate them.

## Active Slice Completion Criteria

Phase 0/1 is complete when the common contract/catalog/hook is registered and
passes report-only loop checks; the provider-neutral domain rejects malformed
history and non-recoverable anchors; the planning policy distinguishes resume,
owned-path restore, checkpoint fork, approval, and blocked effects; the use
case depends only on injected ports; focused tests, package typecheck/full
tests, targeted lint, formatting, and structure evidence are recorded; and no
schema, runtime wiring, public facade, or unrelated dirty file changed.

## Global Stop Conditions

Stop or return to guarded readiness when:

- implementation would create a second session root or make a projection
  canonical;
- a current dirty file must be overwritten without ownership reconciliation;
- schema 3 would change before Phase 2 acceptance;
- a rollback target cannot prove content or state digests;
- recovery includes an external effect without a compensator and authority;
- Git history rewrite, broad restore, force push, reset, or clean is proposed;
- validation or acceptance authority is inferred from the implementing worker;
- public package, Gateway, Socket, CLI, or persistence behavior changes outside
  its selected phase.
