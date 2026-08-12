# Event-Driven Orchestration Supervision Roadmap

- Plan status: `completed`

## Plan Contract

- Objective: supervise Orca assignments through canonical events, activate one
  read-only bottleneck inspector only after a repeated no-progress
  fingerprint, and route material decisions through resumable HITL.
- Owner: `artifacts/agent-loop/operation/issue-worktree-orchestration` composed
  with the existing `execution-supervision` operation.
- Accepted base: `1e4989bc73700507052c1868bbcea8dbdd49a941`.
- GitHub work item: `pociie/collab-mono#67`.
- Control strength: report-only. No script in this plan may dispatch, stop, send
  terminal input, resolve a gate, mutate Git, or grant authority.
- Runtime state: Run, Task, Dispatch, Delivery, checkpoint, inspector and HITL
  state belongs in `.collab/memory/**` or the runtime ledger, never this plan.

## Phase Ordering

1. [Policy and agent binding](phases/10-policy-and-agent-binding.md)
2. [Checkpoint router and fixtures](phases/20-checkpoint-router-and-fixtures.md)
3. [Validation and delivery](phases/30-validation-and-delivery.md)

Each phase is independently executable and digest-bound. A later phase may
start only from an accepted transition record after predecessor workers,
claims, and the integration checkout settle.

## Global Stop Conditions

- completion inferred from terminal state, heartbeat or elapsed duration;
- an inspector receives source-write, worker-control or gate authority;
- timeout alone activates an inspector;
- more than one inspector is active for a Run;
- an equivalent failed Task is redispatched without a changed fingerprint,
  owner, strategy or environment;
- raw prompts, reasoning, transcripts, credentials or provider payloads enter
  source-controlled evidence.

## Completion Contract

Completion requires validated loop and agent bindings, deterministic
checkpoint routing with the recorded startup-stall regression, source and
knowledge documentation, repository fitness, settled Orca worker resources,
and a draft pull request. `worker_done` alone is not acceptance.

## Delivery Record

- Draft pull request: `pociie/collab-mono#68`.
- Issue #67 remains open for runtime enforcement promotion and shadow DoD.
