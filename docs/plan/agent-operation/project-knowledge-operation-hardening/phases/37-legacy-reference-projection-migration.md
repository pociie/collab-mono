# Phase 37: Legacy Reference Projection Migration

- Phase ID: `phase-37-legacy-reference-projection-migration`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/project-knowledge-operation-hardening/project-knowledge-operation-hardening-roadmap.md`
- Phase revision: `1`
- Owner: `unassigned; required capability roles are documentation-governance-and-knowledge-publication-owners`
- Predecessor phase: `phase-35-knowledge-repository-gate-integration`
- Successor phase: `phase-40-agent-consumption-and-runtime-refactor-readiness`
- Canonical state ref: `.collab/memory/project-knowledge-operation-hardening/phase-37/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Migrate eligible legacy `docs/reference/**` pages to the current Projection,
Verification, and Execution Context contract without fabricating evidence or
hiding pages whose owners and sources cannot yet be recovered.

## Entry Gate

- Phase 35 has an accepted transition and settled resources;
- the exact legacy finding inventory and checker revision are immutable;
- candidate batches name owners, source readiness, and typed blockers;
- qualified independent knowledge, privacy, and architecture review can be
  requested after candidate freeze.

## Inputs And Evidence

Accepted Phase 35 gate evidence, the legacy migration inventory, reference
template and policy, reusable migration procedure, source tables, owners,
invalidation rules, checker revision, and dated external guidance.

## Owned Scope

- direct migration of evidence-recoverable reference pages;
- source/applicability review for owner-known pages;
- owner/source recovery records for blocked pages;
- exact-candidate author pre-review and independent review packet;
- warning reduction evidence without changing warning strength globally.

## Non-Scope

Runtime code or configuration, provider/query-mode selection, corpus or
manifest generation, `.collab/memory`, external publication, blanket warning
suppression, invented owners/sources, or acceptance by the candidate author.

## Allowed Task Kinds

- one `migration_writer` for the selected batch and inventory;
- read-only `knowledge_review`, `privacy_review`, and `architecture_review`
  after exact candidate freeze;
- one `transition_only` task after review and settlement.

## Execution Contract

Classify pages as direct candidate, source-review-required,
owner-source-recovery-required, or quarantine candidate. Migrate only pages
whose modern sections can be derived from explicit evidence. Preserve every
remaining warning with a reason, owner, wake condition, and stable fingerprint.
Freeze the exact candidate, run independent reviews, and transition separately.

## Observation

Record legacy page and field counts, missing sections, owner/source readiness,
batch, disposition, changed claim meaning, privacy and architecture findings,
checker revisions, candidate digest, review decisions, and resource settlement.

## Completion Contract

Every baseline warning is either resolved by an evidence-backed section or
retained with a typed blocker. No migrated page claims independent acceptance
without an eligible distinct reviewer bound to the exact candidate. The
repository checker still reports unresolved legacy debt.

## Stop Conditions

Stop on fabricated evidence, missing owner, ambiguous source revision,
unresolved privacy data, changed normative meaning, runtime path mutation,
candidate drift after review, or exhausted rejection limits.

## HITL Conditions

Require HITL to assign missing ownership, accept a source-authority change,
quarantine a current publication, waive a privacy or provenance blocker, or
proceed without the required independent review.

## Worker Settlement

Every migration, finding, review, validation, and handoff resource must be
terminal and released before transition. Author pre-review is not independent
review settlement.

## Validation

Run changed-document formatting and links, artifact/reference knowledge
fitness, repository boundary and gate-policy tests, loop architecture checks,
phase-plan validation, `git diff --check`, and repository fitness against the
exact candidate.

## Retry And Replan

Fingerprint page path, missing field set, source and owner revisions, checker
revision, and finding code. Retry only when evidence or candidate content
changes. Repeated unchanged ownership or reviewer blockers follow phase replan
policy instead of generating equivalent tasks.

## Blocked External Policy

Record unavailable owner, source, or reviewer with the exact subject, evidence
digest, wake condition, and reassessment rule. Do not infer approval from a
passing checker or unchanged publication status.

## Transition And Successor

An accepted transition may make Phase 40 ready with exact migration and review
evidence. It grants no runtime, provider, corpus, merge, or publication effect.

## Rollback

Revert or supersede only the unaccepted migration candidate, restore the prior
publication text when safe, and preserve the inventory, findings, and accepted
predecessors.

## Evidence

Predecessor transition, legacy inventory and checker digests, per-page source
and owner evidence, author pre-review, independent review records, exact
candidate tree, validation receipts, and settlement.

## Outputs

- accepted evidence-backed legacy migration batch;
- retained typed debt for ineligible pages;
- exact-candidate knowledge, privacy, and architecture review records;
- transition or typed blocker/replan record.
