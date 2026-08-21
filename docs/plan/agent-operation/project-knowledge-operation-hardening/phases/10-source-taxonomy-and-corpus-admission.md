# Phase 10: Source Taxonomy And Corpus Admission

- Phase ID: `phase-10-source-taxonomy-and-corpus-admission`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/project-knowledge-operation-hardening/project-knowledge-operation-hardening-roadmap.md`
- Phase revision: `1`
- Owner: `unassigned; required capability role is project-knowledge-context-owner`
- Predecessor phase: `none`
- Successor phase: `phase-20-catalog-projection-and-artifact-model`
- Canonical state ref: `.collab/memory/project-knowledge-operation-hardening/phase-10/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Define and deterministically validate the source classes and admission rules
that decide what may enter each project retrieval corpus.

## Entry Gate

- an owner accepts the roadmap and exact Phase 10 revision;
- baseline source observations are refreshed against an immutable candidate base;
- one writer/publication owner and an independent validator are bound;
- runtime and generated corpus paths remain excluded.

## Inputs And Evidence

- artifact knowledge policy/index and reference wiki policy/index;
- plan lifecycle, owner architecture, privacy, workspace-memory, and knowledge
  context contracts;
- dated routing manifest/query/domain baseline and exact source revisions.

## Owned Scope

- provider-neutral source taxonomy and corpus-admission profile/schema;
- precedence, inclusion, exclusion, conflict, freshness, sensitivity, license,
  deletion, historical-plan, generated, and runtime-private rules;
- deterministic checker, positive/adversarial fixtures, and bounded docs/indexes;
- report ledger updates for P-KNOW-001 and P-KNOW-002.

## Non-Scope

Corpus rebuild, index/provider selection, runtime retriever/domain changes,
endpoint/storage configuration, live memory ingestion, or external publication.

## Allowed Task Kinds

- one `contract_writer` for the exact schema/checker/docs bundle;
- read-only `source_authority_review`, `privacy_review`, and
  `historical_plan_applicability_review` after candidate freeze;
- one `transition_only` task after acceptance and settlement.

## Execution Contract

Use a pipeline: refresh inventory -> freeze taxonomy -> author schema/checker ->
add fixtures -> validate exact candidate -> independent review -> transition.
Every fixture binds source class and expected disposition; no fixture becomes a
canonical source.

## Observation

Record candidate base/tree, source counts by class, includes/excludes, conflict
and stale dispositions, privacy findings, checker version/results, review,
fingerprint, and resource settlement in canonical state.

## Completion Contract

Every recognized source class has an owner, lifecycle, authority, default
admission, required metadata, freshness, conflict, sensitivity, and deletion
rule. The checker rejects default admission of unselected plans, generated
storage, runtime memory, missing revisions, and unknown sensitivity while
allowing explicitly purpose-bound historical fixtures.

## Stop Conditions

Stop on unknown owner/authority, private or credential-bearing candidate,
runtime path change, ambiguous plan selection, overlapping writer claim,
unreproducible inventory, or exhausted rejection limit.

## HITL Conditions

Require a human decision to change source precedence, admit sensitive/private
content, treat plan history as current authority, waive deletion, widen scope,
or proceed without independent review.

## Worker Settlement

All phase-owned writers, reviews, validation, terminals, claims, and handoffs
must be terminal and released. Other-phase and user resources remain distinct;
unknown state blocks transition.

## Validation

Run focused schema/checker tests, artifact/reference knowledge fitness, strict
links, formatter checks, this roadmap's phase checker, `git diff --check`, and
repository fitness at the immutable candidate tree.

## Retry And Replan

Use a fingerprint over source class, admission rule, expected disposition, and
candidate revision. Correct one bounded failure per attempt. A repeated
fingerprint after two retries or three rejected candidates requires a new phase
revision and owner decision.

## Blocked External Policy

Record unavailable owner sources or legal/security classifications with source
digest, blocker owner, wake condition, and reassessment rule. Unchanged blockers
do not create equivalent Tasks.

## Transition And Successor

A digest-bound accepted transition may make the exact Phase 20 revision ready.
It does not rebuild a corpus or activate a retriever.

## Rollback

Supersede the candidate taxonomy/checker and preserve observations and rejected
fixtures. Do not alter original sources or delete plan history.

## Evidence

Inventory digest, taxonomy/profile/schema/checker digests, fixture results,
privacy/source reviews, exact candidate tree, acceptance, and settlement receipts.

## Outputs

- accepted source taxonomy and corpus-admission contract;
- deterministic checker and adversarial fixtures;
- indexed documentation and P-KNOW-001/002 disposition update;
- transition or typed blocker/replan record.
