# Phase 05: Domain Model And Context-Map Qualification

- Phase ID: `phase-05-domain-model-and-context-map-qualification`
- Plan status: `planned`
- Plan ref: `../00-roadmap.md`
- Phase revision: `3`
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

## Revision 3 Replan Binding

This amendment candidate binds the rejected predecessor commit
`58c4ca2985a3ac8893d69fe30cd53f1913a55262`, tree
`303fb295656cd567ed91d6f4903a653082a1872c`, finding
`PH05-FORMAT-VALIDATION-001`, and finding fingerprint
`sha256:2c75e107c5de6f2811e73aeb6c7e543914c65cb996dd1511d489e81cf599a0ae`.
Revision 2's one-correction budget is consumed. Only after `@judangs` approves
the exact revision-3 amendment digest does revision 3 grant exactly one
correction for that finding.

That correction writer may modify exactly these four paths:

1. `artifacts/loop-architecture/package/architecture-domain-research-contract/README.md`
2. `artifacts/loop-architecture/package/architecture-domain-research-contract/examples/artifact-architecture-domain-semantic-ir.candidate.json`
3. `artifacts/loop-architecture/package/architecture-domain-research-contract/scripts/check_architecture_domain_semantic_ir.cjs`
4. `artifacts/loop-architecture/package/architecture-domain-research-contract/scripts/test_check_architecture_domain_semantic_ir.cjs`

Schema, formatting-ignore, root package or workspace, and module-boundary-map
edits are forbidden. A bounded plan-slicer document writer may produce only
this amendment candidate; the candidate grants no approval, semantic
acceptance, phase transition, correction-writer admission, integration,
publication, or settlement effect. The separate exact approval admits the
one correction writer.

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
physical accounting, and raw and internal digest readback while preserving the
semantic population, disposition, deferment, and index-projection digests.

## Retry And Replan

Revision 3 permits only the correction bound above. An unchanged repeat,
semantic population, disposition, deferment, or index-projection digest drift,
any formatting-ignore change, scope growth, or any further rejection stops the
candidate and routes to replan and the material owner; no equivalent retry is
admissible.

## External Blocker Policy

Unavailable product-domain owners, active overlapping architecture plans, or
unverifiable consumers remain `owner_pending`, `blocked_by_predecessor`, or
`unavailable`. They cannot be normalized into the nearest artifact directory,
an inferred context-map edge, or implicit acceptance of the current catalog.

## Transition And Successor

Phase 10 remains closed. After the one correction and exact-commit independent
validation, final unseen-packet approval by `@judangs` is a separate later gate;
approval of this amendment cannot satisfy it. Phase 10 may be selected only
after the exact domain model, context map, rule-domain projection, limitations,
independent semantic review, transition, and resource settlement are accepted
together. Any material source, owner, domain, edge, or consumer change
invalidates the affected qualification before Phase 10 uses it.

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
