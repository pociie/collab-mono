# Phase 20: Catalog, Projection, And Generated Artifact Model

- Phase ID: `phase-20-catalog-projection-and-artifact-model`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/project-knowledge-operation-hardening/project-knowledge-operation-hardening-roadmap.md`
- Phase revision: `1`
- Owner: `unassigned; required capability roles are knowledge-context-contract-and-project-structure-owners`
- Predecessor phase: `phase-10-source-taxonomy-and-corpus-admission`
- Successor phase: `phase-25-knowledge-anti-corruption-and-context-assessment`
- Canonical state ref: `.collab/memory/project-knowledge-operation-hardening/phase-20/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Define the provider-neutral catalog snapshot, corpus Projection, synchronization,
and generated-artifact ownership needed to materialize admitted sources without
turning the index into a canonical store.

## Entry Gate

- Phase 10 has an accepted digest-bound transition and settled resources;
- the exact source taxonomy/admission revision is immutable;
- project structure and artifact owners accept the proposed path slice;
- no runtime retriever or active corpus mutation is included.

## Inputs And Evidence

Accepted Phase 10 contract, knowledge Projection/Execution Context contract,
project structure and generated-output rules, current builder/exporter/manifest
observations, and deletion/privacy requirements.

## Owned Scope

- catalog snapshot and derived corpus manifest contracts;
- reusable `knowledge-source-catalog/v1`, `knowledge-corpus-projection/v1`, and
  `knowledge-corpus-sync-observation/v1` records;
- source/item revision, lineage, transformation, lossy, access, freshness,
  tombstone, rebuild, and cache invalidation fields;
- generated artifact ownership/path proposal and migration assessment;
- deterministic examples/checkers and report updates for P-KNOW-002/004/005.

## Non-Scope

Production index build, data migration, provider/embedding choice, `apps/**` or
`e2e/**` behavior change, endpoint configuration, and runtime activation.

## Allowed Task Kinds

- one `contract_writer` for catalog/corpus/artifact contracts;
- read-only `project_structure_review`, `provenance_review`, and
  `retention_privacy_review` on an immutable candidate;
- one `transition_only` task after settlement.

## Execution Contract

Pipeline the accepted admission profile into catalog schema, corpus schema,
artifact path policy, examples, checker, independent review, and transition.
Preserve mappings from every derived item to an admitted source revision.

## Observation

Capture predecessor digest, schema and path-policy revisions, transformation
lineage coverage, tombstone/rebuild cases, privacy results, candidate tree,
reviews, fingerprints, and per-resource settlement.

## Completion Contract

The contract distinguishes canonical catalog, maintained Projection, generated
corpus, provider-specific index, cache, and task context. It rejects untraceable
items, stale catalog binding, generated outputs under owner/plan documents,
missing deletion treatment, and provider metadata in provider-neutral evidence.

## Stop Conditions

Stop on project-structure ownership conflict, migration effect, private path or
secret exposure, non-reproducible transformation, predecessor drift, runtime
mutation, or exhausted rejection limits.

## HITL Conditions

Require HITL to select a new tracked/generated root, retain sensitive material,
waive lineage/deletion, change root workspace configuration, or authorize
migration/runtime effects.

## Worker Settlement

Transition requires all phase claims, reviews, candidate resources, and
terminals to be terminal/released. A retained external service or unknown cache
owner blocks transition.

## Validation

Run focused schema/checker/example tests, project-structure and documentation
fitness, strict links, formatter checks, phase-plan validation,
`git diff --check`, and repository fitness on the exact candidate.

## Retry And Replan

Fingerprint artifact role, path, schema revision, transformation rule, and
failure code. Retry only the invalidated scope. Repeated path/owner conflict or
limits exhaustion requires replan/HITL.

## Blocked External Policy

Record missing storage/retention/security owner, digest, wake condition, and one
reassessment rule. Do not infer a target root or provider from existing paths.

## Transition And Successor

An accepted transition may make Phase 25 ready with exact catalog/corpus
contracts. It does not generate, index, deploy, or query a production corpus.

## Rollback

Supersede the unaccepted schemas/path proposal and preserve Phase 10 and
observations. Do not move or delete current generated files in this phase.

## Evidence

Predecessor transition, catalog/corpus/path-policy digests, fixture and checker
receipts, independent reviews, candidate tree, and settlement.

## Outputs

- accepted provider-neutral catalog/corpus contracts;
- generated-artifact ownership and migration recommendation;
- provenance, synchronization, tombstone, and cache invalidation checks;
- transition or typed blocker/replan record.
