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

- the execution mode is selected and recorded;
- each selected role has a required output artifact;
- each completed role output records execution provenance;
- worker or subagent output is materialized into the required artifact;
- fan-in synthesis classifies completed, coordinator-executed, declared,
  blocked, and deferred role outputs;
- validation evidence checks the same artifacts used for completion claims.

If these conditions are missing, keep the workflow candidate report-only or
record the missing role as `declared_not_executed`.

## Execution Modes

Common execution modes:

| Mode                     | Use when                                                                      | Required provenance                                                                                       |
| ------------------------ | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `orca_orchestration`     | Supervised multi-agent task and dispatch provenance is required.              | Orca task id, dispatch id, worker completion signal, and dispatch or task verification.                   |
| `codex_subagent`         | Codex subagents can review independent evidence or produce bounded artifacts. | Subagent id, delegated prompt summary, completion summary, and files or report output.                    |
| `local_coordinator_only` | Workers are unavailable, inappropriate, or the selected slice is small.       | Coordinator execution note, reason independent workers were not used, and locally produced role artifact. |

Context packages may define narrower execution modes, but they should map back
to one of these categories before completion is claimed.

## Provenance Packet Fields

Every completed role finding packet should include an `execution_provenance`
section.

Minimum fields:

- `execution_mode`;
- `executor`;
- `task_or_agent_ref`;
- `started_at`;
- `completed_at`;
- `files_written`;
- `provenance_check`.

Examples:

```md
## execution_provenance

- execution_mode: orca_orchestration
- executor: runtime-app-surface-reviewer
- task_or_agent_ref: task <id>, dispatch <id>
- started_at: 2026-07-19T10:00:00Z
- completed_at: 2026-07-19T10:20:00Z
- files_written: docs/plan/example/03-runtime-app-surface-finding-packet.md
- provenance_check: dispatch-show verified
```

```md
## execution_provenance

- execution_mode: codex_subagent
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

| Role | Expected artifact | Execution mode | Task or agent ref | Status |
| ---- | ----------------- | -------------- | ----------------- | ------ |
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

When a worker returns useful findings without editing the expected artifact, the
coordinator may materialize those findings into the artifact and mark the role
as `coordinator_executed` or record the worker output as supporting evidence.
The fan-in report should make that distinction explicit.

## Completion Claims

A loop completion claim that depends on role-based execution should reference:

- selected execution mode;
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

| Finding                            | Response                                                                                  |
| ---------------------------------- | ----------------------------------------------------------------------------------------- |
| `pattern_without_execution_mode`   | Select and record an execution mode before claiming the pattern ran.                      |
| `provenance_missing`               | Keep the role incomplete or coordinator-executed until provenance is recorded.            |
| `subagent_output_not_materialized` | Write the output into the required artifact before fan-in uses it as completion evidence. |
| `worker_done_without_artifact`     | Treat worker completion as supporting evidence only; require the output artifact.         |
| `execution_matrix_missing`         | Add a fan-in execution matrix before completion.                                          |
| `local_work_claimed_as_parallel`   | Mark the role `coordinator_executed` instead of independent or parallel completion.       |

## Relationship To Other Loop Documents

Use [Pre-Route Workflow Resolution](pre-route-workflow-resolution.md) to decide
whether a phase needs role-based architecture and which pattern applies.

Use [Agent Composition Governance](agent-composition-governance.md) to define
role selection and role output contracts.

Use [Loop Phase Workflow Candidate](../package/loop-phase-workflow-candidate.md)
to record execution modes, dispatch plans, provenance requirements, required
artifacts, and completion evidence at the phase-contract level.
