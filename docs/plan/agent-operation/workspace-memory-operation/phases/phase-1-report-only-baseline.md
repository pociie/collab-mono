# Phase 1: Report-Only Workspace Memory Baseline

## Purpose

Define and execute the first safe operating slice for cross-worktree
`.collab/memory` evidence without changing runtime persistence or importing any
peer state into the active root.

## Entry Evidence

- Roadmap: `docs/plan/agent-operation/workspace-memory-operation/workspace-memory-operation-roadmap.md`
- Base: `origin/integration@bee98fbc6f4e6cb5d85251fd39bc52cec37b0e37`
- Worktree: dedicated Orca task root
- Git branch: `agent/collab-memory-operation`
- Baseline: 54 worktrees, 25 memory roots, 248 files, eight divergent
  relative-path collisions, and 24 broad sensitive-marker candidates observed
  on 2026-08-14

## Active Slice

One serialized owner adds:

- a reusable evidence-backed knowledge page;
- workspace-memory operation governance and a future-run hook;
- a versioned report-only inventory/snapshot contract;
- a deterministic collector/checker with synthetic tests;
- a current-state problem/solution diagnostic;
- a concise root `AGENTS.md` route for later instructions;
- one local ignored namespaced capture after metadata and sensitivity checks.

## Owner, Scope, And Non-Scope

- Boundary owner: runtime operation governance.
- Source writer and synthesis owner: this task-root coordinator.
- Commit owner: this task-root coordinator after all validation settles.
- In scope: new additive documents, package files, tests, routing, and local
  ignored archive evidence.
- Non-scope: `session.db`, schema version 3, runtime services/adapters,
  projections, branch promotion, live session resumption, peer-memory merge,
  cleanup of existing worktrees, and publication of raw memory.

## Contract Placement

- Reusable meaning belongs in `artifacts/knowledge/operations/`.
- Normative operation rules belong in `artifacts/loop-architecture/core/` and
  `artifacts/loop-architecture/hooks/`.
- Machine-readable report-only shapes and tools belong in
  `artifacts/loop-architecture/package/workspace-memory-operation-contract/`.
- Current local diagnosis belongs in `docs/report/workspace-memory-operation/`.
- Stable future-run routing belongs as one concise rule in root `AGENTS.md`.
- Mutable or raw local capture bytes belong only in ignored
  `.collab/archive/worktree-memory/`.

## Work

1. Publish claims, sources, limitations, perspectives, retrieval cues, and
   invalidation rules for agentic workspace runtime memory.
2. Define state axes and the `inventory -> classify -> snapshot -> select ->
recover/publish -> settle` operation.
3. Implement provider-neutral manifest validation and a Git worktree collector
   that preserves source identity, relative paths, digests, stability, and
   collision variants.
4. Reject path traversal, symlink sources, active-root destinations, overwrite,
   and unacknowledged sensitive candidates.
5. Generate a sanitized current diagnostic and perform one safe local
   namespaced capture or record the exact blocking classification.
6. Update future-run routing without making the root instruction file a
   generated repository tour.

## Dependencies

- Existing runtime-session, work-history, handoff/resume, worktree-lifecycle,
  knowledge, and source-control contracts.
- Python 3 standard library only for the report-only package.
- Current Git worktree observation; optional Orca metadata is evidence but not
  required for deterministic package tests.

## Risks And Containment

- Secret proliferation: classify before materialization, log no values, and
  fail closed on high-confidence candidates unless an explicit local-only
  policy accepts them.
- Collision loss: preserve each source under a unique namespace and never
  resolve differing digests automatically.
- Stale evidence: hash before and after copy and record volatility.
- False completion: keep Git, contribution, session, assignment, control-plane,
  archive, and delivery states separate.
- Scope collision with active branches: prefer new paths and minimal routing
  edits; stop on an active owner of the exact target.

## Preflight Baseline

- Verify clean task worktree, exact HEAD/base, actual branch, and target.
- Run source-control governance check against `origin/integration`.
- Verify Python, Orca, Git, readiness analyzer, and repository validators.
- Treat observed pre-existing failures as baseline evidence, not as permission
  to edit unrelated modules.

## Tool Readiness

- Smoke-test `git`, `orca`, Python 3, the readiness analyzer, and the loop
  architecture checker before source mutation.
- The collector must run without Orca in deterministic fixture tests; live Orca
  metadata is an optional observation adapter, not a package dependency.
- A failed completion or archive capability stops that effect and leaves the
  metadata-only report available for review.

## Evidence And Context Capsule

The canonical evidence ledger is the versioned JSON inventory/capture manifest.
Tracked reports use only sanitized counts, source IDs, Git refs, relative paths,
digests, and finding codes. Raw content and machine-specific absolute paths do
not enter the reusable context capsule.

## Validation Ladder

```sh
python3 artifacts/loop-architecture/package/workspace-memory-operation-contract/scripts/test_workspace_memory_operation.py
python3 artifacts/loop-architecture/package/workspace-memory-operation-contract/scripts/check_workspace_memory_manifest.py artifacts/loop-architecture/package/workspace-memory-operation-contract/examples/workspace-memory-manifest.example.json
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
python3 artifacts/loop-architecture/scripts/check_links.py
npm run format:check
npm run typecheck
npm run fitness
git diff --check
```

The live collector first runs metadata-only. Archive mode runs only after the
metadata manifest passes the checker and sensitivity handling is explicit.

## Retry Policy

Correct one bounded failure and rerun its focused test. Then rerun every higher
validation layer invalidated by the correction. A repeated contract failure
triggers rescope or checker/profile extraction; it does not expand the active
slice indefinitely.

## Stop Conditions And Rollback

Stop on runtime schema changes, active-root mutation, missing provenance,
unresolved ownership, destination overwrite, unsafe path, symlink, secret
value, changed source during a required stable capture, or a required external
effect. Rollback is limited to an reviewed revert of additive tracked files;
local captures require separate content-aware retirement.

## Readiness

- Readiness path: guarded, because the slice crosses runtime, source-control,
  privacy, worktree, and knowledge boundaries.
- Readiness analyzer:
  `python3 artifacts/loop-architecture/scripts/review_plan_readiness.py docs/plan/agent-operation/workspace-memory-operation/phases/phase-1-report-only-baseline.md --format json`
- Decision owner: task-root coordinator.
- Enabled only after a tracked readiness decision records `ready` or
  `ready_with_warnings`.

## Completion Criteria

- Knowledge and normative boundaries are source-linked and discoverable.
- Example manifest passes the deterministic checker.
- Synthetic tests cover success, divergent collisions, unsafe paths,
  sensitivity gating, overwrite, and volatility handling.
- The current diagnostic reports actual observed counts and limitations.
- The local archive attempt cannot overwrite or mutate `.collab/memory`.
- Root routing applies to later Codex runs through `AGENTS.md` discovery.
- Focused and repository validation results are recorded.
- The branch contains one bounded validated Phase 1 commit and the worktree has
  no unsettled owned changes.
