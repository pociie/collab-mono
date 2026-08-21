# Architecture Domain Quality Improvement Plan

## Purpose

This report-only plan closes the quality gaps found after the first
`architecture-domain-research-contract/v1` candidate. It is restricted to
`artifacts/**` and does not select a repository phase, assign a runtime worker,
grant write or effect authority, accept a candidate, integrate a contribution,
publish knowledge, or settle a worktree.

The implementation objective is to make artifact-domain research usable as a
reproducible input to existing routing, workflow execution, review, and
observability contracts without creating a second workflow engine.

## Frozen Baseline And Predecessor

- implementation base: `2472a91d1e38bd3a2430cfd984fb025edec7320b`;
- workflow-execution predecessor:
  `98e453aab3509d11b1a872454f3e361d618c85d6`;
- predecessor disposition: committed, clean, report-only, independently
  unaccepted, and not integrated at plan creation;
- implementation surface: an isolated child worktree based on the exact
  architecture-domain candidate;
- integration constraint: review and reconcile the workflow-execution
  predecessor before accepting or integrating this stacked candidate.

A source, catalog, registry, predecessor, or target change invalidates the
affected evidence and requires a new digest-bound review. This plan never
authorizes rebasing, integration, or target mutation.

## Problems To Resolve

1. The catalog names representative sources but does not prove complete
   coverage of the loop-artifact registry.
2. Source snapshots omit authority, revision, freshness, applicability, and
   sensitivity/access metadata required by the knowledge domain.
3. A work application carries an opaque route-decision reference without an
   exact revision and digest.
4. The workflow-pattern executor has no typed research-packet provenance
   binding, so a generic claim bundle cannot prove which research application
   was adopted.
5. The current example exercises only three domains and contains no material
   conflict or dissent case.
6. The package checker is not invoked by a package-specific architecture
   fitness entrypoint, and its runtime dependency is available only when the
   repository setup materializes AJV.
7. Workflow observation cannot join a research packet and application to the
   accepted execution candidate by exact digest.
8. No independent architecture-review record covers the exact stacked
   candidate and the limitations above.

## Ordered Implementation Slices

### Slice 1 — Registry Coverage

Create a closed coverage record, schema, checker, and adversarial tests. The
record must classify every unique portable artifact entry linked from the
loop-artifact registry, preserve one primary domain, optional secondary
domains, responsibility owner, applicable trait dimensions, and a bounded
rationale. Missing, extra, duplicate, stale-registry, unknown-domain, and
primary-owner-overlap cases must fail.

Completion evidence:

- registry links and coverage entries are an exact set;
- every catalog domain has primary coverage;
- every catalog primary source that is registered maps to its owning domain;
- coverage integrity and registry content digests are current;
- positive and negative tests pass.

### Slice 2 — Evidence Qualification

Strengthen source entries with a source revision, authority class, observation
time, freshness state, applicability scope, sensitivity, and access class.
Reject a less restrictive access class, an unavailable source presented as
current, or evidence whose revision conflicts with the bound commit.

Completion evidence:

- the example carries the new metadata for every source;
- source and packet digests are regenerated;
- negative tests cover access weakening, unavailable/current collapse, and
  source revision drift.

### Slice 3 — Route And Workflow Adoption

Add an immutable work-application projection that binds one checked research
packet and accepted claim set to one exact route decision and one existing
loop-phase workflow candidate. Extend workflow-pattern execution with an
optional, typed research-provenance binding. Absence remains valid for
non-research workflows; presence must be complete and consistent.

The projection remains report-only. It cannot turn `required_external` route
or gate evidence into accepted execution input.

Completion evidence:

- packet, catalog, application, claim, route, workflow candidate, output,
  capability, gate, prompt, and observation refs are exact and digest-bound;
- the projection checker loads the bound packet and cross-validates the
  selected application;
- the workflow executor rejects partial, mismatched, or digest-stale research
  provenance;
- no new workflow or authority owner is introduced.

### Slice 4 — Representative Evaluation

Create a synthetic, provider-neutral evaluation corpus that covers all fourteen
domains plus missing evidence, material conflict, route drift, capability
absence, privacy attacks, correlation disclosure, and metamorphic-equivalence
cases. The dataset evaluates deterministic contract behavior only and must not
claim live routing quality, semantic truth, or runtime parity.

Completion evidence:

- all domains appear in the declared coverage matrix;
- required positive, negative, ambiguous, stale, privacy, and metamorphic case
  families exist;
- the checker derives outcomes rather than trusting fixture labels;
- false-positive and false-negative review remain explicitly unavailable until
  independently measured.

### Slice 5 — Review, Fitness, And Observation

Add a package fitness entrypoint, a report-only architecture-review record, and
exact research joins for workflow-pattern observation. Fitness runs the
catalog, coverage, packet, projection, and evaluation checks. Observation
suppresses accepted-outcome or efficiency conclusions when the research join
is partial or unavailable.

Completion evidence:

- targeted checks and tests pass in a declared repository setup;
- review findings retain severity, evidence, limitation, disposition, owner,
  and revalidation requirement;
- research-to-execution join quality is explicit;
- central repository fitness adoption remains a separate owner decision.

## Architecture Review Lenses

Every immutable candidate is reviewed through four non-interchangeable lenses:

1. **language, responsibility, and reuse** — identity, primary owner,
   duplication, and must-not-own boundaries;
2. **evidence, knowledge, and privacy** — provenance, freshness,
   applicability, conflicts, information classification, and retention;
3. **execution, lifecycle, and delivery** — route binding, capability,
   handoff, recovery, contribution, and settlement separation; and
4. **evaluation, observability, and promotion** — representative cases,
   independent validation, joins, rollback, and report-only lifecycle.

The synthesis owner may classify findings but cannot erase dissent, validate
its own synthesis, accept the candidate, or integrate it.

## Validation Ladder

Run the smallest checks first:

1. schema and canonical-integrity checks;
2. package unit and adversarial tests;
3. link and registry checks;
4. architecture-domain package fitness;
5. loop-architecture checks;
6. repository fitness only after the isolated candidate is internally clean.

AJV availability is a declared environment prerequisite. A missing materialized
dependency is `unavailable`, not a contract failure and not a pass. Repository
setup parity must be reviewed before promotion.

## Stop And Replan Conditions

Stop equivalent implementation or review work when:

- the base, catalog, registry, source, or predecessor digest changes;
- dirty-path or semantic ownership becomes unresolved;
- a new knowledge contract claims the same source qualification responsibility;
- the route or workflow candidate has no external acceptance evidence;
- a capability, gate owner, or validator is unavailable;
- privacy or access classification is weakened;
- a material conflict is dropped during fan-in;
- the same rejected candidate fingerprint repeats twice; or
- independent review cannot be separated from authoring or integration.

## Promotion Boundary

The complete change remains a stacked, report-only candidate. Promotion needs
fresh target reconciliation, predecessor review, representative false-positive
and false-negative analysis, runtime setup parity, privacy review, rollback,
independent acceptance, and a separate lifecycle decision.

## Implementation Outcome

The isolated candidate implements all five slices within `artifacts/**`:

1. exact registry coverage and ownership projection;
2. qualified evidence metadata and privacy retention checks;
3. digest-bound route, application, workflow projection, and executor
   provenance seams;
4. a fourteen-domain representative and adversarial evaluation corpus; and
5. package fitness, research-to-observation joins, and this architecture-review
   disposition.

Implementation completion does not satisfy the promotion boundary. The
workflow projection deliberately remains blocked where route, prompt, gate,
runtime, or unresolved-research evidence is absent. Target reconciliation,
fresh digest binding, runtime parity, empirical false-positive/negative review,
and independent acceptance remain future owner decisions.
