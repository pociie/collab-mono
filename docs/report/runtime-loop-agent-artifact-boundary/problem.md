# Runtime Loop And Agent Artifact Boundary: Problem Report

## Observation Boundary

- Status: selected repository mitigation
- Observed: `2026-08-14T15:16:42+09:00`
- Baseline: `main@cf72044b6d879cf9cc8e0603d85e593ecf49620a`
- Scope: `artifacts/{loop-architecture,agent-loop,agents,knowledge}`,
  `.agents`, `.collab`, recent Git history, and sanitized Orca worktree status
- Owner: loop-architecture and artifact-governance owners
- Plan: [Runtime Loop And Agent Artifacts Plan](../../plan/artifacts/runtime-loop-agent-artifacts-plan.md)

The observations below are a time-bound snapshot. Worktree/card/terminal counts
do not prove completion, acceptance, ownership, or authority. Raw prompts,
terminal transcripts, absolute worktree paths, runtime handles, credentials,
and private reasoning are excluded.

## Summary

The repository already has strong reusable loop, reusable agent, dynamic-agent,
runtime-memory, worktree, and extraction contracts. It lacks a symmetric
dynamic-loop contract and a first-class `.collab/artifacts` boundary for
sanitized generated composition artifacts. Consequently, mutable state,
generated reviewable artifacts, and reusable source can be described but not
represented as one coherent lifecycle.

## Evidence

| Observation                                      |         Sanitized result | Limitation                                                                                     |
| ------------------------------------------------ | -----------------------: | ---------------------------------------------------------------------------------------------- |
| Git/Orca managed worktrees                       |                       55 | quantity does not prove useful parallelism                                                     |
| Orca cards marked completed                      |                       41 | card state is a projection                                                                     |
| completed cards with a live terminal             |                       35 | terminal presence does not mean active work                                                    |
| worktrees with child lineage                     |                        7 | lineage does not select Git base or integration target                                         |
| reusable project agent profiles in authority map |                       30 | registration does not prove task coverage                                                      |
| dynamic-agent contract                           |                  present | blueprint is not a worker or dispatch                                                          |
| dynamic-loop contract                            |                   absent | existing reusable `loop.yaml` cannot encode one task's synthesized topology                    |
| `.collab/artifacts` contract                     |                   absent | `.collab/memory` and legacy `.collab.artifact` carry different, partially overlapping meanings |
| `.agents/skills/task-assignment`                 | duplicate discovery copy | canonical source already exists under `artifacts/agents`; retire the second owner path         |

Recent branch history also shows coordinator, isolated writer, validator,
integration owner, recovery, and post-completion patterns being added in
separate slices. That evolution supports composition from existing profiles,
but the resulting task-specific combination has no canonical artifact bundle.

## Problems

### P-RLA-001 — Mutable state and generated artifacts share no explicit seam

The current dynamic-agent contract sends blueprints, assignments, choices, and
observations collectively to `.collab/memory/**`. A blueprint and its validation
are reviewable generated artifacts; claims and session state are mutable runtime
facts. Treating both as one class complicates retention, replay, publication,
and settlement.

Acceptance: define `.collab/artifacts/**` as ignored, sanitized, immutable
per-bundle output, while `.collab/memory/**` remains the only active mutable
state root.

### P-RLA-002 — Dynamic agents are specified but dynamic loops are not

`dynamic-agent-blueprint/v1` covers a task-specific responsibility gap. No
equivalent record explains why reusable loops were insufficient, which workflow
pattern was synthesized, which phases/dependencies/gates bound it, or how it
terminates.

Acceptance: add a provider-neutral dynamic-loop blueprint with reuse-first gap
evidence, bounded topology, authority, instruction, worktree, validation,
termination, expiry, and promotion invariants.

### P-RLA-003 — Reusable/dynamic is an insufficient operating classification

Two entries can both be dynamic while differing materially in authority,
write isolation, topology, evidence role, sensitivity, retention, retry,
validation independence, and recovery requirements. Existing prose distributes
these axes across several contracts without one generated composition view.

Acceptance: require these orthogonal views in the dynamic loop and runtime
bundle rather than deriving them from names such as `coordinator`, `builder`,
or `dynamic`.

### P-RLA-004 — Post-completion reuse and promotion review is not observable

Extraction governance defines evidence thresholds, but an ordinary completed
run is not required to state whether it reused, should improve, remains
task-specific, or qualifies only as a report-only promotion candidate. One-off
patterns can therefore disappear without feedback or be copied prematurely.

Acceptance: every completed/settled runtime artifact bundle includes a
composition improvement review for loop, agent, and skill candidates;
automatic promotion remains forbidden.

### P-RLA-005 — `.agents` duplicates the canonical project agent source

The tracked `.agents/skills/task-assignment` tree delegates to the canonical
source-managed skill under `artifacts/agents/**`, while project instructions
already define the explicit invocation boundary. Keeping both paths creates a
second apparent ownership root and encourages task output to be placed beside
runtime discovery metadata.

Acceptance: remove `.agents/**`, validate the canonical skill and provider
metadata directly, and reserve `.collab/artifacts/**` for generated run
artifacts rather than reusable agent discovery.

### P-RLA-006 — Completion, retention, and settlement are conflated in practice

The snapshot contains many completed cards with retained live terminals and
worktrees. Retention can be valid evidence preservation, but it is not the same
as an active task, a settled resource, or a promotion candidate.

Acceptance: the bundle carries lifecycle state, resource settlement, retention
disposition, and reuse promotion independently and rejects completion claims
without a settlement/improvement record.

### P-RLA-007 — Agent output provenance stops at opaque producer names

A producer label or artifact path does not prove which workflow revision,
branch, worktree topology, loop, agent assignment, and mutable runtime state
created a result. Git and Orca each expose partial projections, but neither
alone supplies the cross-model join.

Acceptance: the bundle contains an explicit execution trace and rejects
unresolved components, worktree cycles, branch mismatches, output ownership
duplicates, and agent outputs without a traced assignment.

## Root Causes

- Reusable loop packages and dynamic agent blueprints evolved independently.
- Runtime memory correctly prioritized resumable state but did not own a
  publication-safe generated-artifact format.
- Legacy `.collab.artifact/**` mixed tool output, personal overlays, and run
  evidence, so the newer `.collab/**` boundary avoided defining another class.
- Promotion governance defined thresholds but not a mandatory per-run feedback
  artifact.
- Runtime discovery copies and runtime-generated agents shared similar names
  despite belonging to different ownership and retention semantics.

## Scope And Non-Scope

This report selects repository contracts, deterministic validators, generated
local examples, and documentation routing. It does not modify Orca or Codex
product behavior, automatically spawn workers, retire existing worktrees,
import peer memory, change Git branches, publish artifacts, or activate a hard
runtime gate.
