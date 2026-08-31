# Agent And Loop Extraction Governance

## Purpose

This governance turns repeated, inspectable worktree and orchestration evidence
into reusable agent profiles and agent-loop packages without copying one chat,
provider behavior, live identifier, or accidental workaround into permanent
architecture.

## Extraction Units

- Extract an **agent profile** when the repeated unit is one stable
  responsibility with a consistent output, required evidence, skills, stop
  conditions, authority bounds, and reporting contract.
- Extract an **agent loop** when the repeated unit is coordination among
  multiple responsibilities with stable phases, dependency shape, messages,
  gates, checkpoints, fan-in, validation, and improvement signals.
- Extract a **skill** only when the reusable unit is a bounded procedure that a
  profile or loop selects. Do not turn a role name or historical prompt into a
  skill.
- Keep provider commands in adapter-specific skill references. Common profiles
  and loops remain provider-neutral.

## Evidence Threshold

A report-only candidate may be drafted after two independent executions or one
execution plus an existing accepted governance contract that demonstrates the
same stable responsibility. Promotion requires at least five accepted,
materialized uses across three Runs, two worktrees or contexts, two executor
identities, and one exercised failure or recovery path. Evidence must include
source refs, objective and plan revision, role/assignment refs, inputs, outputs,
validation, stop/escalation behavior, authority used, and observed drift. One
successful run is an example, not proof of broad reuse.

Current Orca worktree and Run history may support discovery by showing repeated
coordinator, review-only auditor, isolated writer, independent validator, and
integration-owner patterns. Counts, titles, comments, and terminal presence are
observations only. They do not prove acceptance, quality, ownership, or
authority without the corresponding receipts.

## Promotion Flow

1. Discover candidate behavior from sanitized Run, Task, Dispatch, worktree,
   contribution, and validation evidence.
2. Normalize terms through Engineering Ubiquitous Language Governance.
3. Separate stable responsibility from task-specific paths, ids, prompts,
   provider/model choice, and incident details.
4. Compare the candidate output contract with existing profiles and loops.
   Extend or compose an existing artifact when responsibilities overlap.
5. Draft the smallest profile or loop and mark it `report_only`.
6. Replay it against at least one prior evidence set and one current bounded
   execution. Record false matches, missing stop conditions, authority drift,
   and integration cost.
7. Obtain owner and independent validation acceptance before promotion.
8. Version breaking changes; preserve aliases and migration notes for existing
   loop bindings.

Every completed or settled runtime artifact bundle applies the
[Composition Improvement Review Hook](reusable-artifact-improvement-governance.md).
The hook may return `no_candidate`; it must still make the reuse decision
observable. A promotion candidate is a report-only handoff into this flow, not
an automatic source mutation.

## Spawn Contract

A reusable profile never spawns itself. A coordinator resolves the profile,
loop-local binding, user runtime selection, capability adapter, objective/plan
revision, exact scope, assignment authority, worktree policy, model-cost bounds,
and stop conditions. It then materializes a live assignment and Dispatch.

The spawn receipt binds the profile version and digest, loop version and digest,
objective and plan revision, assignment authority, worktree base, write and
semantic claims, evidence tier, adapters, model-cost envelope, revocation state,
and Dispatch ref. A provider worker id alone is not a spawn receipt.

When a task uses a dynamic loop or agent, the spawn receipt also binds the
validated blueprint and runtime artifact bundle digests. The blueprint remains
non-authoritative and the live assignment remains under `.collab/memory/**`.

Spawn is forbidden when required evidence or output is missing, the role would
duplicate an active owner, no isolated writer surface exists, the integration
or validation queue is over budget, the selected adapter is unsupported, or an
objective-change acknowledgement remains unresolved.

## Privacy And Retention

Never extract raw prompts, private reasoning, terminal transcripts,
credentials, personal data, provider continuation tokens, mutable worker ids,
or absolute user paths. Keep only opaque refs or digests needed for audit.
Published examples use synthetic or sanitized ids and must not carry replayable
authority.

## Drift And Retirement

Review a profile or loop when its output contract, recurring failure,
architecture pattern, provider compatibility, vocabulary, validation signal,
or authority model changes. Retire when no current package selects it, a newer
artifact fully replaces it, or evidence shows it creates more coordination and
review cost than value. Preserve the migration decision and prior refs.
