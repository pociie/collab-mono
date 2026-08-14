# Phase 0 Predecessor And Scope Decision

## Document Role

This is the revision-bound, sanitized Phase 0 reference for the selected
[Six-Mode Engineering Operation Roadmap](./six-mode-engineering-operation-roadmap.md).
It records the source-plan verification, dated Git/provider observations, and
coordinator-owned predecessor/scope decision used to create the target-local
bootstrap candidate. It is not mutable phase state, an acceptance record, a
transition record, or authority to perform an external effect.

Exact local filesystem paths, Run, Task, Dispatch, terminal, assignment, and
live resource locators are intentionally excluded. They are resolved only by
`local-execution-envelope:runtime-only` under the ignored canonical state
namespace.

## Observation Boundary

- Observation date: `2026-08-13`
- Observation disposition: `timestamped_historical_evidence_only`
- Authority effect: `none`
- Mutation intent during investigation: `docs_only_bootstrap`
- Selected Git base: `2b7c20cc5a01ca4f16f1e92400c35ef5c42f57a7`
- Selected Git base tree: `53059dd8eeda0bd24f0368aa593d757eb0b37b19`
- Target work branch: `judangs/instruction-execution-admission-writer`
- Task Root topology: `dedicated_task_root_required`
- Writer placement: `task_root_single_writer`
- Local binding: `local-execution-envelope:runtime-only`

The investigation used repository documents, local Git object/ref reads,
read-only GitHub pull-request metadata and file lists, installed Orca status and
dispatch inspection, and report-only checkers. It did not read transcript
bodies, mutate the source-plan worktree, push a branch, change a pull request,
or alter product/runtime/provider state.

## Source Plan Bundle Verification

The source plan worktree was clean except for its untracked seven-file plan
directory. Its HEAD and tree matched the selected base above. From the source
worktree root, the aggregate is reproduced exactly with:

```sh
find docs/plan/agent-operation/six-mode-engineering-operation -type f -print0 | sort -z | xargs -0 shasum -a 256 | shasum -a 256
```

The second digest intentionally includes repository-root-relative path
strings.

- Expected aggregate: `7abba967861612f452846cb11886d05a8a6bd2b57f01e5e12d006c78a9d65a85`
- Observed aggregate: `7abba967861612f452846cb11886d05a8a6bd2b57f01e5e12d006c78a9d65a85`
- Aggregate disposition: `reproduced_from_source_worktree_root`
- Disposition: `verified_read_only_input`

| Source-plan file                                                   | SHA-256                                                            |
| ------------------------------------------------------------------ | ------------------------------------------------------------------ |
| `operating-context.md`                                             | `9b62d92702ebe1236ec30b5579b2dffc9a1df0fae3c78aeeca0c752563999c06` |
| `six-mode-engineering-operation-roadmap.md`                        | `b38d76cb90afc756e265d72b32eaf7d7b9c3b7022573e7b00c54c22a81b8c06e` |
| `phases/phase-0-predecessor-and-baseline-reconciliation.md`        | `94e2264a0ee3d890fee1bb237076576b41da4ce586c13d60b23fe1b91386110d` |
| `phases/phase-1-contract-and-artifact-responsibility-hardening.md` | `e69c431bd90033432fcb60a467edcbdfd4e8b07f0a24ed93058c3536c5876d9e` |
| `phases/phase-2-mode-and-agent-architecture-validation.md`         | `c69779d5a243eb877d26ecc6f93e2b54d1fbc8ab53614d206aca53b9be3c98c1` |
| `phases/phase-3-shadow-operation-and-recovery-drill.md`            | `a62519aa91f3fd08f492dae153397911846f88a12945c6d4fcb14f1c15a4ccfe` |
| `phases/phase-4-acceptance-integration-and-settlement.md`          | `2a717418a04542fd85598fbee345e080efc0b35276bb06483a3047a87fc9a6e3` |

The table is also the authoritative input to a path-normalized successor
manifest. Canonicalization rejects a missing, extra, or duplicate path, sorts
the plan-root-relative POSIX paths by unsigned UTF-8 byte order, and emits one
UTF-8 record per file as
`<lowercase-raw-sha256><two ASCII spaces><relative-path><LF>`, with no `./`
prefix. SHA-256 over the complete successor manifest bytes is
`c1895858ac89b9c82c46840957d8d062f775ec83442a65fdf6351691774eb518`.

## Git And Provider Observations

At observation time the remote refs were:

| Ref                                                       | Commit                                     | Disposition                                               |
| --------------------------------------------------------- | ------------------------------------------ | --------------------------------------------------------- |
| `refs/heads/main`                                         | `58168ba0b45ec100a6b75a4ab09ec75670a6de54` | production authority; not a target for this ordinary work |
| `refs/heads/integration`                                  | `698fea2e918fa3ddbab0a1cfc813f4e5a4d53ef9` | common base of PRs #88 and #89                            |
| `refs/heads/agent/ai-execution-mode-operation`            | `2b7c20cc5a01ca4f16f1e92400c35ef5c42f57a7` | mandatory stacked predecessor                             |
| `refs/heads/judangs/domain-work-category-role-operations` | `16265c09aa9467b2f570d52a1cd7296a937fe8b5` | historical bootstrap head; no live authority              |

The bootstrap GitHub read-back reported both PRs open, Draft, unmerged, and
mergeable. Every exact PR #89 value in this section is a timestamped historical
observation, not a current prerequisite or source of live authority:

| Pull request                                         | Head / base                                                                       | Role in this plan                               |
| ---------------------------------------------------- | --------------------------------------------------------------------------------- | ----------------------------------------------- |
| [#88](https://github.com/pociie/collab-mono/pull/88) | `agent/ai-execution-mode-operation@2b7c20cc` -> `integration@698fea2e`            | mandatory predecessor and exact Task Root base  |
| [#89](https://github.com/pociie/collab-mono/pull/89) | `judangs/domain-work-category-role-operations@16265c09` -> `integration@698fea2e` | parallel predecessor with fenced shared indexes |

PR #88 changes 18 paths and supplies the report-only six-mode governance,
catalog, checker, knowledge, and reference candidate. The bootstrap snapshot
observed 24 changed paths for PR #89. Their observed direct path intersection
was exactly:

- `artifacts/knowledge/index.md`;
- `docs/reference/index.md`.

The two branches shared `integration@698fea2e` as merge base. PR #89 was not an
ancestor of this Task Root and was not silently incorporated.

A later read-only validation at `2026-08-13T11:56Z` observed PR #89 at
`320a2ef95e73ab41daa6556d6fc2ddc7f8ca89f5` with 43 changed paths. Its base
and parallel relationship were unchanged, its PR #88 intersection remained
the same two fenced indexes, and its overlap with Phase 1 owned paths was zero.
This snapshot is rejection provenance for the revision-3 candidate, not a new
live baseline.

## Mutable Evidence Boundary

Immediately before validation, transition, or admission, runtime-only evidence
under `.collab/memory` must reread PR #89's current head and base, calculate a
digest over its current changed-path set, recompute its direct intersection
with PR #88, and recompute its overlap with the Phase 1 owned paths. The tracked
historical heads and counts must never satisfy that freshness gate.

PR #89 head-only or changed-path count drift is an evidence refresh and does
not mutate this plan when all of these remain true:

- its base is the selected parallel base;
- its relationship to this Task Root remains parallel and non-ancestral;
- its PR #88 intersection remains exactly `artifacts/knowledge/index.md` and
  `docs/reference/index.md`;
- its overlap with Phase 1 owned paths remains zero; and
- no acceptance, integration, or external-effect authority has changed.

A change to the base, relationship, fenced intersection, owned-scope overlap,
or authority boundary invalidates this decision and requires a new plan
revision. Current provider evidence may not be copied into tracked plan state
as a substitute for that replan decision.

## Coordinator Decision

1. Classify PR #88 as `accepted_input` for local planning and implementation
   ancestry only. It remains a mandatory unsettled delivery predecessor; no
   merge, review, or repository acceptance is inferred.
2. Create or update one stacked Draft PR from
   `judangs/instruction-execution-admission-writer` to
   `agent/ai-execution-mode-operation` only after the applicable phase entry,
   validation, settlement, and provider read-back gates pass.
3. After provider read-back proves PR #88 merged and the accepted `integration`
   head contains its exact accepted contribution, retarget that same Draft PR
   to `integration` and revalidate the changed diff. Do not create a duplicate
   pull request.
4. Classify PR #89 as a parallel predecessor and fence
   `artifacts/knowledge/index.md` plus `docs/reference/index.md` from this
   slice. Reconcile those indexes only after their owning contribution settles
   or through a separately selected revision. Apply the mutable-evidence
   boundary above before validation, transition, or admission.
5. Select one bounded Phase 1: a report-only instruction execution admission
   contract, semantic checker, and sanitized incident regression, plus aligned
   changes to the existing six-mode governance, reusable operation knowledge,
   project reference, and agent workflow.
6. Where supplied, cross-check source-plan revision/digests against canonical
   state and transition evidence. Preserve backward compatibility for existing
   report-only six-mode evidence that does not opt into the new admission
   packet.
7. Keep runtime/tool/provider hard enforcement, production behavior, provider
   adapters, session mutation, merge, deployment, and destructive recovery out
   of scope.

## Phase 1 Owned Paths

The Phase 1 transition may grant one serialized writer only these paths:

- `artifacts/loop-architecture/package/instruction-execution-admission-contract/**`;
- `artifacts/loop-architecture/core/ai-execution-mode-operation-governance.md`;
- `artifacts/loop-architecture/README.md`;
- `artifacts/loop-architecture/registry/loop-artifact-index.md`;
- `artifacts/loop-architecture/scripts/check_loop_architecture.py`;
- `artifacts/knowledge/operations/ai-execution-mode-operation.md`;
- `docs/reference/operations/ai-execution-mode-operation.md`;
- `docs/operations/agent-workflow.md`.

The shared knowledge and reference indexes are explicitly excluded even if a
future formatter or registration convenience would otherwise suggest editing
them.

## Admission Contract Outcome Boundary

The Phase 1 contract must distinguish at least these facts:

- instruction received versus instruction bound to the selected plan/phase;
- requested Task Root versus observed worktree/Git identity;
- assignment input accepted versus expected output delivered;
- `worker_done` observed versus Dispatch and resource settlement proven;
- source plan versus canonical mutable state versus transition decision;
- report-only recommendation versus runtime or provider enforcement.

The incident regression records placement and input acceptance without
`worker_done`, Dispatch completion, or release evidence. Its expected semantic
outcome is incomplete/not admitted, with the coordinator-only fallback and
resource uncertainty visible. It must not be normalized into success.

## Authorization And Residual Dependencies

The current user authorization is sufficient for bounded Phase 1 source
implementation and one stacked Draft PR after their owning gates. It is not
merge, acceptance, runtime-enforcement, deployment, or destructive-operation
authority.

Residual dependencies and risks are:

- PR #88 is still Draft and unmerged; head/review/merge drift invalidates the
  frozen delivery relationship and requires reassessment.
- PR #89 owns the two fenced index paths. Head-only or changed-path count drift
  with unchanged stable boundary requires a runtime evidence refresh; a base,
  relationship, fence, owned-scope overlap, or authority change requires
  replan and never justifies parallel edits here.
- The bootstrap worker's completion is not independent phase acceptance. The
  exact bootstrap commit/tree still requires independent review and a
  digest-bound transition before Phase 1 starts.
- Existing report-only checkers pass on the selected base, but the new
  admission semantics and incident regression do not exist until Phase 1.

## Bootstrap Completion Boundary

This reference may be committed atomically with the selected plan. The commit
proves only that the plan and sanitized Phase 0 decision are reviewable at an
exact tree. Phase 0 remains selected until independent review, settlement, and
a valid transition record accept or block it.
