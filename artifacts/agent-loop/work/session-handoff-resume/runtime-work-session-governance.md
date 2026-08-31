# Runtime Work Session Governance

## Purpose

This document defines reusable governance for durable work execution under
`.collab/memory`.

It covers multiple concurrent work sessions, agent assignments, write and
mutable-resource ownership, durable events, projections, checkpoints,
recovery, and execution decisions. A work session is an execution boundary for
one active work order or resumable objective. It is not the same thing as a
conversation thread, model context window, worker process, or Git branch.

## Canonical Root

Treat `<workspace>/.collab/memory` as the canonical workspace-local runtime
root.

- Runtime reads and writes go only to `.collab/memory`.
- Do not discover, import, mirror, or fall back to alternate session roots.
- Reject runtime configuration that selects a different session root instead
  of silently creating a second source of truth.
- Keep the root ignored by source control and never store credentials, access
  tokens, invitation codes, complete environment dumps, or unredacted tool
  output there.

`.collab/artifacts/**` is a sibling generated-evidence boundary, not a runtime
root. A session may publish sanitized, immutable, digest-bound dynamic
blueprints, outputs, validation, settlement, and improvement reviews there
through [Runtime Artifact Governance](../../../loop-architecture/spec/runtime-artifact-governance.md). It must
not read the bundle as current state, restore claims from it, or mutate facts by
editing its manifest.

## Runtime Hierarchy

One workspace may contain several work sessions. Each work session may contain
several runs and agent assignments.

```text
workspace session root
  -> work session (one resumable work order)
       -> execution slice
       -> run (one invocation or orchestration attempt)
       -> assignment (one bounded agent responsibility)
            -> context refs
            -> ownership claims and leases
            -> output and validation refs
            -> handoff records
```

Session identity must be an opaque generated identifier. A workspace path hash
may select the workspace store, but it must not force every task in that
workspace into one session.

The recommended projection layout is:

```text
.collab/memory/
  session.db
  index.json
  schema-version.json
  configuration/
    agents/users/<encoded-user-id>/profile.json
    agents/team/
  sessions/<session-id>/
    current.json
    runs/<run-id>/
    workers/<assignment-id>/
    handoffs/
    decisions/
    metrics/
```

The transactional store is canonical. JSON and Markdown files are generated
or referenced projections. A worker must not edit `index.json` or
`current.json` to change runtime state.

`configuration/` is a mutable, non-secret projection of user and team settings
used to select or narrow source-managed capabilities. It is not an assignment
ledger and must not contain reusable instructions, credentials, implicit tool
authority, or source claims. Reusable agent assets belong under
`artifacts/agents/` and resolve through the source-managed capability package
contract before a session assignment is created.

Projection writes follow the result of the canonical mutation, not the caller's
unaccepted input. When an append uses an immutable id that already exists, the
store must either return the existing canonical record for projection, prove
the payload is identical, or reject an immutable-id conflict. It must not ignore
the canonical insert and then overwrite a projection with the rejected payload.

## Canonical Facts, Projections, And Decisions

Separate three kinds of information:

1. **Facts** are append-only events or transactional records: dispatch,
   heartbeat, claim acquisition, tool result, validation result, handoff, and
   completion signal.
2. **Projections** are replaceable views such as current status, active workers,
   review queue, budget summary, and human-readable handoff files.
3. **Decisions** are coordinator or authorized-user actions such as accepting a
   readiness review, transferring ownership, pausing dispatch, rescoping a
   slice, cancelling a run, or closing a session.

A metric or projection may recommend a decision. It must not rewrite facts or
silently make a coordinator-owned decision.

Every event should have stable session, slice, run, and assignment scopes when
applicable, plus correlation and causation identifiers. Timestamps alone are
not sufficient to reconstruct causality.

The canonical event envelope contains:

- `eventId`, `eventType`, `sessionRef`, `sliceRef`, and `runRef`;
- `assignmentRef` when one bounded assignment caused the event;
- `correlationId` for the workflow chain and `causationId` for the immediately
  preceding event; a root event records an explicit root marker instead of
  omitting causality;
- `occurredAt`, `actorRef`, and `evidenceRefs`.

Context capsules, mailbox messages, human-readable handoffs, and checkpoints
are referenced or generated projections of these facts. They are not alternate
ledgers.

## AI Execution Envelope Compatibility

An accepted work session may eventually reference the effective envelope and
evidence requirements defined by
[AI Execution Governance](../../execution-preparation/ai-execution-governance.md). Keep candidate,
effective, shadow, degraded, and blocked results as distinct facts. A mode,
purpose, workstream, coordinator mode, architecture pattern, or execution
surface never substitutes for a capability-owner decision or ownership claim.

The current projection layout does not imply an `evidence/` write API. Before
adding envelope or evidence records to the canonical database or projections,
the runtime owner must version the schema, define migrations and rebuilds,
prove document/runtime catalog parity, and retain legacy behavior during a
report-only shadow phase. Until that lifecycle work is accepted, the new
catalogs are advisory and the implemented runtime contract remains
authoritative.

## Session And Run State

Use separate state vocabularies for separate lifecycle layers.

| Layer             | States                                                                                           |
| ----------------- | ------------------------------------------------------------------------------------------------ |
| Work session      | `initializing`, `active`, `paused`, `blocked`, `completed`, `superseded`, `archived`             |
| Readiness         | `pending_readiness`, `ready`, `ready_with_warnings`, `rescope`, `blocked`                        |
| Run or assignment | `queued`, `running`, `waiting_approval`, `paused`, `blocked`, `completed`, `failed`, `cancelled` |
| Validation        | `pending`, `running`, `passed`, `failed`, `skipped`                                              |
| Delivery stage    | `pending`, `publishing`, `integrating`, `settled`, `blocked`                                     |

- `paused` is resumable and records resume conditions.
- `blocked` names an external condition that must change.
- `cancelled` is terminal for one run or assignment, not necessarily its work
  session.
- `rescope` returns accepted findings to plan generation and readiness review.
- `completed` requires the named output and validation contracts, not merely a
  worker completion signal.
- Phase acceptance and delivery settlement are different facts. Keep the
  session active while accepted work still has publication or integration work.

## Agent Assignment Contract

An agent label or role is descriptive. It does not grant write authority.

Every delegated lane needs an assignment record containing:

- assignment id, work session id, and optional parent assignment or run;
- resolved composition ref, binding ref, responsibility class, source profile
  chain, coordinator mode, and user runtime selection when present;
- fields narrowed by the runtime selection and proof that none were widened;
- role, worker or agent reference, objective, and output contract;
- input and read-only evidence refs, structured context-capsule requirement
  refs, and the accepted capsule revision/digest used by the worker;
- owned write paths or stable resource keys;
- mutable-resource claims such as fixtures, ports, processes, or external
  repositories;
- validation and stop conditions;
- permitted communication-policy refs, published output and handoff refs,
  heartbeat, budget, and completion refs.

An assignment writes only inside its declared source write scope and its own
`workers/<assignment-id>/` projection/output root. Other assignments may read
published outputs or referenced evidence but must treat another worker's output
root as read-only.

Authority follows the resolved binding, not the coordinator label. In
`coordination_only` mode the orchestrator owns routing, global invariants,
budgets and escalation but cannot reimplement delegated output, substitute for
its validator, create the integration commit or claim product gates. A named
`domain_lead` may accept its bounded subtree and a named `integration_owner`
owns final integration. In `coordination_and_integration` or `local_owner`
mode, coordinator integration remains limited to the declared boundary.

## Ownership Claims And Leases

Session isolation does not prevent source conflicts. Two sessions in the same
workspace can still target the same file, fixture, port, process, or external
repository. Therefore ownership conflicts are checked at workspace scope.

A claim should record:

- claim id, session id, and assignment id;
- resource kind and normalized resource key;
- access mode, normally `read` or `exclusive_write`;
- base revision or digest when the resource supports it;
- acquired, renewed, expiry, released, and transfer timestamps;
- status and coordinator recovery decision ref.

Apply these rules:

- overlapping reads are allowed;
- overlapping writes are rejected;
- an exclusive writer must verify its expected base digest before applying a
  change produced from previously read peer work;
- use stable symbols or selectors for region claims; do not use line-number
  ownership that drifts as files change;
- lease expiry marks a claim stale but does not authorize automatic stealing;
- only an explicit recovery or transfer decision can replace a stale owner;
- closing or cancelling work releases claims only after the final event and
  recoverable handoff have been recorded.

When one agent needs to modify another agent's resource, use this transition:

```text
change requested
  -> current owner publishes handoff and digest
  -> the binding's transfer owner accepts transfer
  -> old lease released
  -> new lease acquired against accepted digest
  -> new owner writes and validates
```

Direct edits outside this transition are ownership violations even when the
editing agent can technically access the file.

For long-running source-writing lanes, isolated worktrees or equivalent
sandboxes are preferred. Claims remain necessary for shared resources and
cross-worktree integration. In a shared worktree, default parallel agents to
read-only review unless their write sets are disjoint and enforced.

## Peer Context And Handoff

Agents should not consume another agent's partial working memory as shared
truth. Peer context becomes reusable only after it is published as a bounded
immutable context capsule or output handoff with:

- source assignment, target assignment or coordinator;
- evidence and output refs;
- changed resources and current digests;
- completed and rejected approaches;
- validation performed and unresolved failures;
- decisions already made and decisions still required;
- next action, stop condition, and freshness status.

Before the target Agent consumes that capsule or output handoff, the
[Requirement Context Handoff Meta Loop](../../meta/requirement-context-handoff/contract.md)
must resolve its source-attributable requirement statements and
concern/Bounded Context slices, and the semantic-context-fidelity Gate must
open for the exact receiver and digest. This requirement applies to direct
peer messages, coordinator-mediated delivery, Swarm contribution, and
`human_agent` interaction equally; it does not depend on the session handoff
mode or a coordination pattern. Semantic acknowledgement does not transfer an
ownership claim, and claim transfer does not substitute for semantic
acknowledgement.

A domain lead may route an accepted child handoff directly to a sibling or
integration owner when both bindings and digests are recorded. The
orchestrator need not restate the content, but still audits cross-boundary
invariants and escalation triggers.

Messaging and mailbox records coordinate work but do not transfer ownership by
themselves. Handoff acceptance and lease transfer are separate recorded facts.

Record the separation with three fact families:

- `HandoffPublication`: `handoffRef`, source and target assignment refs, output
  refs, resource digests, freshness status, and publication-event ref;
- `HandoffAcceptance`: `handoffRef`, accepting binding ref, accepted digest
  refs, decision ref, and acceptance-event ref;
- `OwnershipTransfer`: `transferRef`, claim ref, handoff ref, transfer-decision
  ref, old-lease-release event ref, and new-lease-acquisition event ref.

An accepted handoff remains read-only until the transfer owner records the
lease transition. A transfer with changed digests is rejected and returned to
the current content owner. The new owner cannot infer a transfer from mailbox
delivery, worker completion, validator acceptance, lease expiry, or access to a
shared worktree.

The current runtime may persist schema-version-supported refs, events, and
projections for these contracts. It must not claim first-class managed context,
handoff, or transfer document support until an accepted schema version,
migration, rebuild, and parity contract implements those record families.

## Multiple Session Selection

The runtime should support create, list, inspect, select, pause, resume, close,
and archive operations for work sessions.

An "active session" is a client or principal selection, not a workspace-wide
singleton. The workspace index may therefore show several active sessions and
which client currently observes each one. Reads and writes must always carry an
explicit session id after selection; implicit fallback is allowed only during
initial session creation.

Each session projection should expose:

- title, plan and readiness refs, active slice, state, and revision;
- active and waiting assignments with worker refs and heartbeat age;
- owned resources and ownership conflicts;
- validation state, blockers, warnings, decisions, and next actions;
- last event offset and projection generation time;
- budget and review-backlog summaries.

## Operation State Convergence

Worktree metadata, task-manager or orchestration state, the canonical work
session, worker resources, successor gates, and generated projections are
different views of one operation. None is allowed to declare global completion
by itself.

Before a worktree or session is marked completed:

1. settle or explicitly block every implementation, validation, publication,
   and integration task;
2. give every supervised worker an explicit release, retention, or transfer
   disposition;
3. release or transfer every active assignment and ownership claim;
4. reconcile canonical and projection event offsets and immutable decision
   digests;
5. record the close checkpoint and final report;
6. close the canonical session;
7. only then mark the worktree completed.

If publication or integration begins after phase acceptance, reopen the
delivery stage and keep the worktree in an operating or review status. Do not
attach new work to a completed lifecycle without an explicit transition.

Normalize these views through the
[Runtime Operation Convergence Contract](../../observation/post-completion-reconciliation/runtime-operation-convergence-contract.md)
and run its report-only checker before close. A finding recommends recovery; it
does not mutate a task, gate, session, projection, worker, or worktree.

## Observability And Backpressure

Record exact facts separately from estimated or inferred metrics. Each metric
needs a scope, unit, observation time, source refs, and quality label.

Separate execution progress from runtime liveness. Progress requires a new
accepted output, validation, transition, decision, or checkpoint ref. A
heartbeat, connected terminal, recent output timestamp, provider turn duration,
or terminal spinner redraw proves at most that an execution surface is alive.
Maintain independent `lastMeaningfulProgressAt` and `lastLivenessAt` values so
activity projections do not keep completed or stalled work falsely active.

Minimum metric families:

| Family          | Examples                                                                                        |
| --------------- | ----------------------------------------------------------------------------------------------- |
| Progress        | accepted criteria, meaningful-progress age, queue and blocked duration, active assignments      |
| Delivery        | accepted-to-commit/PR time, integration wait, checks, and unintegrated contributions            |
| Quality         | validation, evidence and invariant coverage, safety denials, and telemetry data quality         |
| Cost efficiency | tokens, context, turns, calls, duration, and cost per accepted criterion                        |
| Coordination    | handoffs, ownership conflicts, stale claims, fan-in wait, review queue, and objective revisions |
| Recovery        | state divergence, resource release, resumed runs, projection lag, and replay failures           |

Use the catalog and population, source-quality, privacy, and authority rules in
[Operational Observability And Improvement Governance](../../observation/execution-supervision/operational-observability/operational-observability-governance.md)
for cross-loop reporting. Context-local metric ids must map through an adapter
before comparison.

Parallel capacity is bounded by review and integration capacity, not only by
available workers. When unreviewed output, human decisions, fan-in wait, or
ownership conflicts exceed the configured advisory limit, pause new dispatch
and drain the existing review queue. Record the pause as a decision, not as a
fabricated worker failure.

Apply the
[Session Execution Supervision Hook](../../observation/execution-supervision/execution-supervision-governance-structure.md)
after dispatch, at rolling wait checkpoints, after every worker completion, and
before reporting a run or workspace as completed. The hook classifies
assignments as `productive`, `declared_wait`, `settlement_pending`, `blocked`,
`stalled`, or `orphaned`; duration alone never selects a state.

Apply the
[Operational Observability Review Hook](../../observation/execution-supervision/operational-observability/operational-observability-governance.md)
at Run, fan-in, integration, recovery, and periodic improvement boundaries.

Use event-driven blocking waits when the execution surface provides them.
Repeated `sleep` plus status reads are liveness probes, not progress, and must
not become the coordinator's normal supervision loop. Every declared wait names
its dependency or gate, decision owner, wake condition, and bounded next check.

## Pause, Resume, Rescope, And Stop

Use observations to produce recommendations. Reserve automatic hard stops for
stable safety invariants such as:

- policy or security violation;
- unresolved destructive target or missing required approval;
- active exclusive-write conflict;
- inability to attribute required validation;
- hard budget cap without an accepted override;
- repeated stop fingerprint with no new evidence and no safe fallback.

Every pause, block, rescope, cancellation, or stop decision records reason
codes, evidence refs, decision owner, reversibility, and resume conditions.
Resuming requires a fresh heartbeat and claim audit; it must not assume prior
leases are still valid.

## Checkpoints And Recovery

Create a session checkpoint:

- after readiness acceptance and before dispatch;
- after each meaningful output or validation boundary;
- before and after fan-in;
- before context compaction or reset;
- on pause, block, cancellation, or coordinator recovery;
- before session close or archival.

After a slice passes validation, apply
[Slice Delivery And Observability Governance](../session-slice-delivery/slice-delivery-observability-governance.md)
and the [Slice Delivery Checkpoint](../../../gates/hooks/slice-delivery-checkpoint/hook.json) before
recording the post-slice checkpoint. The session ledger stores the pattern
stack, adapter refs, accepted and rejected contributions, commit intent, commit
set or `no_commit` decision, slice summary, and metric snapshot.

Recovery replays canonical facts, compares the last event offset with
projections, marks stale assignments and claims, and asks the coordinator to
choose resume, transfer, cancel, rescope, or stop. Recovery must not infer that
an expired worker successfully completed or released ownership.

## External Practice References

The following sources support the operational direction; the concrete
`.collab/memory` hierarchy and schemas above are this architecture's
application of those ideas, not structures prescribed by the articles.

- [The Code Agent Orchestra](https://addyosmani.com/blog/code-agent-orchestra/)
  describes bounded teams, dependency-aware task coordination, isolated work,
  single-owner files, verification, and iteration limits.
- [Claude Code Swarms](https://addyosmani.com/blog/claude-code-agent-teams/)
  discusses leads, shared task state, mailbox coordination, task claiming, and
  the risk of overlapping file edits.
- [Long-running Agents](https://addyosmani.com/blog/long-running-agents/)
  argues for durable state outside model context, append-only session logs,
  structured handoffs, compaction, context reset, recovery, and verification.
- [Your parallel Agent limit](https://addyosmani.com/blog/cognitive-parallel-agents/)
  and [The Orchestration Tax](https://addyosmani.com/blog/orchestration-tax/)
  emphasize that human review, decision, and integration capacity limits useful
  parallelism.
- [Self-Improving Coding Agents](https://addyosmani.com/blog/self-improving-agents/)
  describes small implement-validate-record-reset loops and warns about naive
  concurrent coordination.
- [Agent Harness Engineering](https://addyosmani.com/blog/agent-harness-engineering/)
  treats state, context policy, hooks, sandboxing, recovery, traces, cost, and
  latency as harness responsibilities.
- [My LLM coding workflow going into 2026](https://addyosmani.com/blog/ai-coding-workflow/)
  recommends bounded work and branch or worktree isolation for parallel coding.
- [Agentic Code Review](https://addyosmani.com/blog/agentic-code-review/)
  supports evidence-based independent review and human-owned integration for
  higher-risk changes.

## Relationship To Other Loop Documents

Use [Plan Execution Efficiency Governance](../../document/plan-execution-readiness/plan-execution-efficiency-governance.md)
to decide whether parallel work is justified. Use
[Execution Provenance Governance](../../observation/execution-supervision/execution-provenance-governance.md) to bind
assignments to truthful execution evidence. Apply the
[Session Checkpoint Hook](../../../gates/hooks/session-checkpoint/hook.json) before dispatch and at
recovery, handoff, fan-in, validation, pause, and close boundaries.
Use [Slice Delivery And Observability Governance](../session-slice-delivery/slice-delivery-observability-governance.md)
to keep these checkpoints compatible with every selected or inferred workflow
architecture.
Use the
[Runtime Operation Convergence Contract](../../observation/post-completion-reconciliation/runtime-operation-convergence-contract.md)
to compare public runtime views before a completion claim.
