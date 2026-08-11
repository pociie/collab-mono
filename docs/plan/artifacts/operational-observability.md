# Operational Observability And Improvement Plan

Status: active implementation plan for the PR 57 observability increment.

## Objective

Add provider-neutral operational metrics, source-quality semantics, review
guidance, and report-only tooling to `artifacts/loop-architecture` so Orca and
engineering history can support stable operation and bounded improvement
without becoming an activity score or an automatic authority surface.

## Priority

1. Preserve facts, populations, limitations, privacy, and authority separation.
2. Establish a common metric catalog aligned with existing final-report
   families.
3. Record an honest Orca history baseline and its measurement gaps.
4. Add a deterministic checker and review hook.
5. Connect the issue/worktree loop and semantic contribution tracking.
6. Create a runtime instrumentation issue rather than pretending snapshot
   queries provide event-complete telemetry.

## Baseline Findings

The 2026-08-11 read-only Orca snapshot contained 28 Runs, 554 Tasks, 232
supervised worker resources, and 55 worktrees. It exposed useful inventory but
also significant correlation and lifecycle gaps:

- 39 worktrees were `in-progress`, 10 `in-review`, 6 `completed`, and none
  archived;
- only 3 worktrees had an issue link, none had a PR link, and 1 had a structured
  linked work item;
- 249 Tasks lacked process-incarnation provenance;
- 231 of 232 worker resources were retained; 179 had no release request and
  148 retained resources had no reason;
- terminal Task timestamps provided a distribution but did not prove queue,
  active work, block, review, or settlement time.

The baseline supports a data-quality and settlement improvement hypothesis. It
does not support productivity ranking or a claim that retained resources are
still executing.

## Deliverables

- common operational observability governance;
- operational observation snapshot schema and metric catalog;
- Orca history baseline example;
- report-only checker and tests;
- operational observability review hook;
- issue/worktree orchestration metric mappings;
- semantic reconciliation update;
- [GitHub issue 60](https://github.com/pociie/collab-mono/issues/60) for runtime
  event, correlation, settlement, exporter, and report-only shadow
  implementation.

## Validation

- schema and semantic checker tests;
- strict validation of the Orca example;
- loop links, registry, architecture, and agent-loop checks;
- changed-file formatting and `git diff --check`;
- root typecheck and fitness because the common architecture surface changes.

## Non-Goals

- no production telemetry activation;
- no external dashboard deployment;
- no collection of prompts, transcripts, source contents, credentials, or
  private reasoning;
- no individual or provider leaderboard;
- no automatic threshold enforcement, Task mutation, worker stop, or PR merge.
