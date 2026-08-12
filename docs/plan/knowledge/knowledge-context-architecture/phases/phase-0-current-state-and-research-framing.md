# Phase 0: Current-state And Research Framing

- Phase ID: `phase-0-current-state-and-research-framing`
- Plan status: `completed`
- Plan ref: `docs/plan/knowledge/knowledge-context-architecture/knowledge-context-architecture-roadmap.md`
- Phase revision: `1`
- Owner: `knowledge-architecture-coordinator`
- Predecessor phase: `none`
- Successor phase: `phase-1-foundational-knowledge-publication`
- Canonical state ref: `.collab/memory/knowledge-context-architecture/phase-0/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Establish the current architecture baseline, gap inventory, evidence lanes, and
compatible plan before reusable knowledge is published.

## Entry Gate

The selected base and governing-contract digests in the roadmap are readable;
the root worktree baseline is clean; repository and Orca runtime identities are
known.

## Inputs And Evidence

Use `AGENTS.md`, architecture/agent-workflow owner documents, knowledge and
reference indexes/templates, the knowledge context package, loop hooks,
fitness scripts, current Git state, and the research source strategy.

## Owned Scope

- Current `artifacts/knowledge`, `docs/reference`, and knowledge-context
  contract inventory.
- Missing concept, metadata, lifecycle, evaluation, and operating controls.
- Source-family research assignments and fan-in criteria.
- Exact later-phase target paths and validation ladder.

## Non-Scope

No reusable knowledge publication, schema mutation, shared-index mutation,
production RAG implementation, or runtime lifecycle mutation.

## Allowed Task Kinds

Read-only inventory, source discovery, architecture analysis, and
`transition_only` after accepted synthesis.

## Execution Contract

The coordinator owns synthesis. Parallel researchers receive phase id,
revision, baseline, role, bounded questions, and a stable task fingerprint.
They return evidence only and do not edit tracked files.

## Observation

Capture baseline HEAD/tree/status, contract digests, current fields and checks,
source coverage, task/dispatch identities, conflicts, and unknowns.

## Completion Contract

Complete when the roadmap, every phase plan, research source strategy, current
gap inventory, role topology, and exact Phase 1 inputs are accepted and the
plan-document checker passes.

## Stop Conditions

Stop on dirty ownership, writer overlap, unverifiable owner documents,
orchestration incapability, source-family collapse, or plan/checker rejection.

## HITL Conditions

Require a human decision if the requested boundary conflicts with an existing
owner document, if sensitive evidence must be retained, or if the design would
change product/module authority.

## Worker Settlement

All research workers are read-only. Before transition, each dispatch is
completed or explicitly failed, no question/escalation remains, and no worker
has a tracked-path claim.

## Validation

Run the phase-plan checker, plan-readiness report, Git status/baseline checks,
and read-only verification of every cited local owner document.

## Retry And Replan

The fingerprint is question + source family + baseline digest. Repeat a failed
lane at most twice only with changed evidence; unresolved scope or authority
conflict routes to a revised plan.

## Blocked External Policy

The blocker owner is the unavailable source or runtime capability owner. Bind
its observation digest and reassess only when that digest changes.

## Transition And Successor

The coordinator may select Phase 1 only after a digest-bound synthesis records
accepted research lanes, unresolved limitations, settled workers, and passing
plan validation.

## Rollback

Supersede the plan revision or remove only unaccepted Phase 0 planning paths.
Do not change runtime projections, Git history, or unrelated documents.

## Evidence

Retain the selected baseline, contract digests, plan-check report, Orca
Run/Task/Dispatch refs, and sanitized research synthesis refs.

- Accepted synthesis:
  [current-state-gap-inventory.md](../current-state-gap-inventory.md)
- Research Tasks: `task_ddd870035cda`, `task_97e29efb7f9e`,
  `task_2f1edb9ae8e1` in Run `run_d337ae4fb780`
- Worker results required coordinator recovery after startup/tool capability
  defects; the inventory records the operational limitation.

## Outputs

Produce the roadmap, four phase contracts, research strategy, gap inventory,
source assignments, and Phase 1 transition evidence.
