# Instruction Ingress Provenance Hardening Roadmap

- Plan ID: `instruction-ingress-provenance-hardening`
- Plan status: `active`
- Plan revision: `3`
- Objective revision: `objective:successor-2026-08-14-r1`
- Owner: `owner:instruction-ingress-coordinator`
- Selected base: `0ea01a5c2facf02db00a4d0696e52d34a42b0d29`
- Selected base tree: `6325f75a63b68fe47d955720c52272c9e9c69675`
- Task Root topology: `dedicated_task_root_required`
- Writer placement: `task_root_single_writer`
- Current validated local branch:
  `judangs/instruction-ingress-provenance-hardening-r1`
- Future delivery branch: `agent/instruction-ingress-provenance-hardening`
- Recovery mode: `fork_from_checkpoint`
- Recovery checkpoint: `checkpoint:phase10-authority-scope-fork-r1`
- Rejected plan commit: `265cc7e90c1c30ad6384613a6918272f62d756ff`
- Rejected plan tree: `c3eee4310f49be3a3ad601cc03d2bff17f8bfd5d`
- Canonical state namespace:
  `.collab/memory/instruction-ingress-provenance-hardening/`
- Local execution envelope: `local-execution-envelope:runtime-only`
- Control strength: `report_only`

## Objective

Correct the instruction execution admission boundary so a content digest cannot
stand in for who supplied an instruction, why it entered the active objective,
which channel carried it, or which authority it can exercise. Preserve the
three rejected admission candidates and their stale Run as immutable history,
start one fresh successor plan from the exact third candidate, prove lifecycle
and privacy behavior through sanitized shadow replay, obtain independent
validation on one exact candidate, and deliver one ordinary-work Draft pull
request to `integration` only after the current branch-operation prerequisite
and settlement gates are satisfied.

This roadmap records phase ordering and durable decisions. Mutable Run, Task,
Dispatch, session, checkpoint, validation, provider, and resource state belongs
under the canonical state namespace and is never inferred from this document.

## Fresh HITL, Effect Scope, And Non-Retroactivity

The latest direct 2026-08-14 user request is recorded as
`decision:successor-bounded-delivery-2026-08-14`. It is fresh explicit HITL for
this successor objective and authorizes, within the path and phase fences in
this plan:

- creation, correction, validation, and commit of the plan and detailed report;
- bounded package-local implementation, corrections, tests, package
  documentation, commits, and independent validation;
- delivery of the independently accepted contribution through exactly one
  ordinary-work Draft pull request after rebasing the delivery contract—not
  Git history—onto the current `integration` branch policy.

The decision is non-retroactive. It does not:

- accept, revive, amend, squash, or otherwise rewrite a rejected source or plan
  candidate;
- authorize any old Run, Task, Dispatch, session action, source mutation,
  validation acceptance, integration, or external effect as though it had been
  current when performed;
- grant a validator correction authority, a coordinator source-write
  capability, or a replayed instruction current effect authority;
- authorize merge, retarget, runtime enforcement or promotion, destructive
  recovery, stale-Run mutation, worktree retirement, fenced-path edits, or any
  mutation of PR #88, PR #89, or PR #90.

The earlier `assignment:phase0-plan-report-writer-r1` allowed its writer to
create only the seven selected plan/report documents and expressly denied
package, push, and pull-request effects. That assignment constrained one worker;
it did not narrow the direct user's successor-objective decision.

Every later effect still requires the selected phase entry gate, an exact live
assignment, current capability and authority evidence, instruction admission,
dependency and invalidation checks, per-resource settlement, and, for provider
effects, immediate provider read-back. No additional user authorization is
required while the objective, bounded paths, compliant target, and denied effects
remain unchanged. A worker assignment, validator finding, transition, or
delivery acknowledgement cannot substitute for any of those gates.

## Rejected Plan Revision And Recovery Checkpoint

Plan revision 1 was committed at
`265cc7e90c1c30ad6384613a6918272f62d756ff` /
`c3eee4310f49be3a3ad601cc03d2bff17f8bfd5d` and independently rejected with
fingerprint `P0-AUTH-SCOPE-001`: it collapsed the broad direct-user decision
into the narrower docs-only writer assignment and therefore required a second
user decision for already authorized implementation and delivery.

Two independent validator resources from that attempt were stopped but remained
retained; command success was not treated as release. The original Task Root is
therefore read-only. Revision 2 preserves the rejected commit and uses
`checkpoint:phase10-authority-scope-fork-r1` on branch
`judangs/instruction-ingress-provenance-hardening-r1`. Those predecessor
resources are not imported into, released by, or counted as current phase state
for the recovery fork. Their truthful retained disposition remains with their
recorded owner and wake condition.

## Immutable Rejected-Candidate History

The following commits are append-only predecessor evidence. Candidate IDs are
sanitized stable labels; Git commit and tree identities are repository evidence.

| Candidate ID            | Commit                                     | Tree                                       | Disposition                                    |
| ----------------------- | ------------------------------------------ | ------------------------------------------ | ---------------------------------------------- |
| `candidate:rejected-01` | `5ae793efb071a6a5fe0b38c93983f2f7f2094265` | `d97e4c6eeda069de8d757ec4dd859269ce8d6078` | rejected                                       |
| `candidate:rejected-02` | `f19f58983aac2e87f094a0dc97b7fd24142d0c27` | `dd22ddecba018f92085de9040275669b3b956bb7` | rejected                                       |
| `candidate:rejected-03` | `0ea01a5c2facf02db00a4d0696e52d34a42b0d29` | `6325f75a63b68fe47d955720c52272c9e9c69675` | rejected and selected immutable successor base |

The old execution lineage is represented portably as
`run:rejected-series-stale`. It remains read-only and is not imported, resumed,
completed, released, or acknowledged by this plan. Phase 10 may inspect bounded
sanitized findings and immutable Git evidence, but missing old runtime evidence
is `unknown`, not a fact to reconstruct. A new Run and recovery epoch are
required for this successor.

## Selected Design Boundary

The successor targets an additive, provider-neutral instruction-ingress
provenance envelope and a provenance-aware admission revision. The envelope
uses closed typed fields for:

- actor kind and opaque actor ref;
- instruction purpose;
- ingress channel;
- requested authority classes, granted authority refs, scope, freshness, and
  explicit non-authority;
- content digest, causation/correlation refs, lifecycle binding, disposition,
  and evidence refs;
- privacy classification and a content-free portable-payload policy.

The required actor kinds cover human requester, coordinator, worker, validator,
runtime adapter, and provider adapter. The required purpose/channel matrix
covers objective selection/change, assignment, session pause/resume,
coordinator handoff, validator finding, HITL decision, rollback request, and
delivery request across direct user input, supervised dispatch, orchestration
message, sealed handoff, validator report, decision gate, and replay.

An additive admission revision must preserve existing v1 inputs as legacy
report-only evidence with an explicit provenance-unverified limitation. It must
not reinterpret them as provenance-complete or make a new required field break
their historical checker contract. Exact schema/version choice is confirmed in
Phase 10 and frozen before Phase 20 writing.

## Phase Ordering

| Order | Phase                                    | Contract                                                                                                | Selected status | Execution shape                              |
| ----- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------- | --------------- | -------------------------------------------- |
| 0     | baseline and authority reconciliation    | [10-baseline-and-authority-reconciliation.md](phases/10-baseline-and-authority-reconciliation.md)       | selected        | one coordinator-owned serialized pipeline    |
| 1     | provenance and admission correction      | [20-provenance-and-admission-correction.md](phases/20-provenance-and-admission-correction.md)           | planned         | one writer, then focused checks              |
| 2     | shadow replay and independent validation | [30-shadow-replay-and-independent-validation.md](phases/30-shadow-replay-and-independent-validation.md) | planned         | read-only replay, then independent validator |
| 3     | delivery and settlement                  | [40-delivery-and-settlement.md](phases/40-delivery-and-settlement.md)                                   | planned         | one integration owner pipeline               |

Exactly one phase is selected. A transition requires one digest-bound record
whose source and target phase revisions, candidate commit/tree, independent
validation, invalidation conditions, and per-resource settlement all agree.
Worker completion or a roadmap row never advances a phase.

## Accepted Candidate And Delivery Replan

The package-local candidate was committed and independently accepted at:

- candidate commit: `21022c84c40db09f2a347883f20202609287ace0`;
- candidate tree: `ef1204a7b73f057360512552353d2a08920c913c`;
- validation decision: `validation:phase20-exact-candidate-accept-r1`;
- current suite: 87 passed of 87;
- frozen v1 compatibility suite: 63 passed of 63;
- independent adversarial suite: 39 passed of 39.

This evidence accepts the exact report-only repository candidate. It does not
advance mutable phase state by itself, prove runtime adoption, authorize an
external effect, or make the current recovery branch a valid delivery branch.
The candidate remains local, unpushed, and absent from any pull request.

Revision 2 selected a stacked pull request over PR #88. That target is now
rejected by `P-IIP-010`: the latest branch-operation owner contract requires
ordinary work to start from the exact accepted remote `integration` commit,
use an `agent/<slug>` branch, and target `integration`. Reinterpreting the
current recovery branch as a compliant delivery branch would conceal its base
and ancestry. Revision 3 therefore preserves the accepted local candidate and
makes Phase 40 `blocked_external` until its prerequisite is observable.

## Branch Operation And Deferred Integration Delivery Contract

- Base repository: `pociie/collab-mono`
- Base remote and URL: `origin` /
  `https://github.com/pociie/collab-mono.git`
- External prerequisite: Draft PR #88 must merge into `integration`
- PR #88 observed branch and head:
  `agent/ai-execution-mode-operation` /
  `2b7c20cc5a01ca4f16f1e92400c35ef5c42f57a7`
- PR #88 observed state and base:
  `OPEN` / `Draft` ->
  `integration@698fea2e918fa3ddbab0a1cfc813f4e5a4d53ef9`
- Current accepted contribution:
  `21022c84c40db09f2a347883f20202609287ace0` /
  `ef1204a7b73f057360512552353d2a08920c913c`
- Current recovery branch:
  `judangs/instruction-ingress-provenance-hardening-r1` (`local_only`)
- Wake condition: provider read-back reports PR #88 `MERGED` and refreshed
  `origin/integration` contains its accepted contribution
- Future Task Root logical ref:
  `worktree:instruction-ingress-provenance-hardening-integration-r2`
- Future branch: `agent/instruction-ingress-provenance-hardening`
- Future source-control mode: `new_worktree_from_remote_base`
- Future exact base: refreshed accepted `origin/integration` after wake
- Push remote and URL: `origin` /
  `https://github.com/pociie/collab-mono.git`
- Future head repository and branch: `pociie/collab-mono` /
  `agent/instruction-ingress-provenance-hardening`
- Pull-request repository and base: `pociie/collab-mono` / `integration`
- Existing pull-request lookup:
  `pociie/collab-mono:agent/instruction-ingress-provenance-hardening -> pociie/collab-mono:integration`
- Projection policy: copy only accepted path-scoped blobs for the package and
  this plan/report directory into the fresh Task Root; do not cherry-pick the
  recovery branch wholesale.
- Update policy: preserve published and rejected history; no stack, retarget,
  rebase, force push, squash, amend, or candidate replacement.
- Merge policy: no merge is authorized by this plan.
- Delivery policy: after projection, independently revalidate the exact new
  commit/tree and create exactly one Draft pull request to `integration`.
- Retirement policy: branch deletion, worktree removal, runtime promotion, and
  merge remain separately authorized work.

Orca lineage supplies none of these Git or provider facts. Phase 40 must reread
the remote URLs, refs, full heads, provider permission, existing-PR lookup, and
PR #88 state before wake and immediately before any authorized effect. While
PR #88 remains open, it records `blocked_external` and creates no equivalent
Task, branch, push, or pull request.

## Parallel Pull-Request Path Fences

The following are 2026-08-14 historical observations, not current provider
authority:

- Draft PR #89 was observed at
  `ccdfe45300ff930f6976e826cc55683835312a63`, targeting `integration`, with 90
  changed paths and sorted-path digest
  `sha256:69e83838c682730a155caa1008099dba92f518aa9b8ce753756b53a925fa1efd`.
- Draft PR #90 was observed at
  `2694a81f42f0046577e11847551c256a1763197d`, targeting `integration`, with 21
  changed paths and sorted-path digest
  `sha256:a6567befb60b23206b76d329394f5b8ea82993d597fce179f03e2a2c39d0e000`.

PR #89 fences organization/team/task-assignment surfaces plus shared paths,
including `AGENTS.md`, `artifacts/knowledge/README.md`,
`artifacts/knowledge/index.md`,
`artifacts/loop-architecture/registry/loop-artifact-index.md`,
`docs/reference/index.md`, `governance/governance-fitness.mjs`, GitHub
templates/configuration, and its plan/reference surfaces.

PR #90 fences prompt-engineering ownership and all its changed paths, including
`AGENTS.md`, `artifacts/knowledge/README.md`,
`artifacts/knowledge/index.md`,
`artifacts/knowledge/ai/prompt-design-and-quality-engineering.md`,
`artifacts/loop-architecture/package/prompt-engineering-contract/**`,
`artifacts/loop-architecture/registry/loop-artifact-index.md`,
`docs/report/README.md`, and `governance/governance-fitness.mjs`.

The prompt-engineering and task-assignment contracts are read-only compatibility
inputs. This plan must not duplicate or modify them. Before Phase 20, Phase 30,
or Phase 40, refresh each PR head/base and sorted changed-path digest and
recompute intersection with the exact planned write set. Any overlap, base
change, ownership change, or contract-semantic conflict requires a checkpoint
and replan; a head-only change with unchanged stable fences requires evidence
refresh and revalidation.

## Change, Checkpoint, Handoff, And Rollback Policy

A material new instruction freezes affected mutation and creates an Active
Work Change Impact packet bound to the current objective, plan/phase revisions,
target tree, assignment set, authority, validation, and external-effect state.
Affected owners checkpoint and classify their work as `unaffected`,
`adaptable`, `replan_required`, or `invalidated`. One fresh HITL decision is
required for a material delta; delivery and acknowledgement do not mutate the
plan or Task graph.

Session pause is a resumable decision with reason, reversibility, and resume
conditions. Resume requires a fresh heartbeat, ownership/claim audit, exact
worktree/HEAD/tree check, authority refresh, and admission rerun. A coordinator
handoff follows `checkpoint -> seal -> offer -> accept -> transfer -> revalidate
-> resume`; a delivered message, terminal, continuation token, or worker result
is never transfer authority.

Rollback is append-only recovery. After a safety checkpoint, select only
`resume`, `restore_owned_paths`, or `fork_from_checkpoint`, preserve rejected
commits and stale Run evidence, rerun invalidated validation, and record a new
recovery epoch. Destructive cleanup and history rewriting are outside scope.

## Validation Ladder

1. Markdown formatting, relative-link, and phase-document checks.
2. Focused instruction admission schema/checker/tests and privacy regressions.
3. Six-mode operation and loop-architecture checks.
4. Shadow replay against the exact candidate tree.
5. Independent read-only validation of the exact commit/tree.
6. Final `git diff --check` and applicable repository fitness.
7. Branch-operation, provider read-back, delivery, and settlement evidence.

A check against a different tree, a writer self-review, or a report-only
candidate decision is not acceptance.

## Plan-Wide Stop And HITL Boundary

Stop for missing actor/purpose/channel/authority provenance, ambiguous or stale
authority, raw or encoded sensitive portable payloads, unresolved privacy false
negatives, wrong-tree validation, replay treated as current intent, a validator
finding treated as correction authority, stale Run mutation, path-fence overlap,
unsettled ownership, repeated fingerprint, unchanged blocker, or any ungranted
source/session/integration/external/destructive/promotion effect.

HITL is required for material objective change, exhausted rejection limits,
authority/ownership conflict, destructive recovery, compatibility break,
runtime or hard-gate promotion, retarget or merge, and external delivery that
falls outside the exact current decision.

## Completion Contract

The plan completes only when an additive provenance-aware admission candidate
passes sanitized shadow replay and independent validation; the exact projected
candidate is delivered through one Draft pull request to `integration`; PR
#89/#90 fences
remain intact; every current-plan resource has a terminal or evidenced retained
disposition; rejected candidates and stale Run remain preserved; and a final
digest-bound transition leaves no phase selected. The rejected revision-1 plan
commit also remains reachable, and its retained validator resources are not
misreported as released. Runtime adoption and enforcement promotion remain
separate successor decisions.
