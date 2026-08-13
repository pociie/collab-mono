# Six-Mode Engineering Operation Roadmap

- Plan ID: `six-mode-engineering-operation`
- Plan status: `active`
- Plan revision: `4`
- Owner: `instruction-execution-admission-coordinator`
- Selected base: `2b7c20cc5a01ca4f16f1e92400c35ef5c42f57a7`
- Selected base tree: `53059dd8eeda0bd24f0368aa593d757eb0b37b19`
- Task Root topology: `dedicated_task_root_required`
- Writer placement: `task_root_single_writer`
- Selected work branch: `judangs/instruction-execution-admission-writer`
- Local execution envelope: `local-execution-envelope:runtime-only`
- Canonical state namespace: `.collab/memory/six-mode-engineering-operation/`
- Evidence strategy: `canonical evidence ledger under the canonical state namespace`

## Objective

Make the six AI execution modes practical for this repository without letting
mode names grant authority. Reconcile the existing report-only implementation
with current branch and worktree state, add a backward-compatible admission
contract that binds an instruction to its exact worktree, phase, authority, and
completion evidence, prove agent-architecture and recovery behavior, then
adopt it through a bounded shadow operation before any enforcement decision.

This roadmap records ordering only. Each linked phase document is the
executable contract. Mutable attempts, acknowledgements, checkpoints,
validation, integration, worker, and resource state remain outside
`docs/plan/**` in the canonical state namespace.

## Selected Slice

The only selected execution slice is
[Phase 0: Predecessor And Baseline Reconciliation](./phases/phase-0-predecessor-and-baseline-reconciliation.md).
It is an Orca `orchestration` containing a checkpointed `loop`, serialized as
one target-local writer -> one independent read-only validator -> one
transition-only owner. At most one target-local writer or validator Dispatch
may be active at a time. It may establish facts, correct the selected plan, and
record a dependency decision; it may not edit the mode contract, integrate
branches, push, publish, or perform product/runtime/provider effects.

No later phase becomes ready from this roadmap row. Phase 0 must first produce
a digest-bound transition record after the selected worktree and every observed
predecessor resource settle.

## Preconditions And Dependencies

The mandatory predecessor is Draft PR #88 at the report-only six-mode
operation candidate
`2b7c20cc5a01ca4f16f1e92400c35ef5c42f57a7`. It contains the common operation
governance, machine-readable catalog, reusable knowledge, project reference,
and report-only checks. This Task Root is intentionally stacked on that exact
head. PR #88 remains open and unmerged, so its merge, review, or acceptance is
not inferred from ancestry or from this plan.

The 2026-08-13 bootstrap snapshot observed Draft PR #89 at
`16265c09aa9467b2f570d52a1cd7296a937fe8b5` from
`integration@698fea2e918fa3ddbab0a1cfc813f4e5a4d53ef9`. That exact head is a
timestamped historical observation only, not live plan authority. The stable
plan boundary classifies PR #89 as a parallel, non-ancestry predecessor, fences
`artifacts/knowledge/index.md` and `docs/reference/index.md`, and requires zero
overlap with the Phase 1 owned paths. No acceptance or integration state is
inferred from its open Draft PR.

Immediately before validation, transition, or admission, runtime-only evidence
under `.collab/memory` must reread PR #89's current head and base, compute a
digest of its current changed-path set, and recompute both its intersection
with PR #88 and its overlap with Phase 1 owned paths. Head-only or changed-path
count drift is an evidence refresh, not a plan revision, when the base,
parallel relationship, two fenced indexes, zero owned-scope overlap, and
authority boundary are unchanged. A change to any of those stable facts
invalidates this plan and requires replan.

## Authorization And Branch Operation Contract

The current user authorization covers the bounded Phase 1 implementation and
one Draft pull request. It does not authorize runtime/tool/provider hard
enforcement, merge, deployment, destructive Git operations, or direct writes
to `integration` or `main`. The present plan-correction Dispatch may create one
target-local commit containing only corrected tracked plan documents; it may
not mutate canonical phase state, push, or mutate a pull request.

- Base repository: `pociie/collab-mono`
- Base remote and URL: `origin` / `https://github.com/pociie/collab-mono.git`
- Mandatory predecessor ref and commit: `origin/agent/ai-execution-mode-operation` / `2b7c20cc5a01ca4f16f1e92400c35ef5c42f57a7`
- Predecessor pull request: Draft PR #88, targeting `integration`
- Work branch: `judangs/instruction-execution-admission-writer`
- Source-control mode: `continue_current_branch`
- Push remote and URL: `origin` / `https://github.com/pociie/collab-mono.git`
- Head repository and branch: `pociie/collab-mono` / `judangs/instruction-execution-admission-writer`
- Initial Draft PR repository and base: `pociie/collab-mono` / `agent/ai-execution-mode-operation`
- Retarget condition: after provider read-back proves PR #88 merged and the accepted `integration` head contains its exact accepted contribution, retarget the same Draft PR to `integration` and revalidate the resulting diff
- Update policy: no rebase or force push; reconcile changed accepted bases through an explicit plan revision and branch-operation decision
- Merge policy: PR merge only under separate authorization; no merge is authorized by this plan
- Fenced parallel predecessor: Draft PR #89; do not edit `artifacts/knowledge/index.md` or `docs/reference/index.md`

Before the authorized Draft PR effect, the integration owner must reread all
repository, remote, base, head, target, existing-PR, and provider facts. This
contract records the selected stack; it does not make stale observations or
Orca lineage authoritative.

## Phase Sequence

| Order | Phase                                          | Contract                                                                                                                        | Selected status | Primary mode                       | Intended architecture                                                |
| ----- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | --------------- | ---------------------------------- | -------------------------------------------------------------------- |
| 0     | predecessor and baseline reconciliation        | [phase-0-predecessor-and-baseline-reconciliation.md](./phases/phase-0-predecessor-and-baseline-reconciliation.md)               | selected        | `orchestration` with nested `loop` | serialized writer -> validator -> transition `pipeline`              |
| 1     | contract and artifact-responsibility hardening | [phase-1-contract-and-artifact-responsibility-hardening.md](./phases/phase-1-contract-and-artifact-responsibility-hardening.md) | planned         | `orchestration` with nested `loop` | serialized writer -> validator -> transition `pipeline`              |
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
- the PR #88 invariant and a fresh runtime-only PR #89 head, base, changed-path
  digest, fence intersection, and Phase 1 overlap observation;
- the isolated worktree settlement result;
- current Orca, Codex, Git, and checker capability observations;
- an explicit `ready`, `blocked_external`, `requires_replan`, or `requires_hitl`
  decision.

## Context Budget And Capsules

The coordinator context packet contains only the selected phase, this roadmap,
[the plan-specific operating context](./operating-context.md), governing owner
documents, selected knowledge claims, exact target revisions, and current
evidence receipts. Historical plans are inputs only when named by Phase 0.

Every dispatched writer or validator receives a context capsule containing one
task contract, exact path or snapshot scope, selected claim IDs, exclusions,
output schema, validation criterion, phase and objective revisions, and stop
condition. It must not receive unrestricted session transcripts, the full
knowledge store, or mutable handles unrelated to the task.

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
smoke. A rejected `worker_done` capability is an explicit degraded settlement:
it requires a coordinator override plus independent evidence, is never ordinary
acceptance, and must not be retried with an equivalent lifecycle send.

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
- At most one target-local writer or validator Dispatch is active in Phases 0
  and 1; validation depends on the writer candidate and transition depends on
  accepted independent validation.
- Worker completion, output acceptance, validation, integration, delivery, and
  lifecycle settlement are independent decisions.
- Run-wide Task totals and raw retained-worker counts never represent phase
  state.
- A selected workflow pattern is not activated until its distinct evidence is
  present.
- Exact PR #89 heads and changed-path counts in tracked documents are
  historical observations only; current provider evidence stays in the local
  execution envelope.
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

This correction authorizes revision of the selected plan and its sanitized
source-manifest reference in one local commit containing only corrected tracked
plan documents. It does not authorize mutation of `.collab/memory`, product,
runtime, provider, reusable contract, integration, push, or pull-request
surfaces.

Standing user authorization permits the bounded Phase 1 source implementation
and one later stacked Draft PR, but each effect remains gated by its phase
entry, exact-path ownership, validation, branch-operation read-back, and
settlement contract. No push, pull-request mutation, merge, runtime/tool/
provider hard enforcement, deployment, or destructive operation is authorized
in the bootstrap Dispatch.
