# Phase 05: Domain Model And Context-Map Qualification

- Phase ID: `phase-05-domain-model-and-context-map-qualification`
- Plan status: `planned`
- Plan ref: `../00-roadmap.md`
- Phase revision: `4`
- Predecessor phase: `phase-00-baseline-and-checker-coverage`
- Successor phase: `phase-10-semantic-rules-and-responsibility-ownership`
- Authority effect: `none`

## Purpose

Qualify the artifact-architecture domain model and its context map before rule
ownership, documentation routing, package migration, or runtime binding relies
on that model. Keep semantic domains distinct from artifact-role directories
such as `core/`, `package/`, `hooks/`, `registry/`, and `scripts/`, and keep the
Loop Architecture domain model distinct from product source bounded contexts.

## Entry Gate

Phase 00 is accepted at an exact digest; the complete file, rule-candidate,
consumer, checker, generated-view, exclusion, and current domain-projection
inventories are frozen; the architecture-domain catalog, coverage index,
research packet, and checker results are current or carry typed stale/invalid
findings; one domain-model publication owner and an independent validator are
assigned.

## Owned Scope

- artifact-architecture domain identities, responsibilities,
  non-responsibilities, ubiquitous language, invariants, and owner refs;
- explicit separation between product bounded contexts, Loop Architecture
  semantic domains, artifact roles, documentation roles, and runtime layers;
- material rule-candidate to primary semantic-domain projection with
  per-rule secondary-domain relationships;
- versioned context-map edges, provided and consumed contracts, translation
  ownership, and anti-corruption boundaries;
- cross-domain dependency, constraint, reinforcement, tension, conflict,
  validation, observation, delivery, and reassessment relationships;
- domain-model source coverage, semantic review, digest integrity, limitations,
  and Phase 10 consumption contract;
- report-only orphan-domain, orphan-rule, ambiguous-owner, hidden-secondary-
  domain, invalid-edge, and stale-projection diagnostics.

## Non-Scope

No product-domain reclassification, source-module move, artifact-package move,
semantic rule rewrite, owner acceptance by the checker, runtime activation,
generated-router switch, public-ID rename, or enforcement promotion.

## Revision 4 Replan Binding

This plan candidate binds the Revision 3 plan commit
`dd68bf9e73745a88724c261d506640ecd51efc7e`, tree
`760ee9f35aa7259122b56552ab0e1eae86399f55`, and the consumed Revision 3
single-correction budget. The failed contribution remains dirty and uncommitted
in the preserved Revision 3 worktree with dirty-diff digest
`sha256:a3e0d7e70561bf616403dd7e8eee0f460884671234ab9e2c1cc6166b95b2b460`
and changed-path-set digest
`sha256:8d9a11cdc6d33c017396c5686ff53a45da57cd9e79caf975bfa0d13880d6c740`.
The plan-only Revision 4 branch does not contain that dirty source
contribution. A later approved correction must transfer or resume that exact
contribution under a fresh settlement receipt; Orca lineage does not prove
content transfer.

The one failing targeted test was
`proposed candidate preserves exact populations, per-target deferments, and no authority`.
Object-only `reportFromRecord(record)` did not receive the tracked
repository-formatted source text, so physical accounting was recomputed from a
different serialization and emitted `optimization_measurement_drift` at
`$.optimizationMeasurements`, followed by `validation_claim_mismatch` at
`$.validation`. The other 25 targeted tests passed. The canonical finding-set
fingerprint is
`sha256:b80f6f5a4e8e7e2cf026e4f956a6de986c972ac1abf8bfbf33e270524d122349`.

The preserved candidate is `291782` physical bytes and `8217` physical lines,
with raw digest
`sha256:5b1dfea4c1c80e5f9894c4970902d18852c070607fc3cabe4b27cda00f909169`,
internal digest
`sha256:5f118caf00d74dab88368afbbad3ff2d9b2a5ab018122ee7178703d6753bd33f`,
and projection digest
`sha256:72142aa130d7823cfa212345bb176359e29fa4897c9801f0923cd4fb460c175d`.
Domain, rule, edge, disposition, deferment, and projection semantic digests did
not drift.

Only after `@judangs` approves the exact Revision 4 plan digest does Revision 4
grant exactly one correction for the bound `b80f` finding. That correction must
begin from the preserved four-path dirty contribution and repair only that
finding by making object-only and tracked-file validation consume or derive one
canonical repository-formatted byte representation, then recompute the
validation claim from that same representation. The correction writer may
modify exactly these four paths:

1. `artifacts/loop-architecture/package/architecture-domain-research-contract/README.md`
2. `artifacts/loop-architecture/package/architecture-domain-research-contract/examples/artifact-architecture-domain-semantic-ir.candidate.json`
3. `artifacts/loop-architecture/package/architecture-domain-research-contract/scripts/check_architecture_domain_semantic_ir.cjs`
4. `artifacts/loop-architecture/package/architecture-domain-research-contract/scripts/test_check_architecture_domain_semantic_ir.cjs`

Schema, property-model, formatting-ignore, root package or workspace, and
module-boundary-map edits are forbidden. The correction must preserve semantic
populations, per-target deferments, authority `none`, and every semantic and
index digest. It must not discard the preserved contribution or regenerate from
the clean base unless deterministic equivalence to the preserved diff is
proven. A bounded plan-slicer document writer may produce only this plan
candidate; the candidate grants no approval, semantic acceptance, phase
transition, correction-writer admission, integration, publication, or
settlement effect. The separate exact approval admits the one correction
writer.

## Execution Contract

1. Bind the exact Phase 00 inventory, architecture-domain catalog, coverage
   index, research packet, documentation-surface catalog, registries, and
   semantic owner sources to one immutable source snapshot.
2. Reassess whether each of the 14 artifact-architecture domains remains a
   coherent responsibility boundary. Record accepted, revised, split, merged,
   deferred, conflicting, and owner-pending dispositions without treating the
   current catalog as accepted merely because its schema passes.
3. Define each accepted domain's responsibility, non-responsibility,
   ubiquitous language, invariants, semantic owner, provided collaborations,
   consumed collaborations, validation owner, and change triggers.
4. State that `core/`, `package/`, `hooks/`, `registry/`, `scripts/`, document
   roles, schemas, checkers, generated views, and runtime adapters are
   representation or implementation roles rather than domain identities.
5. State that product `core-domain`, `generic-sub-domain`, and
   `supporting-domain` boundaries remain owned by project/module architecture;
   this phase may reference but cannot redefine them.
6. Project every material rule candidate to one primary semantic domain or an
   explicit `domain_pending` finding. Preserve all material secondary-domain
   relationships per rule or claim rather than only per registry group or file.
7. Build a versioned context map whose edges name source domain, target domain,
   relationship kind, provided contract, consumed contract, translation or
   anti-corruption owner, rule refs, direction, limitations, and invalidation
   triggers.
8. Distinguish reciprocal domain collaboration from executable operation
   order. The domain context map may describe bidirectional collaboration; only
   a later operation graph may assert an acyclic hard execution order.
9. Compare file inventory, rule-candidate inventory, domain catalog, coverage
   index, documentation surfaces, owner sources, consumers, and context-map
   edges. Preserve gaps, conflicts, and unavailable relationships rather than
   assigning a convenient directory owner.
10. Regenerate the report-only domain research and coverage candidates against
    the exact source snapshot. Format through the repository wrapper, then bind
    the tracked byte count, tracked physical-line count, their baseline deltas,
    raw digest, and internal digest to the final repository-formatted byte
    representation. Repeat format, measure, digest, and regeneration until
    they reach a stable fixed point; write once, regenerate, and require
    generator output to equal the tracked bytes exactly. Run deterministic
    checks and independent semantic review separately.
11. Publish a Phase 10 consumption packet containing the accepted domain-model
    revision, context-map revision, rule projection, limitations, unresolved
    conflicts, owner-pending items, and invalidation conditions.
12. Prevent successor selection when a material domain boundary, cross-domain
    contract, translation owner, or current digest remains unresolved without
    an owner-approved deferment and non-enforcement boundary.

## Optimization Contract

Define one normalized semantic intermediate representation for domain, rule,
provided/consumed contract and context-map edge identity. Technical catalogs,
documentation surfaces, schemas and generated views must reference that IR or
an accepted projection rather than copying semantically equivalent owner facts.
Build forward and reverse relations for source→rule→domain→contract→consumer so
a material source change can identify the affected closure without rescanning
unrelated domains.

Compare IR and projection file/byte/property counts, duplicated semantic facts,
lookup hops and invalidation fan-out against Phase 00. The candidate is invalid
if normalization hides secondary domains, conflicts, limitations or translation
ownership, or if incremental impact differs from a full context-map comparison.
Physical directories and generated groups remain implementation indexes, never
semantic cache keys or ownership evidence by themselves.

## Completion Contract

- Every accepted artifact-architecture domain has one semantic owner or a
  blocking owner-pending disposition, plus explicit responsibility,
  non-responsibility, vocabulary, invariants, provided contracts, consumed
  contracts, and validation responsibility.
- Every material rule candidate has one primary semantic-domain disposition and
  preserves all known material secondary-domain relationships, conflicts, and
  unknowns.
- No physical path, artifact role, document role, runtime layer, provider, tool,
  or generated projection is treated as a domain merely because it groups
  files or implementation behavior.
- Product source bounded contexts and Loop Architecture artifact domains are
  separately named and no artifact-domain decision claims product-module
  authority.
- Every material cross-domain edge names both domains, relationship kind,
  contract or typed missing-contract finding, translation owner or
  non-applicability, rule refs, and invalidation conditions.
- File coverage, semantic-rule coverage, relationship coverage, route
  readiness, and runtime-consumer coverage are reported as separate dimensions.
- Registered-entry coverage is not reported as complete tracked-file or
  semantic coverage.
- Deterministic checks prove only structure, identity, digest, and closed-world
  relationships; semantic applicability and boundary acceptance require an
  independent owner review.
- The accepted Phase 10 input is bound to one exact source, catalog,
  context-map, rule-projection, validation, and review digest set.
- `P-EWO-011` has an exact domain-model, context-map, coverage-dimension and
  successor-consumption disposition.
- The Phase 05 portion of `P-EWO-012` has a normalized semantic IR, forward and
  reverse impact relations, measured duplication/invalidation cost and exact
  equivalence with full domain/context-map validation.

## Validation

Run architecture-domain catalog, coverage, research, workflow-projection, and
evaluation checks; documentation-surface source/digest checks; exact inventory
set comparison; orphan/duplicate/ambiguous-domain fixtures; cross-domain edge,
translation, and hidden-secondary-domain fixtures; ubiquitous-language, link,
loop, and repository fitness; and independent semantic-domain/context-map
review. Record report-only limitations and pre-existing stale digests
separately from phase-introduced findings. Prove generator-to-tracked byte
equality, repository-format idempotence with no second-pass change, final-byte
physical accounting, object-only and tracked-file validation parity, raw and
internal digest readback, and all targeted tests while preserving the semantic
population, disposition, per-target deferment, authority, and index-projection
digests.

## Retry And Replan

Revision 4 permits only the one correction bound above after exact-digest
approval. Any additional failure, unchanged finding fingerprint, scope growth,
schema or property-model growth, semantic drift, semantic population,
disposition, per-target deferment, authority, or semantic/index-projection
digest drift, formatting-ignore change, or need for another property stops the
candidate and routes to replan and the material owner; no equivalent retry is
admissible.

## External Blocker Policy

Unavailable product-domain owners, active overlapping architecture plans, or
unverifiable consumers remain `owner_pending`, `blocked_by_predecessor`, or
`unavailable`. They cannot be normalized into the nearest artifact directory,
an inferred context-map edge, or implicit acceptance of the current catalog.

## Transition And Successor

Phase 10 remains closed. After the one correction and exact-commit independent
validation, final unseen semantic packet approval by `@judangs` is a separate
later gate; approval of this Revision 4 plan cannot satisfy it. Phase 10 may be
selected only after the exact domain model, context map, rule-domain projection,
limitations, independent semantic review, transition, and resource settlement
are accepted together. Any material source, owner, domain, edge, or consumer
change invalidates the affected qualification before Phase 10 uses it.

## Rollback

Restore the previously accepted report-only domain catalog and projections as
one compatible unit. Preserve the Phase 00 inventory, rejected domain
classifications, conflicts, limitations, review, and digest evidence; do not
move files or rewrite semantic owner sources as rollback.

## Evidence

Retain the exact source snapshot, domain-boundary decisions, responsibility and
vocabulary records, rule-domain coverage, context map, provided/consumed and
translation contracts, conflicts and unknowns, deterministic reports,
independent review, candidate digests, transition, and settlement receipts.
