# Workspace Memory Operation Roadmap

## Purpose

This roadmap establishes how ignored, workspace-local `.collab/memory` state
is discovered, compared, preserved, selected for recovery, and converted into
reusable knowledge across Orca worktrees and Codex runs. It extends, but does
not replace, Runtime Work Session Governance, Worktree Lifecycle Governance,
or the Work History, Checkpoint, And Recovery Contract.

The protected behavior is simple: one worktree keeps one canonical active
runtime root, while cross-worktree history remains provenance-preserving,
non-authoritative evidence until an explicit recovery or publication decision
accepts it.

## Source Documents And Skills

- `AGENTS.md`
- `artifacts/loop-architecture/skill/loop-operation/SKILL.md`
- `artifacts/loop-architecture/skill/loop-plan-generation/SKILL.md`
- `artifacts/loop-architecture/core/runtime-work-session-governance.md`
- `artifacts/loop-architecture/core/worktree-lifecycle-governance.md`
- `artifacts/loop-architecture/package/work-history-checkpoint-recovery-contract.md`
- `artifacts/loop-architecture/package/session-handoff-resume-contract.md`
- `artifacts/loop-architecture/core/source-control-governance.md`
- `artifacts/loop-architecture/core/branch-operation-governance.md`
- the version-matched Orca CLI guide observed through `orca skills get orca-cli`
- official OpenAI documentation for AGENTS.md discovery and Codex worktrees
- official Git `git-worktree` documentation

## Module Role

The workspace-memory operation owns report-only discovery and safe local
preservation of runtime-memory evidence across worktrees. It produces
digest-bound inventories, collision classifications, privacy findings, and
namespaced snapshots that a human or accepted recovery workflow can inspect.

## Non-Responsibilities

- It does not replace `.collab/memory/session.db` as the canonical ledger.
- It does not merge, import, or copy peer memory into an active runtime root.
- It does not infer session completion from Orca card status, terminal state,
  Git cleanliness, branch reachability, or a file timestamp.
- It does not change runtime schema version 3, migration behavior, projections,
  branch state, worktree state, provider state, or external effects.
- It does not publish raw or secret-bearing memory into tracked artifacts.

## Current Pressure

The 2026-08-14 local baseline observed 54 Git/Orca worktrees, 25 ignored
`.collab/memory` roots, 248 files, and eight same-relative-path collisions. All
eight collisions had different digests. The active root contained only 19
files, so looking at the current checkout alone could not describe the local
runtime history. Orca lifecycle labels, terminals, Git branches, commits, and
memory files also disagreed often enough that no single one can be the
completion or resume authority.

## Target State

```text
active worktree
  .collab/memory/                   canonical runtime root
  .collab/archive/worktree-memory/ local ignored snapshots
    <capture-id>/
      manifest.json                provenance + digests + classifications
      sources/<source-id>/memory/  optional namespaced bytes

tracked repository
  artifacts/knowledge/**           sanitized reusable knowledge
  docs/reference/**                project operating knowledge
  docs/report/**                   bounded diagnostic and solution record
```

An inventory is evidence. A snapshot is a preservation artifact. A recovery
anchor or handoff is an accepted runtime fact. A knowledge page is a sanitized
publication. These are distinct contracts.

## Capability And Ownership Classification

- Capability: workspace runtime-memory observation and preservation.
- Boundary owner: runtime operation governance with source-control and
  worktree-lifecycle owners as required collaborators.
- Evidence owner: the selected task-root coordinator for this report-only
  baseline.
- Integration owner: the task-root branch owner under the explicit branch
  operation contract.

## Phase Roadmap

| Phase | Document                                                                     | State                 | Outcome                                                                           |
| ----- | ---------------------------------------------------------------------------- | --------------------- | --------------------------------------------------------------------------------- |
| 1     | [Report-only baseline](phases/phase-1-report-only-baseline.md)               | selected active slice | Knowledge, contract, checker, collector, diagnostic, and future-run routing       |
| 2     | [Ledger and adapter adoption](phases/phase-2-ledger-and-adapter-adoption.md) | deferred              | Accepted schema/runtime integration after guarded migration authority             |
| 3     | [Enforcement and settlement](phases/phase-3-enforcement-and-settlement.md)   | deferred              | Promotion criteria, runtime enforcement, adoption evidence, and retirement policy |

Only Phase 1 is enabled by this branch. Later phases require a new readiness
decision, a new bounded branch, and their own predecessor evidence.

## Active Slice

The selected active slice is `workspace-memory-operation/phase-1` and is
defined only by the Phase 1 document. It is an additive, report-only
cross-boundary baseline with one serialized writer. No subagents or parallel
source writers are selected.

## Dependencies And Preconditions

- Exact base: `origin/integration` at `bee98fbc6f4e6cb5d85251fd39bc52cec37b0e37`.
- Dedicated Orca worktree with actual Git branch
  `agent/collab-memory-operation`.
- Clean preflight and no unresolved ownership on the selected worktree.
- Existing schema/runtime migration plan remains authoritative for runtime
  persistence.
- Any live-memory materialization must remain inside the task worktree's
  ignored `.collab/archive/worktree-memory` root.

## Evidence Strategy And Context Budget

The canonical evidence ledger for Phase 1 is the generated inventory manifest
plus Git/Orca observation receipts recorded in the diagnostic report. The
Markdown summary is a generated view. Context capsules include only counts,
identities, refs, digests, classifications, and bounded findings; raw memory
content is not propagated into plans, reports, or model prompts.

The task uses one local owner and no delegated context budget. If a successor
delegates work, each assignment receives only the relevant phase document,
contract version, source identifiers, collision findings, and validation
receipt refs.

## Validation Ladder And Retry Policy

1. Focused unit tests for the inventory/checker package and synthetic fixtures.
2. Live report-only collection against the current Git worktree inventory.
3. Package/schema/example and documentation link/format checks.
4. `npm run typecheck` and `npm run fitness` because the slice adds a reusable
   cross-boundary governance contract.
5. Git diff, worktree settlement, and explicit delivery review.

After a correction, rerun only the failed focused layer and any invalidated
higher layers. Rerun the full ladder before delivery. Existing unrelated
failures are recorded with attribution and do not authorize widening the
slice.

## Tool Readiness

Phase entry requires working `git`, `orca`, Python 3, the loop readiness
analyzer, and repository validation commands. Archive materialization must
first pass metadata-only discovery and sensitive-content classification.

## Stop Conditions And Rollback

Stop and rescope if the implementation requires runtime schema mutation,
alternate active roots, direct projection edits, peer-memory import, secret
publication, branch/worktree mutation, or an unowned overlapping write. A
failed materialization remains a local capture failure; it must not partially
activate or replace `.collab/memory`.

Rollback for Phase 1 is removal of the new tracked additive contract through a
reviewed source-control change. Local snapshots are task-owned ignored
artifacts and may be retired only after their manifest, sensitivity state, and
successor need are reviewed.

## Branch Operation Contract

- Base branch: `origin/integration`
- Base commit: `bee98fbc6f4e6cb5d85251fd39bc52cec37b0e37`
- Work branch: `agent/collab-memory-operation`
- Source-control mode: `new_worktree_from_remote_base`
- Worktree policy: dedicated isolated task root
- Branch scope: Phase 1 only
- PR target: `integration`
- Commit policy: one bounded Phase 1 commit after validation
- Push and PR creation: require explicit final delivery readiness and exact
  provider re-read

## Completion Criteria

Phase 1 is complete only when its document's criteria pass, a local inventory
and namespaced preservation attempt have bounded receipts, the diagnostic
records current findings without raw sensitive content, the future-run route
is discoverable, and the worktree is settled. Roadmap completion is not
claimed until Phases 2 and 3 receive separate accepted decisions.
