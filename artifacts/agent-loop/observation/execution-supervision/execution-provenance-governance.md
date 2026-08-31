# Execution Provenance Governance

## Purpose

Execution provenance governance defines how a selected loop architecture pattern
is proven to have operated.

It connects report-only workflow design to concrete run evidence without binding
common loop architecture to one agent provider, terminal runtime, or task
manager.

Use this document when a loop plan or package selects role-based execution,
parallel workers, subagents, orchestration, dispatch waves, or fan-out/fan-in
synthesis.

## Core Rule

An architecture pattern is not executed merely because it is named.

A role-based workflow counts as executed only when:

- the execution surface is selected and recorded;
- each selected role has a required output artifact;
- each completed role output records execution provenance;
- worker or subagent output is materialized into the required artifact;
- fan-in synthesis classifies completed, coordinator-executed, declared,
  blocked, and deferred role outputs;
- validation evidence checks the same artifacts used for completion claims.

If these conditions are missing, keep the workflow candidate report-only or
record the missing role as `declared_not_executed`.

## Execution Surfaces

Common execution surfaces:

| Surface                  | Use when                                                                      | Required provenance                                                                                       |
| ------------------------ | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `orca_orchestration`     | Supervised multi-agent task and dispatch provenance is required.              | Orca task id, dispatch id, worker completion signal, and dispatch or task verification.                   |
| `codex_subagent`         | Codex subagents can review independent evidence or produce bounded artifacts. | Subagent id, delegated prompt summary, completion summary, and files or report output.                    |
| `local_coordinator_only` | Workers are unavailable, inappropriate, or the selected slice is small.       | Coordinator execution note, reason independent workers were not used, and locally produced role artifact. |

Context packages may define narrower execution surfaces, but they should map back
to one of these categories before completion is claimed.

## Worker Startup Evidence

Terminal creation and input transport are not worker readiness. Record startup
as progressive evidence:

```text
terminal_created
  -> agent_started
  -> authenticated
  -> runtime_ready
  -> input_submitted
  -> task_acknowledged
  -> heartbeat_active
  -> executing
  -> settled
```

An `input_accepted` receipt proves only that the runtime accepted transport. A
worker becomes execution-ready after a task acknowledgement or equivalent
provider-attested event. Apply a bounded first-ack timeout and heartbeat policy.
On timeout, recover or replace only that dispatch; do not reset the Run or infer
that the task failed.

The acknowledgement must bind the exact Task, Dispatch, worker/process
incarnation, and instruction revision or digest. A default prompt, unrelated
terminal input, or acknowledgement of another revision is not Task
acknowledgement.

Preserve the completion and settlement edges separately:

```text
output delivery -> worker_done acceptance -> Dispatch terminal
  -> terminal disposition -> resource release, retention, or transfer
```

`worker-stop` is containment, not completion or release. Terminal absence does
not create a release receipt. When release is rejected after a Dispatch becomes
inactive, preserve the rejection code and classify lifecycle divergence until a
provider/runtime owner reconciles the remaining row or proves a terminal
disposition with owner and wake evidence.

## Independent Outcome Axes

Record these axes separately:

- execution outcome: whether the assigned procedure ran;
- delivery or lifecycle outcome: whether completion evidence was accepted and
  routed;
- validation verdict: whether the candidate passed review;
- phase acceptance: whether the authorized coordinator accepted the exact
  revision and digest;
- publication or integration outcome: whether accepted material was delivered.

`blocked` means an external condition prevents meaningful progress. When
execution succeeded but completion transport was rejected, retain the
execution success and record `transport_failed` or `lifecycle_rejected`
separately. Do not rewrite a successful contribution as a domain blocker or use
transport recovery as acceptance evidence.

## Provenance Packet Fields

Every completed role finding packet should include an `execution_provenance`
section.

Minimum fields:

- `execution_surface`;
- `agent_composition_ref`;
- `agent_binding_ref`;
- `responsibility_class`;
- `profile_source_chain`;
- `authority_mode`;
- `coordinator_mode`;
- `executor`;
- `task_or_agent_ref`;
- `work_session_ref`;
- `assignment_ref`;
- `correlation_id`;
- `causation_id`;
- `started_at`;
- `completed_at`;
- `read_evidence_refs`;
- `ownership_claim_refs`;
- `checkpoint_refs`;
- `output_materialization_refs`;
- `validation_refs`;
- `handoff_publication_refs`;
- `handoff_acceptance_refs`;
- `ownership_transfer_refs`;
- `files_written`;
- `provenance_check`.

Record local validation, subtree acceptance and final integration as distinct
events with their binding refs. A worker completion signal or coordinator
summary cannot replace any of those transitions.

These fields may live in one canonical structured run ledger. A role artifact
may reference the matching ledger entry instead of duplicating every field,
provided the reference is stable, reviewable, and included in fan-in. Context
packages may require additional fields, but they must freeze that contract
before dispatch and keep it proportional to execution risk.

Examples:

```md
## execution_provenance

- execution_surface: orca_orchestration
- executor: runtime-app-surface-reviewer
- task_or_agent_ref: task <id>, dispatch <id>
- started_at: 2026-07-19T10:00:00Z
- completed_at: 2026-07-19T10:20:00Z
- files_written: docs/plan/example/03-runtime-app-surface-finding-packet.md
- provenance_check: dispatch-show verified
```

```md
## execution_provenance

- execution_surface: codex_subagent
- executor: config-infra-reviewer
- task_or_agent_ref: agent <id>
- started_at: 2026-07-19T10:00:00Z
- completed_at: 2026-07-19T10:12:00Z
- files_written: docs/plan/example/05-config-infra-finding-packet.md
- provenance_check: wait_agent completed
```

## Dispatch Wave Contract

Role-based fan-out/fan-in work should be planned as dispatch waves.

Recommended wave shape:

| Wave | Purpose                  | Rule                                                                                   |
| ---- | ------------------------ | -------------------------------------------------------------------------------------- |
| 0    | Shared evidence          | Produce shared inventory or context packet before independent role review starts.      |
| 1    | Independent role review  | Run bounded reviewers in parallel when their evidence and write scopes do not overlap. |
| 2    | Fan-in synthesis         | Aggregate role outputs and classify findings before implementation proceeds.           |
| 3    | Implementation           | Apply only findings accepted by fan-in, in bounded slices.                             |
| 4    | Validation and reporting | Map validation evidence back to completion criteria and provenance requirements.       |

Plans may add more waves, but they should not skip shared evidence, role output,
fan-in, or validation waves when claiming role-based execution.

## Fan-In Execution Matrix

Fan-in reports for role-based execution should include an execution matrix.

Recommended shape:

```md
## execution_matrix

| Role | Expected artifact | Execution surface | Task or agent ref | Status |
| ---- | ----------------- | ----------------- | ----------------- | ------ |
```

Allowed status values:

- `completed`: artifact exists, provenance is recorded, and the finding was
  synthesized by fan-in;
- `coordinator_executed`: coordinator produced the role output without an
  independent worker;
- `declared_not_executed`: role was declared but not run, with reason, owner,
  and next slice;
- `blocked`: role could not complete because required evidence or execution
  mechanism was unavailable;
- `deferred`: role is intentionally moved to a later slice.

Do not use `completed` for a role whose output exists only as terminal text,
chat summary, or subagent completion text. The output must be materialized into
the required artifact.

## Artifact Materialization Rule

Worker, subagent, and coordinator outputs become loop evidence only after they
are written to the artifact named by the role or phase output contract.

Raw terminal output, chat messages, task status, or validation success can
support the artifact, but they do not replace it.

Worker completion and ownership release are separate facts. A completed worker
must not implicitly release, transfer, or expand its write scope. The canonical
ledger records output materialization and validation before a coordinator
releases or transfers the matching claims.

When a worker returns useful findings without editing the expected artifact, the
coordinator may materialize those findings into the artifact and mark the role
as `coordinator_executed` or record the worker output as supporting evidence.
The fan-in report should make that distinction explicit.

## Canonical Ledger And Projection Rule

Prefer one append-only or structured ledger for role state, timestamps, output
refs, validation refs, failures, and coordinator recovery. Human-readable
finding packets, fan-in reports, and validation summaries may be generated or
referenced projections of that ledger.

- Do not copy identical lifecycle facts into several mandatory documents.
- Do not require every worker to reread every historical projection.
- Record a rejected completion signal once and reference it from later views.
- Do not add mandatory provenance fields after work has started; revise the
  contract for the next run or stop and explicitly migrate the current run.
- Small coordinator-owned slices should not create parallel-style lifecycle
  artifacts solely for appearance.

Before a long role-based run, smoke-test the selected execution surface's dispatch,
output materialization, and completion signal. If a systemic capability fails,
use the predefined fallback rather than repeating equivalent worker attempts.

When the runtime uses `.collab/memory`, bind provenance to the work session and
assignment records defined by
[Runtime Work Session Governance](../../work/session-handoff-resume/runtime-work-session-governance.md). Agents
may read published peer outputs, but a peer output ref does not authorize edits
to the peer's files or output root.

## Completion Claims

A loop completion claim that depends on role-based execution should reference:

- selected execution surface;
- required role artifacts;
- execution matrix;
- fan-in synthesis artifact;
- validation report;
- unresolved, blocked, or deferred role outputs.

For `orca_orchestration`, include task and dispatch verification summaries.

For `codex_subagent`, include subagent ids and completion summaries.

For `local_coordinator_only`, include the reason parallel execution was not used
and which artifacts the coordinator produced directly.

## Anti-Patterns

| Finding                             | Response                                                                                                 |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `pattern_without_execution_surface` | Select and record an execution surface before claiming the pattern ran.                                  |
| `provenance_missing`                | Keep the role incomplete or coordinator-executed until provenance is recorded.                           |
| `subagent_output_not_materialized`  | Write the output into the required artifact before result reconciliation uses it as completion evidence. |
| `worker_done_without_artifact`      | Treat worker completion as supporting evidence only; require the output artifact.                        |
| `execution_matrix_missing`          | Add a fan-in execution matrix before completion.                                                         |
| `local_work_claimed_as_parallel`    | Mark the role `coordinator_executed` instead of independent or parallel completion.                      |
| `duplicated_provenance_views`       | Consolidate repeated lifecycle facts into a canonical ledger and reference or generate views.            |
| `late_provenance_contract_change`   | Stop retrofitting fields; freeze the contract before dispatch or migrate explicitly.                     |
| `systemic_completion_retry`         | Switch to the predefined fallback after a bounded capability retry.                                      |
| `worker_completion_releases_claim`  | Materialize and validate output, then record an explicit coordinator release or transfer.                |
| `peer_reference_used_as_ownership`  | Keep the peer artifact read-only until a recorded ownership transfer is accepted.                        |
| `input_transport_claimed_ready`     | Require task acknowledgement or equivalent attested startup evidence before execution-ready.             |
| `transport_failure_as_blocker`      | Preserve execution outcome and record delivery/lifecycle failure on its own axis.                        |
| `acceptance_claimed_as_publication` | Keep phase acceptance separate from publication, integration, and session close.                         |

## Relationship To Other Loop Documents

Use [Pre-Route Workflow Resolution](../../../loop-architecture/components/execution-routing/pre-route-workflow-resolution.md) to decide
whether a phase needs role-based architecture and which pattern applies.

Use [Agent Composition Governance](../../../agents/spec/agent-composition-governance.md) to define
role selection and role output contracts.

Use [Runtime Work Session Governance](../../work/session-handoff-resume/runtime-work-session-governance.md) for
multiple session identity, assignment isolation, workspace-wide claims,
handoffs, checkpoints, and recovery.

Use the
[Phase Workflow Composition Contract](../../../workflows/spec/phase-workflow-composition/contract.md)
to bind the selected Loop, Workflow pattern, Agent Architecture, Gate,
capability, execution, delivery, evidence, and convergence owners without
copying their semantics into one phase record.
