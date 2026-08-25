# Phase 10: Semantic Rules And Responsibility Ownership

- Phase ID: `phase-10-semantic-rules-and-responsibility-ownership`
- Plan status: `planned`
- Plan ref: `../00-roadmap.md`
- Phase revision: `2`
- Predecessor phase: `phase-05-domain-model-and-context-map-qualification`
- Successor phase: `phase-20-operation-order-and-lifecycle-vocabulary`
- Authority effect: `none`

## Purpose

Create a complete report-only projection of material rules, their semantic
owners, consumers, normative force, enforcement state, conflicts, and
supersession relationships.

## Entry Gate

Phase 05 is accepted at an exact digest; eligible surfaces and exclusions,
artifact-domain model, context map, rule-domain projection, limitations and
unresolved owner dispositions are frozen; active adjacent-plan ownership is
current; one publication writer owns the shared catalog candidate.

## Owned Scope

- versioned rule-record and responsibility-binding schemas;
- rule and responsibility catalogs derived from eligible surfaces;
- per-rule primary/secondary domain, provided/consumed contract,
  cross-domain-edge and translation-owner bindings;
- BCP 14-style requirements-language convention;
- canonical, specialization, projection, duplicate, conflict, gap, and history
  dispositions;
- owner-pending and exception/expiry representation.
- work-context storage, reference, retention, publication, and narrative-owner
  responsibilities across report, runtime, evidence, review, and knowledge.
- versioned tracked-file admission record and canonical-root vocabulary;
- deprecated-root ownership, relocation, deletion, and no-recreation
  responsibilities.
- engineering-operation stage, runtime-consumer, effect-owner, evidence-producer,
  validator, acceptance-owner, observability and unsupported/bypass
  responsibilities.
- conformance-level vocabulary for `declared`, `delivered`,
  `structurally_checked`, `runtime_observed`, `effect_enforced`, and
  `outcome_accepted`.

## Non-Scope

No automatic prose truth judgment, owner acceptance, runtime enforcement,
public identifier rename, operation-order selection, or generated-document
replacement.

## Execution Contract

1. Partition material rule candidates through the exact accepted
   architecture-domain model and context map. Treat files and artifact-role
   directories as projections, not semantic ownership units.
2. Extract material rule claims with stable IDs and exact source locations.
3. Ask semantic owners to resolve duplicates, specializations, conflicts, and
   gaps; the extractor must not decide ownership.
4. Separate `normativeLevel`, `authorityEffect`, `enforcementState`, and
   lifecycle.
5. Require one canonical owner or explicit `owner_pending` for each material
   responsibility.
6. Record consumer refs, compatibility, supersession, exception owner, expiry,
   and reassessment triggers.
7. Define `docs/report/<topic>/solution.md` as the canonical topic narrative
   ledger while preserving separate runtime, phase, review, acceptance, and
   reusable-rule owners.
8. Require authored rationale to carry problem/evidence/decision refs,
   alternatives, tradeoffs, limitations, and reassessment triggers without
   prompt, transcript, or private reasoning.
9. Require every new tracked file/directory to declare purpose, semantic owner,
   state class, lifecycle, authority, privacy/retention, canonical root, and
   index/registry disposition before admission.
10. Assign deletion and recreation-gate ownership for both deprecated roots
    without making their existing files current or normative.
11. Validate catalog/source drift, wrong-root placement, missing admission
    fields, and adversarial aliases.
12. Extend each eligible operational rule projection with `operationalStage`,
    `runtimeConsumerRef`, `requiredBefore`, `effectClass`,
    `capabilityOwnerRef`, `evidenceProducerRef`, `validatorRef`,
    `acceptanceOwnerRef`, `observabilityRequirementRef`, `bypassDisposition`
    and `unsupportedDisposition` as applicable.
13. Record every conformance level independently and require exact source,
    consumer and evidence refs before a higher level may be reported.
14. Resolve responsibility for reusable-artifact coverage, dynamic-gap
    approval, external-tool context, adapter qualification, runtime-local
    effect material, provider readback and normalized receipts.
15. Add `semanticDomainId`, material `secondaryDomainIds`,
    `providedContractRefs`, `consumedContractRefs`, `crossDomainEdgeRefs` and
    `translationOwnerRef` or typed non-applicability/pending dispositions to
    rule records as required by the accepted Phase 05 model.
16. When one document projects rules from several domains, preserve one owner
    per rule and explicit projection refs. Split or redirect the document only
    through a compatibility decision; never assign every contained rule to the
    document's primary domain for convenience.
17. Build conflict and omission matrices across rules, domains, owner sources,
    consumers, checkers and generated views. A conflict stays unresolved until
    the material semantic owner records its disposition.

## Optimization Contract

Define a common record envelope for identity, revision/digest, owner,
authority, lifecycle, retention and source provenance, with discriminated
payloads for rule, responsibility, admission and conformance states. Reuse
stable `$defs`/`$ref` and content digests for repeated structure; do not copy
owner text or high-cardinality runtime identifiers into every record.

For every added property, record its semantic owner, consumers, required state,
omission meaning, `not_applicable` meaning, compatibility default and retirement
condition. Publish representative property-count and serialized-payload budgets
as owner-reviewed observations, not automatic thresholds. A smaller schema is
not an improvement if it conflates unknown, omitted, unavailable and
not-applicable states, weakens validation, or pushes required joins into
unstructured prose.

## Completion Contract

- Every eligible material rule has a stable ID and source revision.
- Every eligible material rule resolves the accepted Phase 05 primary domain,
  preserves its material secondary-domain relationships, and binds required
  provided/consumed and translation contracts or a typed blocking finding.
- Every material responsibility has one owner or a blocking owner-pending
  disposition.
- No generated projection is treated as an independent owner.
- Normative and informative text are distinguishable.
- `MUST`, `SHOULD`, and `MAY` semantics are documented without converting all
  guidance into hard gates.
- Every conflict has an owner disposition, residual risk, and invalidation
  condition.
- Every work-context datum has one semantic owner, canonical location or typed
  non-persistence decision, retention/publication boundary, and allowed
  reference direction.
- Narrative rationale cannot overwrite runtime facts or grant review,
  acceptance, integration, or execution authority.
- No deprecated root is a valid target for a new rule, evidence, review, or
  runtime record.
- Unknown purpose or ownership fails closed as `owner_pending` or
  `location_pending`; a convenient directory name is not admission evidence.
- A rule with no runtime consumer, checker, delivery or observation owner has a
  typed gap and cannot be reported above the evidence-supported conformance
  level.
- Compatibility, selection, activation, completion, acceptance and convergence
  are not collapsed into one lifecycle field.
- Common policy, provider guide, adapter manifest, operation binding, local
  execution envelope and effect receipt each have one non-overlapping owner.
- No file path, package role, hook, registry entry, checker or generated surface
  becomes the semantic owner of all rules it contains or projects.
- Rule/source, rule/domain, rule/consumer, domain-contract and generated-view
  parity checks have no silent orphan or hidden-secondary-domain result.
- The rule-ownership portion of `P-EWO-011` has exact primary/secondary-domain,
  contract, conflict and consumer dispositions.
- The Phase 10 portion of `P-EWO-012` has a reusable envelope, state-specific
  payloads, ref/digest reuse, explicit omission semantics and measured property/
  payload cost with compatibility and semantic guardrails.

## Validation

Run schema/catalog tests, duplicate/alias/conflict fixtures, rule-domain and
provided/consumed contract parity, translation-owner, hidden-secondary-domain,
orphan and generated drift checks, ubiquitous-language and
documentation-surface checks, links, loop fitness, and independent
semantic-owner review.

## Retry And Replan

One correction is permitted after a changed rule/source/owner fingerprint. An
unchanged ownership conflict stops catalog publication and routes to the
material decision owner.

## External Blocker Policy

Unreachable owners, unsettled predecessor plans, or unavailable source truth
remain explicit blockers. They cannot become implicit approval or
lowest-common-denominator wording.

## Transition And Successor

Phase 20 may start only when the exact rule/responsibility catalogs and all
high-severity ownership conflicts are accepted or explicitly deferred with an
owner, expiry, and non-enforcement boundary.

## Rollback

Restore the prior catalog version and remove new consumer routing. Preserve
rule extraction and rejected owner dispositions as non-authoritative evidence.

## Evidence

Retain the coverage matrix, rule/owner decisions, conflict dispositions,
schema/checker reports, candidate digest, independent review, transition, and
settlement receipts.
