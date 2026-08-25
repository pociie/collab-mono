# Phase 10: Baseline And Authority Reconciliation

- Phase ID: `instruction-ingress-baseline-authority`
- Plan status: `selected`
- Plan ref:
  `docs/plan/agent-operation/instruction-ingress-provenance-hardening/00-roadmap.md`
- Phase revision: `2`
- Objective revision: `objective:successor-2026-08-14-r1`
- Owner: `owner:instruction-ingress-coordinator`
- Predecessor phase: `none`
- Successor phase: `instruction-ingress-provenance-admission`
- Canonical state ref:
  `.collab/memory/instruction-ingress-provenance-hardening/phase-10/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Freeze the exact successor baseline, reconcile the fresh HITL decision with
three rejected source candidates, the rejected revision-1 plan, and the stale
Run, define the typed provenance and compatibility decision, and prove that a
checkpoint-forked Task Root can proceed without retroactive authority or
overlap with PR #89/#90.

## Active Slice

This is a read-mostly decision and planning phase. For revision 2, one
serialized plan-authority correction writer may update only the affected seven
selected plan/report documents and commit the forward correction. That narrow
assignment forbids package, provider, push, and pull-request effects. After the
correction commit, tracked plan/report and source surfaces remain read-only to
the independent validator; later source work needs its exact Phase 20
assignment.

## Dependencies

Use the selected roadmap; six-mode roadmap and Phase 1 contract; instruction
execution admission v1 candidate; worktree lifecycle, Active Work Change
Impact, branch-operation, session handoff/resume, work-history recovery, runtime
work-session, and engineering operating model; plus fresh provider read-back
for PR #88/#89/#90.

## Context Budget

Load only direct owner contracts, the three candidate commit/tree records,
sanitized validator findings, exact Task Root evidence, selected PR path sets,
and the current decision. Exclude raw prompts, transcripts, private reasoning,
credentials, live terminal handles, absolute local paths, and unrestricted old
Run history.

## Entry Gate

Require the recovery Task Root on branch
`judangs/instruction-ingress-provenance-hardening-r1`, forked from
`checkpoint:phase10-authority-scope-fork-r1` at
`265cc7e90c1c30ad6384613a6918272f62d756ff` /
`c3eee4310f49be3a3ad601cc03d2bff17f8bfd5d`, with clean current ownership and
an exact live HEAD/tree read-back. Bind
`decision:successor-bounded-delivery-2026-08-14` separately from the docs-only
correction assignment. The decision authorizes the bounded successor through
one stacked Draft PR; it explicitly denies retroactive acceptance, stale-Run
mutation, fenced paths, PR #88/#89/#90 mutation, retarget, merge, destructive
recovery, and runtime enforcement or promotion.

## Inputs And Evidence

Use immutable candidate commit/tree pairs; a sanitized rejected-candidate
ledger; stale Run observation with `authorityEffect: none`; root worktree and
Git evidence; current PR #88 stack facts; current PR #89/#90 heads, bases, path
digests, and intersections; source contract digests; and the fresh HITL record.

## Owned Scope

- canonical baseline, authority, path-fence, and settlement evidence;
- the revision-2 plan/report authority-scope correction;
- a closed typed actor/purpose/channel/authority vocabulary decision;
- additive schema/version and v1 compatibility decision;
- phase checkpoint and transition record.

## Non-Scope

This Phase 10 writer assignment excludes source or checker edits, replay
execution, validator acceptance, integration, push, PR mutation, merge, runtime
adoption, hard enforcement, knowledge/reference/index publication, old Run
repair, and worktree retirement. Those assignment limits do not revoke later
effects already covered by the direct-user decision when their phase gates pass.

## Allowed Task Kinds

Allow one `plan_authority_correction` writer, one independent read-only
`authority_reviewer`, one `baseline_reconciler`, and one `transition_only`
owner after settlement, all serialized. Do not create a source-candidate,
replay, or delivery Task in this phase.

## Execution Contract

Build one baseline packet that keeps facts, projections, and decisions
separate. Bind each candidate and the stale Run as historical evidence; bind
the 2026-08-14 request as a new causal root; bind the earlier docs-only writer
assignment as a narrower execution grant; and declare the new Run, objective
revision, Task Root, ownership, and authority independently. Freeze the closed
matrix for actor, purpose, channel, requested authority, granted authority,
scope, lifecycle action, disposition, and privacy policy before Phase 20. An
unchanged in-scope later effect reuses the current user decision but must still
pass its exact phase, assignment, admission, settlement, and provider gates.

The compatibility decision should prefer an additive admission revision. A v1
packet remains historical report-only evidence and cannot claim ingress
provenance. No source writer starts until the decision, exact owned paths,
non-overlap proof, and privacy acceptance criteria are digest-bound.

## Observation

Record candidate identities/dispositions, the rejected plan commit/tree and
`P0-AUTH-SCOPE-001`, the two stopped-retained predecessor validator resources,
stale Run condition, fresh HITL scope, recovery checkpoint/branch, provider
observations, path intersections, schema/version alternatives, privacy
false-negative classes, unknowns, and invalidation conditions.

## Completion Contract

One accepted baseline proves: all three rejected source commits and the
rejected revision-1 plan commit remain reachable and unchanged; the stale Run
and original Task Root are preserved read-only; the current request is a fresh
non-retroactive but sufficiently broad decision; the recovery checkpoint/branch
is exact; PR #88 stack and PR #89/#90 fences are current; typed provenance and
additive compatibility are frozen; and Phase 20 has one non-overlapping writer
contract.

## Completion Criteria

- Candidate and tree identities match the roadmap.
- No old Run/Task/Dispatch state is imported or mutated.
- All material unknowns have a block, evidence request, or accepted bounded
  limitation.
- The write set excludes every PR #89/#90 path.
- The typed envelope covers objective select/change, pause/resume, coordinator
  handoff, validator finding, HITL, rollback, replay, and delivery.
- A digest-bound checkpoint and transition are independently reviewable.

## Stop Conditions

Stop on candidate mismatch, unknown old ownership, stale Run effect attempt,
ambiguous HITL scope, provider/path drift, contract ownership conflict,
non-additive compatibility without explicit approval, privacy acceptance based
only on heuristic scanning, or an unresolvable Task Root/HEAD/tree mismatch.

## HITL Conditions

Require HITL for any request to accept an old candidate, resume/close the stale
Run, rewrite history, transfer unknown claims, break v1 compatibility, edit a
fenced path, widen the recorded objective/effect scope, retarget or merge, or
promote report-only behavior. Do not require another user decision for an
unchanged effect already covered by the current bounded decision.

## Worker Settlement

Every Phase 10 Task and Dispatch must be terminal and its terminal released,
transferred, or retained with owner/reason/wake condition. The stale Run and
its resources are observations only and are never released by this phase. The
two stopped-retained validator resources from revision 1 stay attached to the
read-only predecessor root and are not projected as released or as current-fork
phase totals.

## Validation

Run the phase-plan checker against this selected plan, Markdown/link checks,
worktree settlement, exact Git commit/tree verification, sorted PR path-set
intersection checks, and `git diff --check` for any canonical transition
projection intended for review.

## Evidence Strategy

Keep live selectors and provider payloads runtime-private. Use synthetic opaque
refs in portable records and repository commit/tree identities for immutable
Git evidence. Store no raw validator transcript; retain sanitized finding IDs,
digests, dispositions, and evidence limitations.

## Tool Readiness

Require current Orca, Git, Node, Python, Markdown/link checker, phase-plan
checker, and authenticated read-only GitHub observations. Re-read tool and
provider state if any version, target, or adapter changes.

## Retry And Replan

Correct one changed baseline or document fingerprint. Two identical rejected
fingerprints or three total phase rejections close equivalent Tasks and route
to HITL. Provider drift changes the evidence digest and permits reassessment,
not automatic execution.

## Blocked External Policy

Record the exact owner, missing condition, last observation digest, and wake
event. Preserve the baseline and create no substitute Task while PR state,
authority, ownership, or old-run evidence remains unchanged.

## Transition And Successor

Transition to `instruction-ingress-provenance-admission` only after the baseline
decision, path fences, checkpoint, writer contract, and Phase 10 resource
settlement are accepted at one exact digest. Activate exactly one serialized
Phase 20 writer.

## Rollback

Baseline reconciliation is append-only. Supersede an incorrect observation
with a new record; do not rewrite candidate commits or old Run history. Revision
2 is a forward correction forked from the selected checkpoint. A later
same-scope correction requires a fresh exact assignment and admission; a fresh
user decision is required only for a material scope change or exhausted retry
threshold.

## Evidence

Evidence includes the fresh HITL record, immutable source and rejected-plan Git
identities, docs-only assignment, worktree settlement, stopped-retained
predecessor observation, source-contract digests, sanitized rejection ledger,
stale Run observation, provider/path snapshots, compatibility decision,
checkpoint, and transition.

## Outputs

Produce one accepted baseline/authority packet, closed provenance vocabulary,
additive compatibility decision, Phase 20 path/output contract, checkpoint,
and either a transition or typed block.
