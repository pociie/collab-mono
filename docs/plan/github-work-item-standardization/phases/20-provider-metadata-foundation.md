# Phase 20: Provider Metadata Foundation

- Phase ID: `github-standardization-provider-foundation`
- Plan status: `completed`
- Plan ref: `docs/plan/github-work-item-standardization/github-work-item-standardization-roadmap.md`
- Phase revision: `1`
- Owner: `owner:github-provider-metadata`
- Predecessor phase: `github-standardization-baseline-contract`
- Successor phase: `github-standardization-repository-migration`
- Canonical state ref: `.collab/memory/plans/github-work-item-standardization/phase-20.json`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Provision and verify the provider-side category and Field vocabulary before
repository templates or backlog items depend on it.

## Entry Gate

Require `read:project` plus the minimum approved write scopes, fresh Issue
Type/label/Project/Field/workflow inventory, organization and Project owner
approval, exact target identities, dry-run diff, and a rollback map.

## Inputs And Evidence

Use the accepted Phase 10 digest, current provider read-back, target model,
option mapping, item membership, automation inventory, authorization record,
and conflict decisions for existing same-name metadata.

## Owned Scope

Own organization `Docs` Issue Type, exactly four repository category labels,
Project Fields/options, bounded built-in workflows, read-back verification,
and provider change receipts.

## Non-Scope

Exclude deleting old labels, bulk item migration, body rewrites, repository
form/check changes, historical PR backfill, Orca dispatch, merge, and effects.

## Allowed Task Kinds

Allow provider inventory, dry-run planning, one serialized metadata writer,
independent read-back validation, and bounded rollback on the exact objects.

## Execution Contract

Snapshot identifiers and values first. Apply additive or reversible changes in
dependency order: Issue Type, labels, Fields/options, then workflows. Re-read
every object by stable identity and do not infer success from API acceptance.

## Observation

Capture scopes, organization/repository/Project identities, before/after object
IDs, labels, Field types/options, workflows, API receipts, rate limits, and
independent read-back digests.

## Completion Contract

`Docs`, all four category labels, every required typed Field and option, and
approved workflows exist once with stable identities; no old label is removed;
read-back and rollback evidence are accepted.

## Stop Conditions

Stop for missing visibility or authority, ambiguous Project identity, name/type
collision, unexpected populated Field, destructive automation, partial write
without read-back, stale inventory, or an unrelated provider change.

## HITL Conditions

Require owner choice for existing incompatible Fields, historical values,
workflow effects, label colors/descriptions, org-wide Issue Type impact, scope
expansion, or any non-reversible change.

## Worker Settlement

The provider writer must be terminal before validation. Pending API operations,
leases, credentials, and partial objects are recorded per resource; none are
treated as settled from task status alone.

## Validation

Run fresh GraphQL/REST read-back, exact option comparison, duplicate detection,
workflow inspection, no-deletion assertions, permission minimization review,
and sanitized receipt validation.

## Retry And Replan

Retry only a proven idempotent operation after a changed provider fingerprint.
Two identical failures or one incompatible populated object returns to replan.

## Blocked External Policy

If future credentials lose Project visibility or mutation authority, retain the
last accepted provider digest as historical evidence and stop successor writes
until a fresh read-back proves the changed capability. Do not infer provider
absence from an under-scoped token.

## Transition And Successor

An accepted transition binds provider object identities, options, workflows,
read-back digest, rollback map, and settlement before selecting repository and
backlog migration.

## Rollback

Disable newly added workflows and remove only newly created, empty, receipt-
bound objects with owner approval. Never delete pre-existing or populated data.

## Evidence

Retain sanitized before/after inventories, authorization, object identity map,
dry-run, receipts, read-back, validation, and rollback evidence.

## Outputs

Produce a verified provider foundation and an immutable mapping consumed by
Phase 30.
