# Runtime Work Session Multi-Session And Ownership Plan

## Status

- Document role: implementation roadmap and next-slice contract
- State: in progress; canonical persistence and projection baseline implemented,
  control APIs and ownership enforcement remain active slices
- Canonical runtime root: `<workspace>/.collab/memory`

## Objective

Allow one workspace to operate and recover several independent work sessions,
while each session can coordinate several agents without allowing one agent to
silently overwrite another agent's source or private output.

The runtime must answer:

- which work sessions exist and which one a client selected;
- which active slice and readiness decision each session executes;
- which assignment each agent is working on;
- which evidence an agent may read and which resources it may modify;
- how peer output is published, referenced, handed off, and transferred;
- why execution continued, paused, blocked, rescaled, cancelled, or stopped;
- how state, metrics, validation, and ownership recover after restart.

## Non-Scope

- Replacing chat conversation routing, message semantics, or user identity.
- Choosing a hosted agent provider, model, or orchestration vendor.
- Moving runtime session data into a server-side multi-tenant store.
- Letting metrics autonomously approve architecture or destructive actions.
- Implementing every delivery phase as one branch or one active slice.

## Governing Contracts

- [Runtime Work Session Governance](../../../artifacts/loop-architecture/core/runtime-work-session-governance.md)
- [Execution Provenance Governance](../../../artifacts/loop-architecture/core/execution-provenance-governance.md)
- [Plan Execution Efficiency Governance](../../../artifacts/loop-architecture/core/plan-execution-efficiency-governance.md)
- [Session Checkpoint Hook](../../../artifacts/loop-architecture/hooks/session-checkpoint.md)
- [Plan Execution Readiness](../../../artifacts/agent-loop/document/plan-execution-readiness/plan-execution-readiness-governance-structure.md)
- [Runtime Session And Worker Ownership](../../../artifacts/agent-loop/document/plan-execution-readiness/skill/plan-execution-readiness-review/references/runtime-session-and-worker-ownership.md)

## Superseded Decisions

The historical
[context-engineering session-store plan](../context/context-engineering-session-store.md)
remains planning evidence, but this plan supersedes two runtime decisions from
that plan and the first implementation:

1. workspace identity is no longer work-session identity;
2. runtime session storage has one canonical root and no alternate-root
   compatibility path.

A workspace path hash may still select or cache the workspace-local store. Each
work session receives a separate opaque id and lifecycle row inside that store.

## Current Evidence And Gaps

| Evidence                                                               | Implemented baseline                                                                                                        | Remaining gap                                                                                      |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `agent-runtime/adapters/outbound/session-store/chat-session-schema.ts` | SQLite session, run, recall, composition, binding, assignment, ownership claim, decision, event, budget, and FTS records    | claim conflict enforcement, leases, validation records, retention, and compaction                  |
| `agent-runtime/.../sqlite-session-projection-writer.ts`                | atomic schema, index, session, run, worker, decision, and metric projections derived from the canonical SQLite ledger       | explicit projection rebuild command, lag metrics, and corruption recovery                          |
| `chat-gateway/.../local-session-persistence-resolver.service.ts`       | canonical store cache, explicit session selection, opaque default identity, and non-terminal session recovery after restart | public create/list/select/resume API and deterministic user-facing session selection               |
| prompt-run snapshot and lifecycle domain                               | separate run/work-session state vocabularies; run completion does not implicitly close a work session                       | explicit close/archive use cases and complete parent/agent relationship projection                 |
| handoff and reload-request file adapters                               | session-isolated handoff, continuation, decision, and reload projections                                                    | atomic writes for every human-readable artifact and retention policy                               |
| workflow observation and context budget                                | budget snapshots projected into the selected session metrics directory                                                      | assignment/resource metric scope, heartbeat, claim conflict, projection lag, and review backlog UI |

## Ownership And Module Boundaries

### Core agent runtime

Owns framework-independent domain and application language for:

- work-session lifecycle and selection contracts;
- execution slices and agent assignments;
- ownership claim, lease, handoff, transfer, recovery, observation, metric, and
  decision policies;
- persistence and read-model ports;
- continuation and provenance relationships.

It does not own chat routing, socket events, process supervision, or UI routes.

### Chat gateway

Owns adapters and composition for:

- mapping prompt, orchestrator, and subagent runs into work-session records;
- selecting or creating the session for a request;
- prompt-run cancellation and approval wait;
- resolving `.collab/memory`, publishing runtime events, and materializing
  handoff, reload, and projection files.

### Observer and UI consumers

Read session index and current projections through read models. They request
pause, resume, transfer, cancel, rescope, close, or archive through application
ports and never mutate projection files directly.

## Target Storage Model

Use one workspace-local SQLite database to retain existing FTS and transaction
behavior while isolating records by opaque `session_id`.

```text
.collab/memory/
  session.db
  index.json
  schema-version.json
  sessions/<session-id>/
    current.json
    runs/<run-id>/
    workers/<assignment-id>/
    handoffs/
    decisions/
    metrics/
```

SQLite is canonical. JSON and Markdown are atomic projections. A projection
records its source event offset and generation revision.

## Evidence Strategy

- The workspace-local SQLite event and lifecycle ledger is the canonical source
  for session, run, assignment, claim, metric, decision, and recovery facts.
- `index.json`, `current.json`, worker outputs, handoff Markdown, and observer
  views are generated or referenced projections.
- Plan and readiness documents store stable ledger and projection refs rather
  than copying live heartbeats, metrics, or status histories.
- Each correction supersedes or references prior evidence; it does not rewrite
  a failed event into success.
- Completion claims map acceptance rows to canonical event, validation, output,
  handoff, and ownership-release refs.

## Tool Readiness And Preflight

Before the first source-writing slice:

- confirm the worktree and branch own only the selected slice;
- run the current core-runtime and gateway package baselines and attribute
  existing failures;
- smoke-test SQLite schema migration, WAL/transaction behavior, concurrent
  append, and FTS compatibility in a disposable database;
- smoke-test atomic projection replace and event-offset replay;
- verify the runtime sandbox resolves `.collab/memory`, keeps worker roots
  isolated, rejects traversal and symlinks, and exposes a truthful completion
  signal;
- verify any subagent or orchestration runner can dispatch one bounded read-only
  task, materialize its output, and report completion provenance;
- define coordinator-only fallback for an unavailable parallel runner and stop
  when storage, sandbox, provenance, or validation capability cannot be
  preserved.

### Required persistent entities

`work_session`

- opaque id, workspace ref, title, state, plan/readiness/active-slice refs;
- created, updated, closed, revision, and selected-client metadata.

`run`

- session, parent run, assignment, worker/agent refs;
- queued, started, updated, completed timestamps and terminal reason.

`work_assignment`

- session and optional parent assignment;
- role, worker ref, objective, input/output refs, state, heartbeat, budget, and
  stop conditions.

`ownership_claim`

- session, assignment, resource kind and normalized workspace-scoped key;
- `read` or `exclusive_write`, base digest, state, acquired/renewed/expiry/
  released timestamps, and transfer target.

`session_event`, `metric_observation`, `decision_record`

- session plus optional slice/run/assignment scope;
- correlation/causation, source, quality, evidence refs, and timestamps.

Existing message, trace, manifest, and recall records remain compatible and
gain explicit work-session scope where it is not already present.

## Multiple Session Contract

- Provide create, list, get, select, pause, resume, close, and archive use cases.
- The selected session is scoped to a client or principal; the workspace does
  not have one global active session.
- Every command after create/select carries an explicit session id.
- Several sessions may be active in one workspace.
- Session data and projections are isolated by session id.
- Source and mutable-resource write conflicts are checked across every active
  session in the workspace.
- A session may be closed only after its assignments are terminal and its
  claims are released or explicitly transferred.

## Agent Isolation And Peer Reference Contract

- Each dispatched agent gets one assignment id and one private projection root.
- `agent_label`, role, or work-area text is not write permission.
- Other agents may read published output and accepted handoff refs.
- Other agents may not edit the source agent's private output root.
- Read/read overlap is allowed; write/write overlap is rejected.
- File-region claims use stable symbols or selectors, never line-number ranges.
- An expired lease becomes stale and requires a coordinator recovery decision;
  it is not automatically stolen.
- A peer modification follows request, handoff, accepted digest, transfer
  decision, old release, new acquisition, write, and validation.
- The fan-in artifact has one owner. Builders cannot be their only final
  reviewer for higher-risk source changes.

Prefer a separate worktree or equivalent sandbox per long-running source-writing
assignment. In a shared worktree, default research and review assignments to
read-only and allow parallel source writes only for enforced disjoint claims.

## Observation And Decision Contract

Persist exact facts independently from estimated or inferred metrics.

Required projections include:

- session and slice progress, last progress age, active and blocked assignments;
- assignment heartbeat and claim state;
- tokens, context by kind, turns, tool calls, failures, and duration;
- handoff, ownership conflict, stale claim, duplicate-context, and fan-in wait;
- review queue depth, oldest unreviewed output, pending human decisions, and
  integration wait;
- validation duration, repeated failure fingerprint, retry amplification, and
  evidence coverage;
- projection lag, replay failure, recovery, and resume counts.

Metrics produce recommendations. Automatic hard stops are limited to policy or
security violations, unresolved destructive actions, missing required approval,
exclusive-write conflicts, unattributable required validation, hard budget
without override, and bounded repeated failure without new evidence or fallback.

Review backlog applies backpressure: pause new dispatch and drain existing
outputs before increasing worker count.

## External Practice Applied

The following Addy Osmani articles inform the operating rules:

- [The Code Agent Orchestra](https://addyosmani.com/blog/code-agent-orchestra/)
  and [Claude Code Swarms](https://addyosmani.com/blog/claude-code-agent-teams/)
  support dependency-aware assignments, focused teams, explicit ownership,
  mailbox/handoff coordination, isolated work, and review gates.
- [Long-running Agents](https://addyosmani.com/blog/long-running-agents/)
  supports state outside the model context, append-only logs, structured
  handoffs, context reset, recovery, and verification.
- [Your parallel Agent limit](https://addyosmani.com/blog/cognitive-parallel-agents/)
  and [The Orchestration Tax](https://addyosmani.com/blog/orchestration-tax/)
  support sizing parallelism to human review and integration capacity.
- [Self-Improving Coding Agents](https://addyosmani.com/blog/self-improving-agents/)
  supports small implement-validate-record-reset cycles.
- [Agent Harness Engineering](https://addyosmani.com/blog/agent-harness-engineering/)
  supports treating state, sandbox, recovery, traces, cost, latency, and hooks
  as harness concerns.
- [My LLM coding workflow going into 2026](https://addyosmani.com/blog/ai-coding-workflow/)
  supports branch or worktree isolation for parallel work.
- [Agentic Code Review](https://addyosmani.com/blog/agentic-code-review/)
  supports evidence-based independent review and human-owned final integration.

Those articles do not prescribe this repository's directory, SQLite schema, or
lease transitions. Those details are local design decisions derived from their
operating principles and current source evidence.

## Delivery Phases

### Phase 0 — Contract and readiness

- Accept this plan through `plan-execution-readiness`.
- Freeze session API, storage schema, assignment, claim, event, and projection
  vocabulary.
- Record existing test and schema baselines.
- Select the first bounded implementation slice.

Stop if work-session ownership between the core domain and gateway composition
cannot remain separated.

### Phase 1 — Core domain and application ports

- Add work-session, assignment, ownership claim, handoff transfer, observation,
  and decision value objects and transition policies.
- Add create/list/get/select/pause/resume/close/archive and claim/transfer ports.
- Extend continuation and provenance refs without importing adapters.
- Add pure transition and conflict tests.

Focused validation:

```sh
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run test
```

### Phase 2 — SQLite schema and projection adapter

- [x] Add the versioned v3 entities while preserving message, trace, manifest,
      budget, and FTS behavior.
- [x] Persist composition, binding, assignment, claim, decision, and ordered
      event facts.
- [x] Add atomic schema, index, session, run, worker, decision, and metric
      projections.
- [ ] Add WAL/transaction hardening, explicit projection rebuild, and storage
      redaction policy.

Validate two sessions in one DB, restart recovery, event idempotence, and
projection offset.

### Phase 3 — Gateway resolution and session selection

- [x] Replace the workspace-hash session id with explicit selected ids and an
      opaque default identity that can resume a projected non-terminal session.
- [x] Route DB, handoff, continuation, reload, approval-cache, and sandbox
      session writes through `.collab/memory`.
- [x] Map compatibility composition, binding, run, and assignment records and
      carry budget reports through the persistence port.
- [x] Separate run terminal state from explicit work-session closure.
- [ ] Add public create/list/select/resume controls and require an explicit
      choice when several resumable sessions are equally eligible.

Focused validation:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
```

### Phase 4 — Claims, sandbox, and handoff transfer

- Check claims at workspace scope before source or mutable-resource writes.
- Enforce worker-private output roots and peer read-only access.
- Add heartbeat renewal, stale marking, explicit recovery, digest preconditions,
  and coordinator-owned transfer.
- Materialize handoff, continuation, reload, and decision projections below the
  selected session.

### Phase 5 — Observation, read models, and controls

- [x] Produce session index and current session/run/worker/budget projections.
- [ ] Expose session/assignment/claim/validation/budget/review read models.
- Add pause, resume, transfer, cancel, rescope, close, and archive requests.
- Implement advisory backpressure and hard-stop separation.

### Phase 6 — Operational hardening

- Reject alternate session-root configuration and remove fallback discovery.
- Add retention, compaction, corruption recovery, permissions, and secret-leak
  checks.

## Parallel Delivery Architecture

Use parallel work only after Phase 0 freezes shared contracts.

| Lane               | Initial mode                  | Owned scope                                            | Output                                 |
| ------------------ | ----------------------------- | ------------------------------------------------------ | -------------------------------------- |
| domain contract    | source-writing, isolated      | core domain/application files selected by active slice | domain tests and port contract         |
| persistence review | read-only until domain freeze | schema/projection evidence                             | adapter proposal and projection matrix |
| gateway review     | read-only until domain freeze | gateway resolver/run mapping evidence                  | integration proposal and test map      |
| validation review  | read-only                     | existing tests, recovery and migration risks           | acceptance matrix                      |

Only one source-writing lane owns a shared contract at a time. Later adapter
lanes may become parallel source writers only when their package paths,
fixtures, generated outputs, ports, and processes have disjoint claims. Fan-in
and schema/contract decisions remain coordinator-owned.

## Acceptance Matrix

| Scenario                                           | Expected result                                             |
| -------------------------------------------------- | ----------------------------------------------------------- |
| create and list two sessions in one workspace      | both remain independently addressable and resumable         |
| two agents edit distinct claimed files             | parallel execution succeeds                                 |
| two assignments claim the same file for write      | second claim is rejected before edit                        |
| another session claims the same workspace resource | workspace-wide conflict is reported                         |
| agent reads peer published output                  | read succeeds without ownership change                      |
| agent edits peer resource without transfer         | write is rejected and violation is recorded                 |
| approved transfer with accepted digest             | old claim releases, new claim acquires, validation proceeds |
| stale heartbeat or lease                           | marked stale; no automatic stealing                         |
| pause, restart, and resume                         | facts replay, projection catches up, claims are re-audited  |
| worker completes without artifact                  | assignment remains incomplete for fan-in                    |
| review backlog exceeds boundary                    | new dispatch pauses and current queue drains                |
| close session with active claims                   | close is rejected or requires explicit recovery decision    |
| runtime configuration selects another root         | configuration is rejected without fallback or mirroring     |
| session data contains a secret candidate           | redaction or storage rejection is recorded                  |

## Completion Criteria

The roadmap is complete only when:

- all acceptance-matrix rows have attributable evidence;
- two or more sessions can coexist in one workspace without identity or
  projection leakage;
- assignment and workspace-wide ownership enforcement prevents unapproved peer
  modification and cross-session write conflict;
- pause, restart, recovery, explicit transfer, and close behavior pass focused
  and integrated validation;
- session observations distinguish facts, recommendations, and accepted
  decisions and apply review backpressure without fabricating failures;
- all session reads and writes use `.collab/memory`, no alternate-root fallback
  remains, and no secret-bearing artifact is introduced;
- package checks and the required cross-boundary typecheck and fitness gates are
  recorded with baseline attribution;
- remaining deferred work has an owner, trigger, and compatibility boundary.

## Validation Escalation

Run the smallest affected package checks first. Escalate to:

```sh
npm run typecheck
npm run fitness
```

when a slice crosses the runtime/gateway boundary, changes public package
surfaces, or modifies shared composition. Rerun only the smallest invalidated
scope after local corrections; run the integrated gate at stable phase and
delivery boundaries.

## Rollback And Stop Conditions

- Keep schema migrations forward-readable and back up before mutation.
- Stop when source ownership cannot be attributed, validation cannot
  distinguish baseline debt from regression, or a required runtime/sandbox
  capability is unavailable.
- Revert the active slice through its bounded adapter or migration boundary;
  do not reset unrelated worktree changes.
- A metrics threshold alone may pause or recommend rescope but does not
  authorize destructive rollback or skipped validation.

## Readiness Handoff

Before Phase 1, produce a readiness review containing:

- selected bounded active slice and boundary owner;
- `.collab/memory` create/resume binding;
- one assignment and ownership matrix per participating agent lane;
- workspace-wide claim preflight and canonical-root evidence;
- context capsules, validation ladder, retry locality, and budgets;
- canonical session ledger and projection refs;
- review capacity, backpressure, recovery, and stop policy;
- `ready`, `ready_with_warnings`, `rescope`, or `blocked` decision.
