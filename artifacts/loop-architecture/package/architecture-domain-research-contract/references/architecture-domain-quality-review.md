# Architecture Domain Quality Review

## Review Status

`changes_required_before_integration`

This is a report-only architecture review of the first artifact-domain research
candidate and its workflow-execution predecessor. It records engineering
findings; it is not independent acceptance, integration approval, risk
acceptance, publication, promotion, or settlement evidence.

## Subject

- research candidate:
  `2472a91d1e38bd3a2430cfd984fb025edec7320b`;
- workflow-execution predecessor:
  `98e453aab3509d11b1a872454f3e361d618c85d6`;
- research-candidate tree:
  `f8f920164813e892d41e6974979c3a0021fe76a3`;
- scope: tracked `artifacts/**` architecture and its deterministic checks;
- excluded: live runtime authority, provider state, product source, target
  integration, publication, and final settlement.

## Strengths

1. The package is explicitly artifact-only, provider-neutral, immutable, and
   report-only.
2. Fourteen domains separate responsibilities that were previously scattered
   across core governance, packages, agents, and operation loops.
3. Thirteen trait dimensions express composition or tension rather than one
   scalar architecture score.
4. Findings, unknowns, conflicts, and dispositions have separate identities,
   and fan-in is lossless.
5. Work applications derive only from accepted claims and preserve owner versus
   validator separation.
6. Prompt material, private reasoning, transcripts, credentials, local paths,
   and runtime handles are excluded from tracked packets.
7. Package, executor, and observation tests cover integrity, evidence binding,
   synthesis, dependencies, prompt binding, gates, self-validation, privacy,
   exact research joins, all fourteen domains, adversarial families, and
   metamorphic equivalence.

## Correction Disposition

| Finding | Disposition                         | Correction evidence                                                                                                                          | Remaining limitation                                                                 |
| ------- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| ARQ-001 | implemented                         | exact 108-entry registry coverage index, schema, checker, and negative tests                                                                 | registry mutation requires a new digest and review                                   |
| ARQ-002 | implemented                         | application digest, route revision/digest binding, workflow projection, executor research provenance                                         | example remains blocked until a separately validated external route exists           |
| ARQ-003 | implemented                         | revision, authority, observation time, freshness, applicability, sensitivity, and access metadata with negative checks                       | semantic source authority still requires owner review                                |
| ARQ-004 | implemented for deterministic scope | 14 representative domain cases plus missing evidence, conflict, route drift, capability absence, privacy, correlation, and metamorphic cases | measured false-positive/negative and runtime-parity evidence remain unavailable      |
| ARQ-005 | implemented for package fitness     | declared AJV prerequisite and typed `unavailable` fitness result on load failure                                                             | dependency ownership and setup parity remain promotion decisions                     |
| ARQ-006 | implemented                         | optional observation provenance and exact research-to-execution join required for accepted research-derived outcomes                         | live event correlation is not demonstrated by synthetic fixtures                     |
| ARQ-007 | open, integration-blocking          | concurrent target ownership is preserved as a stop condition                                                                                 | target settlement, rebase, digest refresh, and independent review are still required |

## Findings

### ARQ-001 — Registry coverage is not complete

- severity: high;
- evidence: the catalog has representative primary references, while the
  registry contains a larger unique linked population and no exact coverage
  projection;
- risk: an unclassified or multiply owned artifact can bypass domain research
  or cause duplicated contract responsibility;
- required correction: exact registry coverage record and checker;
- revalidation: compare the current registry digest and exact link set.
- correction status: implemented in the isolated candidate; not independently
  accepted.

### ARQ-002 — Research adoption is not digest-joined

- severity: high;
- evidence: work applications contain `routeDecisionRef`, while the workflow
  executor accepts a generic candidate and `claimBundleRef` without a typed
  research packet/application binding;
- risk: execution can cite a plausible research identity without proving which
  immutable findings were used;
- required correction: route revision/digest plus research-to-workflow
  projection and optional executor provenance binding;
- revalidation: mutate packet, application, route, candidate, and output
  digests independently and require rejection.
- correction status: implemented in the isolated candidate; the example
  correctly remains ineligible while route and gates are external or missing.

### ARQ-003 — Source qualification is weaker than the documented research goal

- severity: high;
- evidence: source records carry ref, digest, evidence kind, and roles but not
  authority class, source revision, freshness, applicability, or access
  classification;
- risk: current, stale, authoritative, secondary, and restricted sources can be
  structurally indistinguishable;
- required correction: qualified source metadata and non-weakening access
  checks;
- revalidation: stale, unavailable/current, revision-drift, and access-weakening
  fixtures.
- correction status: implemented in the isolated candidate.

### ARQ-004 — Evaluation is not representative

- severity: high;
- evidence: the example exercises three of fourteen domains, contains no
  material conflict or dissent, and the tests are deterministic synthetic
  mutations;
- risk: schema strength may be mistaken for semantic completeness or real
  routing quality;
- required correction: fourteen-domain evaluation matrix, ambiguity,
  conflict, privacy, correlation, and metamorphic families;
- revalidation: deterministic oracle agreement plus separate future
  false-positive/negative review.
- correction status: deterministic scope implemented; empirical review remains
  unavailable and cannot be inferred from the passing corpus.

### ARQ-005 — Runtime validation prerequisites are implicit

- severity: medium;
- evidence: AJV is resolved when repository dependencies are materialized but
  is absent in a setup-skipped isolated worktree;
- risk: a historical pass can be confused with currently reproducible
  validation;
- required correction: document the prerequisite, return typed unavailable
  evidence, and evaluate a stable checker runtime owner before promotion;
- revalidation: run the package in the declared repository setup and in a
  deliberately unavailable setup.
- correction status: implemented at the package-fitness boundary with a typed
  unavailable report and unit fixture.

### ARQ-006 — Observation lacks a research join

- severity: medium;
- evidence: workflow observation joins phase through settlement but has no
  exact research packet/application/candidate edge;
- risk: pattern or cost conclusions cannot be attributed to the research
  evidence that selected the architecture;
- required correction: optional research provenance and join status with
  metric suppression on weak joins;
- revalidation: exact, partial, unavailable, and not-applicable join fixtures.
- correction status: exact and partial accepted-outcome behavior implemented;
  unavailable and not-applicable retain the same non-exact suppression rule.

### ARQ-007 — Knowledge ownership is changing concurrently

- severity: blocking at target reconciliation;
- evidence: active target changes affect the knowledge repository entry point
  and knowledge-context contract used by the source snapshot;
- risk: the candidate may duplicate new assessment, store-projection, or
  consumption responsibilities and its source digest may be stale;
- required correction: settle the knowledge change, rebase, reassess ownership,
  refresh source and packet digests, and rerun independent review;
- revalidation: exact target-tree comparison after settlement.

## Decision

ARQ-001 through ARQ-006 are corrected as report-only candidate behavior.
ARQ-007 remains open. Keep the result in the isolated stacked candidate and do
not integrate, publish, promote, or claim independent acceptance before target
ownership settles and every digest-sensitive input is refreshed.

## Validation Evidence And Limits

- 78 architecture-domain package tests, 47 workflow-execution tests, and 18
  workflow-observation tests pass;
- 40 dependent agent-review architecture tests pass after refreshing the exact
  workflow-observation schema digest in both bound examples;
- loop-package, artifact-link, loop-registry, and loop-architecture checks
  report zero issues and zero warnings;
- repository `npm run fitness` passes; Turbo reports that no package-local
  fitness tasks are defined, which is environment information rather than a
  passing package test;
- package fitness composes catalog, registry coverage, research packet,
  workflow projection, and evaluation corpus checks;
- the workflow executor validates complete optional research provenance and
  rejects candidate identity or digest mismatch;
- workflow observation requires packet, application, and projection refs in
  selection evidence and an exact research join for accepted outcomes;
- all checks are local and synthetic; they do not prove live provider state,
  semantic truth, runtime capability, external routing, gate satisfaction,
  empirical quality improvement, target compatibility, or settlement;
- author-run validation is correction evidence only, not the independent
  review required below.

## Independent Review Requirement

The author of the correction may not issue terminal validation, candidate
acceptance, or integration. An independent reviewer must freeze the corrected
commit/tree, inspect every finding disposition and limitation, rerun the exact
validation ladder, and publish a separate digest-bound review result.
