# Six-Mode Engineering Operation Roadmap

- Plan ID: `six-mode-engineering-operation`
- Plan status: `active`
- Owner: `six-mode-operation-coordinator`
- Selected base: `2b7c20cc5a01ca4f16f1e92400c35ef5c42f57a7`
- Selected worktree: `judangs/six-mode-engineering-operation`
- Canonical state namespace: `.collab/memory/six-mode-engineering-operation/`
- Evidence strategy: `canonical evidence ledger under the canonical state namespace`

## Objective

Make the six AI execution modes practical for this repository without letting
mode names grant authority. Reconcile the existing report-only implementation
with current branch and worktree state, close its planning-contract gap, prove
agent-architecture activation and recovery behavior, then adopt it through a
bounded shadow operation before any enforcement or external delivery decision.

This roadmap records ordering only. Each linked phase document is the
executable contract. Mutable attempts, acknowledgements, checkpoints,
validation, integration, worker, and resource state remain outside
`docs/plan/**` in the canonical state namespace.

## Selected Slice

The only selected execution slice is
[Phase 0: Predecessor And Baseline Reconciliation](./phases/phase-0-predecessor-and-baseline-reconciliation.md).
It is a read-only `investigation` inside a checkpointed `loop`, executed by one
local coordinator. It may establish facts and a dependency decision; it may not
edit the mode contract, dispatch workers, integrate branches, push, or publish.

No later phase becomes ready from this roadmap row. Phase 0 must first produce
a digest-bound transition record after the selected worktree and every observed
predecessor resource settle.

## Preconditions And Dependencies

The selected base is the report-only six-mode operation candidate at
`2b7c20cc5a01ca4f16f1e92400c35ef5c42f57a7`. It contains the common operation
governance, machine-readable catalog, reusable knowledge, project reference,
and report-only checks. Pull request #88 is its semantic predecessor; this plan
does not infer merge, push, or target-branch authority from that relation.

The domain-team operation lane at
`11ccb8c29056789b17471f1fd19f090b13c35980` touches adjacent knowledge and
reference surfaces. Phase 0 must classify path and semantic overlap and choose
one explicit order: wait for it, rebase after it, integrate its accepted tree,
or fence all overlapping paths. Parallel source writing is blocked until that
decision and the shared-worktree preflight are accepted.

Before external delivery, the integration owner must resolve the repository,
Git base, push remote, and pull-request target through branch-operation
governance. Orca lineage, a remote name, or this plan's selected base is not
sufficient delivery evidence.

## Phase Sequence

| Order | Phase                                          | Contract                                                                                                                        | Selected status | Primary mode                       | Intended architecture                                                |
| ----- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | --------------- | ---------------------------------- | -------------------------------------------------------------------- |
| 0     | predecessor and baseline reconciliation        | [phase-0-predecessor-and-baseline-reconciliation.md](./phases/phase-0-predecessor-and-baseline-reconciliation.md)               | selected        | `investigation` in a `loop`        | local `pipeline`                                                     |
| 1     | contract and artifact-responsibility hardening | [phase-1-contract-and-artifact-responsibility-hardening.md](./phases/phase-1-contract-and-artifact-responsibility-hardening.md) | planned         | `loop`                             | serialized-writer `pipeline` plus bounded `generator_validator`      |
| 2     | mode and agent-architecture validation         | [phase-2-mode-and-agent-architecture-validation.md](./phases/phase-2-mode-and-agent-architecture-validation.md)                 | planned         | `orchestration`                    | bounded `fan_out_fan_in` after capability smoke                      |
| 3     | shadow operation and recovery drill            | [phase-3-shadow-operation-and-recovery-drill.md](./phases/phase-3-shadow-operation-and-recovery-drill.md)                       | planned         | `orchestration` with nested `loop` | static `fan_out_fan_in`; coordinator-only fallback before activation |
| 4     | acceptance, integration, and settlement        | [phase-4-acceptance-integration-and-settlement.md](./phases/phase-4-acceptance-integration-and-settlement.md)                   | planned         | `loop`                             | one integration-owner `pipeline`                                     |

## Active-Slice Readiness

Phase 0 has one boundary owner and one active attempt limit. Its non-scope,
dependencies, baseline preflight, completion criteria, retry policy, stop
conditions, and rollback boundary are defined in its phase contract. The
coordinator must still make and record a readiness decision; a report-only
checker does not select or advance the phase.

The first readiness review must bind:

- the selected plan and phase revision digests;
- the exact candidate commit and tree;
- current `AGENTS.md` and architecture owner-document digests;
- PR #88 and domain-team predecessor dispositions;
- the isolated worktree settlement result;
- current Orca, Codex, Git, and checker capability observations;
- an explicit `ready`, `blocked_external`, `requires_replan`, or `requires_hitl`
  decision.

## Context Budget And Capsules

The coordinator context packet contains only the selected phase, this roadmap,
[the plan-specific operating context](./operating-context.md), governing owner
documents, selected knowledge claims, exact target revisions, and current
evidence receipts. Historical plans are inputs only when named by Phase 0.

Delegated work in Phases 2 and 3 receives a context capsule containing one
lane contract, exact path or snapshot scope, selected claim IDs, exclusions,
output schema, validation criterion, phase and objective revisions, and stop
condition. It must not receive unrestricted session transcripts, the full
knowledge store, or mutable handles unrelated to the lane.

## Tool Readiness And Preflight

Tool readiness is phase-local and expires on version, adapter, worktree, or
target-revision change. Before source writing or worker dispatch, record:

1. local `orca`, `codex`, `git`, Python, Node, and relevant package-checker
   versions or help surfaces;
2. exact worktree identity, clean/dirty state, ownership, base, and settlement;
3. shared-worktree preflight for every proposed writer;
4. for orchestration, a completion-capability smoke covering placement, input
   acceptance, result delivery, `worker_done`, Dispatch closure, and resource
   settlement;
5. explicit capability decisions for source writing, session control,
   integration, and external effects.

A successful process start or terminal connection is not a successful worker
smoke.

## Validation Ladder

Run the narrowest applicable level first and widen only when the accepted blast
radius requires it:

1. Markdown format, link, JSON/schema, and focused mode-operation tests;
2. phase-plan contract and plan-readiness reports;
3. knowledge, reference, and loop-architecture fitness;
4. package-scoped typecheck, test, or build for touched source packages;
5. repository `npm run typecheck` and `npm run fitness` when boundaries cross;
6. independent validation of the exact candidate commit and tree;
7. branch-operation, integration, delivery, and per-resource settlement
   receipts.

After correction, rerun only failed or invalidated checks, then rerun the final
candidate-level ladder. A passing check against a different tree is not
acceptance evidence.

## Change, Checkpoint, And Rollback Policy

On a material new instruction, freeze affected mutation and capture the active
objective revision, plan revision, phase revision, target tree, owner set,
dependency DAG, validation state, external effects, and worker/resource state.
Run Active Work Change Impact Review before changing scope or acceptance.

The impact packet classifies every active or completed contribution as
`unaffected`, `adaptable`, `replan_required`, or `invalidated`; dependent fan-in
stays fenced until affected owners acknowledge one successor revision. Update
the active phase contract before resuming. Do not create an equivalent Task for
the same rejected fingerprint or unchanged external blocker.

Rollback is recovery from an explicit digest-bound checkpoint, never history
rewriting. Capture a safety checkpoint, then choose `resume`,
`restore_owned_paths`, or `fork_from_checkpoint`; preserve causal evidence and
rerun invalidated validation. Destructive cleanup is outside this plan.

## Plan-Wide Invariants

- Exactly one phase is selected while this roadmap is active.
- Every attempt carries the plan ID, phase ID, phase revision, objective
  revision, target revision, and stable fingerprint.
- One serialized writer owns each semantic conflict domain.
- Worker completion, output acceptance, validation, integration, delivery, and
  lifecycle settlement are independent decisions.
- Run-wide Task totals and raw retained-worker counts never represent phase
  state.
- A selected workflow pattern is not activated until its distinct evidence is
  present.
- `session_control` never inherits source, integration, or external-effect
  authority from the selected session.
- `artifacts/knowledge/**` and `docs/reference/**` are selected claim sources,
  not mutable execution ledgers.
- No phase transition is inferred from a comment, terminal, card, worktree,
  commit, or roadmap row.

## Stop And HITL Boundary

Stop the affected slice when ownership is unresolved, a governing digest
drifts, capability smoke fails without an accepted fallback, an external
blocker is unchanged, a fingerprint is closed, worker or worktree state is
unknown, validation targets the wrong tree, or an operation would require
ungranted source, session, integration, destructive, or external authority.

HITL is required for exhausted rejection limits, contradictory acceptance
owners, semantic predecessor conflict, destructive recovery, enforcement
promotion, public-boundary change, or external delivery whose exact Git targets
have not been authorized.

## Completion Criteria

This plan completes only when:

- all six structural mode profiles and missing-context outcomes are consistent
  across governance, catalog, knowledge, project reference, and checks;
- every supported agent pattern has distinct selected/activated/completed/
  accepted/converged evidence and a safe unsupported fallback;
- new-instruction impact, plan revision, checkpoint, rollback, validation
  invalidation, and resource settlement have passed bounded shadow scenarios;
- the exact final candidate passes the validation ladder;
- integration and external delivery are either explicitly acknowledged or
  explicitly left outside the completed plan;
- every current-plan Task, Dispatch, worker, worktree, contribution, session,
  and external resource has a compatible terminal or retained disposition;
- a digest-bound completion transition leaves no phase selected.

## Publication Boundary

This docs-first plan authorizes only plan creation and the selected read-only
Phase 0 investigation. It does not authorize source implementation, worker
dispatch, session mutation, commit, cross-worktree integration, push, pull
request mutation, enforcement promotion, or release. Those effects require the
corresponding phase entry gate and an explicit capability decision.
