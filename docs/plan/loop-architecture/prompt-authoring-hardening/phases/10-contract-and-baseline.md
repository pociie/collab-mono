# Phase 10 — Contract And Baseline

- Phase ID: `prompt-authoring-phase-10-contract-baseline`
- Plan status: `selected`
- Plan ref: `docs/plan/loop-architecture/prompt-authoring-hardening/00-roadmap.md`
- Phase revision: `1`
- Owner: `loop-prompting-end-to-end-owner`
- Predecessor phase: `none`
- Successor phase: `prompt-authoring-phase-20-guide-examples`
- Canonical state ref: `.collab/memory/loop-prompting-end-to-end/phase-10/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Freeze the exact source and responsibility boundary for prompt authoring
hardening before changing reusable source.

## Entry Gate

- the source revision is readable without mixing it with a dirty candidate;
- one objective owner and one non-overlapping write claim are bound;
- the worktree preflight admits one isolated writer;
- native routing, prompt-design, and reusable-artifact owners are readable.

## Inputs And Evidence

- the roadmap's source revision and objective;
- Pre-Route Workflow Resolution and the six-mode routing policy at that
  revision;
- `prompt-work-request/v2`, `artifact-candidate-projection/v2`, and the default
  Composition descriptor;
- prompt design and reusable-artifact operation contracts;
- current example checker behavior.

## Owned Scope

- inspect the exact Composition stage and mode-activation inventory;
- identify v1/seven-stage documentation drift;
- bind the authoring, normalization, routing, topology, and runtime ownership
  split;
- establish the exact path claim and non-goals.

## Non-Scope

- modifying routing predicates, Composition algorithms, application logic, or
  other reusable-artifact families;
- accepting working-tree source as canonical without an explicit admission;
- editing fan-in-only generated registries.

## Allowed Task Kinds

- `read_only_baseline`: inspect revision-bound contracts and descriptors;
- `boundary_record`: write this plan and bounded source inventory;
- `validation`: compare the declared boundary with repository state.

## Execution Contract

1. Count the Composition's actual components and stages from
   `composition.json`.
2. Identify documentation references to v1 input or seven-stage behavior.
3. Preserve the ownership split between human request, requirement-context
   handoff, normalized request, routing, reasoning assistance, and runtime
   execution.
4. Bind a write scope that excludes application logic, other artifact owners,
   and fan-in-only registries.

Every attempt binds this phase id and revision to one stable source/claim
fingerprint. No worker or adjacent owner is inferred from the execution
surface.

## Observation

Capture HEAD, source paths, stage ids, mode activation sets, schema versions,
privacy constraints, claim conflicts, and validation availability. Mutable
claim and attempt state stays in the canonical state ref.

## Completion Contract

- exact source revision recorded in the roadmap;
- one objective owner and bounded write claim;
- ten current stage ids and six activation profiles observed from the
  descriptor;
- no unresolved source conflict in the selected files.

Completion is a report-only baseline. It grants no phase transition, mutation,
authority, acceptance, or integration effect.

## Stop Conditions

Stop if the descriptor, schemas, and routing policy cannot be read from the
same committed revision, or if an active claim overlaps the selected paths.

## HITL Conditions

Require an owner decision for conflicting canonical revisions, an unavoidable
scope expansion, a privacy exception, or an overlapping write claim.

## Worker Settlement

The phase uses one writer and no delegated worker. The repository-scoped claim
must remain attributable and may be released only after candidate review and
integration disposition are known.

## Validation

Compare `composition.json`, v2 schemas, routing policy, selected docs, Git
status, and the exact write-claim receipt. Bind all findings to the selected
base revision.

## Retry And Replan

Retry only after a changed source or claim fingerprint. Two identical
rejections or three phase rejections require a revised phase and owner review.

## Blocked External Policy

Record the blocker owner, source digest, and wake condition. An unchanged
external or ownership blocker creates no equivalent attempt.

## Transition And Successor

Phase 20 receives the frozen v2 field set, privacy boundary, stage inventory,
and non-goals. It does not receive authority to change routing semantics.
A digest-bound transition owner must name the accepted Phase 10 evidence and
the exact Phase 20 revision before successor selection.

## Rollback

Supersede this candidate boundary as one unit if its base, claim, or native
owner changes. Preserve prior evidence and do not destructively rewrite
unrelated planning or source history.

## Evidence

- exact selected base and tree;
- preflight and write-claim receipts in the canonical state namespace;
- descriptor-derived stage/activation inventory;
- source-drift and scope report.

## Outputs

- accepted-or-held boundary decision;
- exact owned/non-owned path list;
- v2 authoring field inventory;
- typed Phase 20 handoff or blocker record.
