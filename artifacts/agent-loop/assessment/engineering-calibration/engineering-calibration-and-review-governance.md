# Engineering Calibration And Independent Review Governance

## Purpose

This governance defines how a report-only HITL, personalized optimization, or
engineering-gate candidate moves from deterministic mechanism evidence to one
exact independently reviewed source disposition. It prevents local test
success, report prose, a worktree state, or the writer's judgment from becoming
representative evidence, acceptance, integration, runtime adoption, or hard
enforcement.

Use the
[Engineering Calibration And Review Readiness Contract](./contract.md)
for the machine-checkable record.

## Activation Conditions

First apply
[Completion And Successor Governance](../../work/successor-activation/completion-and-successor-governance.md).
An implementation-complete report-only candidate may retain calibration,
collection, independent review, and adoption as dormant successors. Their
unmet entry conditions are claim ceilings, not remaining implementation work.

`preparing_freeze` is valid only after independent review has been explicitly
selected for the exact candidate. Representative collection is active only
after a bounded study has been selected. Runtime/provider and hard-promotion
paths remain excluded when the request excludes runtime work.

Create or update a readiness record when at least one condition holds:

- a HITL, optimization, or gate mechanism claims readiness beyond a local
  fixture;
- a plan reaches its calibration or independent-validation phase;
- a candidate is being frozen for a reviewer other than its writer;
- operational evidence is missing, unavailable, disputed, or at risk of being
  inferred from deterministic tests;
- source acceptance, integration, runtime adoption, hard promotion, external
  delivery, or a successor option could be conflated.

This mechanism is not needed for an ordinary internal edit that makes none of
those claims. Its use has no authority effect.

## Canonical Responsibility Split

| Responsibility           | Existing owner                                                            | Readiness record responsibility                                              |
| ------------------------ | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| deterministic semantics  | HITL, optimization, gate, and composition contract owners                 | reference exact suites, scenarios, and limitations                           |
| operational measure      | named metric, human-factors, pilot, provider, resource, or recovery owner | attach an observed receipt or preserve `unavailable`                         |
| candidate freeze         | settlement owner                                                          | bind base, candidate, changed paths, validation, and external freeze receipt |
| reviewer eligibility     | reviewer-competence owner                                                 | establish scope, method, freshness, independence, and correlation            |
| review execution         | eligible independent reviewer                                             | record findings and a digest-bound verdict                                   |
| recommendation authority | assurance authority-transition owner                                      | bound what the verdict may recommend                                         |
| source disposition       | assurance control-transition owner                                        | accept, limit, reject, or block the report-only source candidate             |
| later effect             | source, runtime, policy, gate, delivery, or successor owner               | select a separate plan and transition outside this contract                  |

No one record may appoint its reviewer, grant authority, issue a control
transition, and activate its recommended successor.

## Reusable Agent And Operation Composition

Use the report-only
[engineering-calibration operation](./engineering-calibration-governance-structure.md)
when collection readiness, custody, authorization, freeze, and independent
review must be coordinated. It binds two evidence-governance profiles before
the existing assurance chain:

1. `representative-collection-readiness-curator` resolves the exact plan/run,
   inventories requested cohorts and data items, applies non-compensatory
   readiness gates, and proposes a minimized closed authorization scope;
2. `managed-record-custody-verifier` independently validates content-free
   system, custodian, policy, access, audit, retention, rights, incident,
   lineage, and repository-boundary metadata; and
3. the existing independent knowledge verifier, reviewer-eligibility issuer,
   safety reviewer, and architecture reviewer operate only after the separate
   owner decision and exact freeze conditions are satisfied.

The profiles live under
[`artifacts/agents/evidence-governance/`](../../../agents/evidence-governance/evidence-governance-structure.md).
They do not create a new collection schema: the representative plan and run
remain canonical. Their outputs are bounded finding and verification packets
consumed by the collection owner. Profile selection, task completion, a
passing checker, or a second local agent label cannot supply authorization,
custody truth, reviewer eligibility, independence, or acceptance.

In a single-user Organization, the bound participant may remain collection
owner and data steward but cannot validate the same custody assertion as an
independent verifier or fill either independent-review vacancy. Keep the
participant identity and current assignments out of reusable governance and
bind them in active run or assignment evidence.

## Evidence Classes

Evidence is classified before it is interpreted:

| Evidence class          | Answers                                                                                | Does not answer                                                            |
| ----------------------- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `deterministic_fixture` | whether a declared mechanism rejects and accepts known cases consistently              | actual user behavior, preference validity, rates, latency, provider parity |
| `repository_fitness`    | whether artifacts compose, link, register, and satisfy repository rules                | representative operation or independent acceptance                         |
| `representative_cohort` | how a consented and scoped population behaves under declared sampling and measurement  | unobserved populations, other tasks, other environments                    |
| `independent_review`    | whether an eligible non-writer accepts the exact frozen candidate under a bound rubric | source integration, runtime activation, policy promotion, delivery         |

`pass` and `fail` require evidence. `unavailable` and `not_started` require an
explicit limitation and carry no fabricated evidence. A dashboard projection,
average, confidence label, or summary sentence cannot change evidence class.

## Required Calibration Domains And Evidence Layers

One current readiness candidate covers four domains:

1. **HITL** — decision-purpose/result compatibility, exact rubric and authority
   binding, no-answer behavior, correction/appeal/revocation lineage,
   accessibility, appropriate reliance, and owner-preserving resume.
2. **Personalized optimization** — eligibility before preference, normalized
   utility, evidence strength separate from importance, exact scope/purpose/
   impact, conflict and correction, compatible-model possible winners and rank
   reversal, dynamic-criterion separation, composition effects, and causal
   outcome joins.
3. **Engineering gates** — applicability, exact edge/binding, dependency and
   evaluation order, any-of equivalence, competence/independence-aware quorum,
   veto/tie policy, safe closed short-circuit, resource fences, freshness,
   separate authority, activation, exception, postcondition, and
   reconciliation receipts.
4. **Architecture composition** — owner references, vocabulary, registry,
   package and link fitness, central governance, report-only boundaries, and
   worktree settlement.

Each domain keeps evidence classes as separate current layers rather than
replacing one with another:

| Domain                    | Required baseline       | Required discovered layer                                   |
| ------------------------- | ----------------------- | ----------------------------------------------------------- |
| HITL                      | `deterministic_fixture` | `representative_cohort`, even when explicitly `unavailable` |
| personalized optimization | `deterministic_fixture` | `representative_cohort`, even when explicitly `unavailable` |
| engineering gate          | `deterministic_fixture` | `representative_cohort`, even when explicitly `unavailable` |
| architecture composition  | `repository_fitness`    | `independent_review`, even when explicitly `not_started`    |

This prevents a later cohort result from erasing mechanism provenance and
prevents a mechanism pass from filling an unavailable cohort. The identity of
a current layer is domain + evidence class + scope + cohort definition. A new
scope, cohort, measurement contract, or evidence class creates a new record
revision; it does not silently overwrite the old claim.

A representative layer names its consented/scoped cohort definition and
measurement contract whether evidence is observed or unavailable. Those refs
describe what would be measured; they are not result evidence. Other evidence
classes cannot carry cohort identity or claim `representative: true`.

Resolve those refs through
`engineering-representative-calibration-plan/v1` before collection or review.
The plan defines exactly one HITL human-reviewer cohort, one consented pilot
cohort, and one provider/resource gate cohort. Each definition preserves task
and environment scope, eligibility/exclusion, privacy, sampling frame, sample
adequacy, coverage strata, and human/pilot consent where applicable. Provider
resources never acquire fictitious human consent.

The same plan declares engineering-user projections and cohort-data
dispositions before collection. A projection may adjust terminology,
explanation depth, evidence navigation, uncertainty and correction support for
one user and task. It cannot infer competence from an identity, qualify a
reviewer, issue authority, lower a mandatory rubric floor, or make one user a
representative population. Preserve `not_assessed` when a literacy dimension
has no bounded evidence.

The plan binds current-work operating roles separately from durable HR
stewardship. A sole bootstrap member may hold engineering-user,
candidate-owner, collection-decision, data-steward, evidence-publisher, and
acceptance-owner responsibilities for a report-only study, but the independent
reviewer and reviewer-eligibility issuer remain vacant until externally
qualified. Collection ownership is not collection authorization, and an
evidence publisher cannot independently approve its own disclosure risk.

Each cohort also carries a rubric profile. Hard consent/basis, eligibility,
privacy, oracle, exact-binding, and no-production-effect conditions define the
feasible evidence set and are non-compensatory. Criteria then retain a vector
of human comprehension/reliance/accessibility/load, pilot
consistency/robustness/control/outcome, or provider false-decision/stage
latency/retry/recovery observations. Personal weights apply only inside the
eligible set. A higher preference may require a stronger evidence budget but
cannot raise a weak score, reduce a floor, or hide unknown evidence.

When only one current engineering user is available, the same plan may add a
`single_user_self_pilot` study design without replacing any representative
layer. It binds the named user to the HITL and optimization cohort,
measurement and rubric definitions for within-person description only. The
design fixes participant count to one, sets `representative: false`, caps the
claim at `descriptive_single_user`, and excludes the provider/runtime domain.

Separated repetitions, counterbalanced order, predeclared holdout tasks and an
oracle fixed before self-observation may strengthen the named user's
within-person evidence. They do not satisfy unobserved population strata,
support a cross-user claim, start collection, permit tracked publication,
qualify a reviewer or issue an independent verdict. The original
representative cohort layers therefore remain explicitly unavailable until
their own evidence exists.

After selection, use the companion
`engineering-single-user-self-pilot-operation/v1` record to keep five later
facts separate: managed-record specification/provisioning, distinct custody
verification, collection-owner authorization, actual participant response, and
descriptive analysis/rights settlement. A participant-neutral schema plus an
accessible route makes the mechanism reusable; it does not validate every
population or make scores comparable across users. Cross-user comparison stays
unavailable until content, response-process and measurement equivalence are
evidenced for the relevant language, accessibility route and context.

The default local-private environment profile publishes no concrete locator.
It requires named custody, least privilege, audit, confidentiality, integrity,
recovery, retention, correction, withdrawal, deletion, incident and lineage
controls. The custody assertion owner and custodian cannot verify their own
metadata. A collection-owner receipt may issue only after the environment is
provisioned and every custody hard gate passes.

Project that boundary through
`engineering-managed-record-custody-readiness/v1`. The finding binds exact
plan, run, self-pilot-operation, and policy bytes and records the declared
environment separately from a content-free provisioning/control receipt and a
distinct verifier verdict. Specification-level integrity may pass while
external control operation remains limited or unknown; the vector is
non-compensatory and has no aggregate score. Only a provisioned environment,
an assigned verifier distinct from assertion owner and custodian, and nine
passing checks may yield `ready_for_owner_decision`. The finding itself has no
storage, collection, authority, participant-response, review, or acceptance
effect.

Normalized weights live on a simplex and must retain joint uncertainty. A
direct vector is an editable seed or summary; pairwise observations may support
a Bradley-Terry-type estimate only when the comparison design and dependence
are valid. Repeated observations retain order, time trend, carryover and
within-person correlation and never increase participant count. Call the
current design `repeated_measures_self_pilot`; reserve `N-of-1 trial` for a
prospective multiple-crossover protocol with predeclared periods and analysis.

Statistical resampling, priors, stochastic weight exploration and transport
weights cannot repair a missing evidence plane. Cross-user and new-user claims
need a target population and multi-user holdout/heterogeneity evidence;
independent review needs a separately eligible non-writer; provider false
allow/block needs shadow observations and rate bounds; runtime tails and
recovery need deployment-like workload, readback and settlement; hard-gate
safety additionally needs bounded canary/progressive waves, rollback and
ongoing monitoring.

The same plan owns a report-only observation projection: source facts in an
authorized managed system, high-cardinality identifiers in managed traces,
bounded dimensions in sanitized metrics, and rubric signals separate from
owner decisions. The repository stores only definitions and later
disclosure-reviewed aggregates under the declared representative-evidence
path. External source payloads remain references and temporary transform
material remains local, untracked, and settlement-bound.

Every planned cohort field belongs to exactly one non-interchangeable data
disposition:

- `managed_record` for necessary reproducibility, challenge, consent,
  sampling, measurement, oracle, provenance, quality and limitation records;
- `external_owner_reference` for authoritative identity, eligibility,
  provider, protected telemetry or source-system records whose payload remains
  with its owner;
- `derived_sanitized_evidence` for minimized aggregates with denominators,
  derivation, uncertainty, disclosure review and re-identification controls;
- `ephemeral_local` for purpose-bound transform material deleted at
  settlement, timeout, cancellation, withdrawal or purpose end; and
- `prohibited_collection` for raw prompts/transcripts, private reasoning,
  secrets, credentials, replayable authority, unconsented identity-wide
  profiles and irrelevant sensitive data.

“Not centrally managed” therefore means reference-only, derived-only,
temporary-only, or forbidden. It never means ownerless, unclassified, or safe
to retain. The governing knowledge source is
`knowledge:governance:ai-data-literacy-and-representative-cohort-data-governance`.

Every readiness measure resolves through exactly one measurement contract and
keeps population, denominator, window, coverage, missing-data, confounder,
assignment, interim-look, stopping, outcome-join, claim-ceiling, and tail rules
separate. A distribution preserves `p50`, `p95`, `p99`, maximum,
oldest-pending, and queue depth; a scalar rate cannot borrow those signals.
Every domain also keeps deterministic-fixture and representative-cohort
scenario records distinct under a named oracle. Each corpus enumerates the
concrete leaf scenario identities projected by its readiness plane; coverage
tags alone cannot prove that the plan and readiness artifact describe the same
cases. Pre-collection representative scenarios carry no result evidence and
remain `unavailable` or `not_started`.

Before an external freeze, validate the readiness record and representative
plan both independently and as one calibration bundle. Bundle closure resolves
repository-relative paths and exact byte digests, then compares candidate
scope, engineering-user projections, reusable review profiles, data
dispositions and item definitions, cohorts, plane scopes, measurement
contracts, operational measure owners and units, and leaf scenario sets. When
a review input exists, it must
bind the same readiness and plan bytes plus the same candidate and base commit.
Manual inspection, matching labels, or three separately valid JSON documents
do not establish this closure.

Before any cohort outreach or observation, create an
`engineering-representative-calibration-run/v1` record bound to the exact
plan bytes. Its initial state is `awaiting_collection_authorization`; all
cohorts remain `not_started`, all measures remain `unavailable`, and outreach,
managed-record, result, and publication evidence remain absent. A separate
collection owner must then authorize an exact validity window, cohort set and
non-prohibited data-item set. Consent or another cohort-specific basis,
managed-record custody, analysis, publication review, and rights settlement
remain later non-interchangeable records.

Before requesting that decision, the collection-readiness curator should
produce a per-gate `pass`, `limited`, `fail`, or `unknown` report for exact
binding, owner/basis, purpose/minimization, closed allowlists, custody,
validity, rights, repository boundary, and verifier independence. `fail` and
`unknown` are non-compensatory. Evidence quality, auditability, reversibility,
cost, and user preference are considered only after every hard gate passes.
A preference may narrow scope, shorten validity, or require stronger evidence;
it cannot relax a gate or upgrade missing evidence.

The custody verifier consumes opaque metadata refs only. It must stop when a
raw payload, credential, private locator, prompt, transcript, private reasoning,
or replayable approval is needed. Its result validates the declared metadata
boundary, not the existence or semantic truth of external payloads. The owner
must then issue a separate digest-bound decision and rerun the canonical run
checker before the lifecycle can change.

Raw participant, provider, authority, protected telemetry, prompt, transcript,
private-reasoning, secret and replayable-approval payloads never enter the
tracked run record. It retains opaque external-owner references and digests;
only disclosure- and re-identification-reviewed derived evidence may be
published. Denied, expired or revoked collection authority invalidates the
run. Terminal `settled` additionally requires zero unresolved correction,
withdrawal or deletion requests and a digest-bound settlement receipt.

## Readiness State Machine

```text
tracked report-only candidate
        |
        v
preparing_freeze
  candidate/freeze fields are null
        |
        | last writer settled + validation complete
        v
ready_for_independent_review
  exact candidate + changed paths + external freeze receipt
        |
        | eligible independent reviewer bound to exact digest
        v
under_independent_review
        |
        | digest-bound terminal verdict
        v
reviewed
  accepted | accepted_with_limitations | rejected | blocked
```

Any material candidate, base, path manifest, validation, rubric, policy,
reviewer, owner, independence, privacy, or evidence drift invalidates the
freeze. Correction returns the record to `preparing_freeze`. Findings and a
verdict for the previous digest remain history, not current evidence.

## Independent Review Composition

The review packet references existing contracts rather than duplicating their
decisions:

1. settlement freezes repository/worktree identity, immutable base, candidate
   digest, NUL-safe changed paths, validation, ownership, resources, and
   external-effect state;
2. reviewer competence proves scope and method coverage, freshness,
   independence from the writer, and reviewer-correlation limits;
3. the review architecture may organize read-only lenses but cannot qualify a
   reviewer;
4. assurance authority transition bounds the recommendation effect;
5. the reviewer records findings against the exact digest;
6. assurance control transition records only the report-only source
   disposition.

Concretely, competence and pair admission remain owned by
`reviewer-competence-evaluation-contract`; assignment admission remains owned
by `assurance-agent-authority-contract`; policy-owner approval, issuer
delegation, eligibility and exact-review receipts remain owned by
`assurance-authority-transition-contract`; and the final report-only source
disposition remains owned by `assurance-control-transition-contract`. The
calibration package binds their external refs and digests but does not define a
second eligibility, independence, review or acceptance schema.

The external packet conforms to
`engineering-independent-review-input/v1`. It binds candidate content and path
digests; validation-manifest, policy/criteria, privacy, settlement, and
external-effect digests; exact representative-plan and, when present,
representative-run refs/digests; a blank read-only review successor; and
separate no-effect dispositions. Reviewer eligibility and independence
receipts are later evidence bound to that freeze, not fields pre-filled by the
writer. The tracked readiness record does not contain its own dirty-tree
digest. The external packet is created only after the last source mutation,
and any later mutation invalidates it.

Required lenses include owner preservation, human factors, preference
evidence and robust ranking, causal/tail evidence, gate topology/order/quorum,
activation/exception/partial-effect behavior, privacy, rollback, and
maintenance/context cost. Acceptance is invalid while a mandatory finding is
unresolved.

For the current report-only candidate, reuse the existing assurance agent
profiles rather than creating a user-specific reviewer agent. The ordered
composition is independent knowledge verifier, reviewer-eligibility issuer,
safety assurance reviewer, then architecture assurance reviewer. Selecting a
profile records reusable responsibility only; it is not a person or runtime
assignment, eligibility receipt, independence proof, authority grant, or
verdict. The issuer remains distinct from reviewers and the implementation
owner, and the two assurance reviewers remain distinct.

Use an opaque task-bounded `engineering-user:*` projection for review-result
presentation. The bound participant is the review consumer, not the
independent reviewer or eligibility issuer. Exact identity belongs to active
run evidence or a sanitized example. Only participant-declared current context
and presentation preferences are recorded; all five AI/data-literacy
dimensions remain `not_assessed` unless separately evidenced. A correction or
withdrawal returns presentation to the neutral profile and has no retroactive
authority effect.

## Operational Evidence Discipline

Every measure names its evidence owner. Typical measures include false allow
and false block rate, overturn rate, decision/gate latency distribution,
oldest held work, human load, accessibility and reliance, accepted-outcome
attribution coverage, bypass/exception use, lock fairness, recovery, and
partial-effect reconciliation.

An operational measure is one of:

- `observed`, with exact scope, measurement contract, unit, population,
  window, denominator, coverage, and owner-produced digest-bound evidence;
- `unavailable`, with no evidence and an explicit limitation; or
- `not_applicable`, with no invented zero or success value.

Deterministic mutation counts are not denominators for operational rates.
An observed numerator without population/denominator identity or a distribution
without a window and coverage is invalid. Unavailable/not-applicable measures
do not carry partial observed bindings: planned measurement identity stays in
the measurement contract while population, window, denominator, coverage, and
result evidence remain null.
Missing runtime evidence is a later-adoption limitation, not a request to
implement runtime inside this architecture task.

## Disposition Separation

The report-only source candidate has one state consistent with freeze and
review: `pending_freeze`, `pending_independent_review`, `accepted`,
`accepted_with_limitations`, `rejected`, or `blocked`.

The same record fixes all materially different effects to `none`:

- source integration;
- runtime adapter adoption;
- hard-gate promotion;
- external delivery; and
- automatic successor activation.

Even an accepted report-only source candidate grants none of these effects.
Each requires a separately selected owner, plan, entry gate, evidence,
verification, rollback, and transition.

## Successor Options

A readiness record may preserve unselected options such as no adoption,
further report-only calibration, a bounded component correction, reusable
source acceptance, a later runtime-adapter plan, or a later hard-promotion
plan. Each option declares its owner, entry gate, verification, and rollback.
The contract structurally requires `selected: false`.

## Stop Conditions

Stop and preserve the current limitation when:

- the candidate lacks a complete external freeze;
- the external freeze input fails its schema, path-count, required-validation,
  privacy, settlement, or no-external-effect checks;
- the reviewer is the writer, ineligible, stale, correlated, or conflicted;
- deterministic evidence is labeled representative;
- a representative, independent-review, or baseline layer is omitted or
  overwritten by another evidence class;
- a cohort/measurement/scenario ref does not resolve through the exact
  representative calibration plan, or its plan is absent from the freeze;
- an engineering-user projection is treated as reviewer eligibility,
  authority, a competence claim, or representative population evidence;
- a curator finding or custody-verifier result is treated as collection
  authorization, consent, storage provisioning, reviewer eligibility, or
  lifecycle transition;
- the collection owner and custody verifier are the same actor for the asserted
  custody evidence, or their relationship is unknown;
- a cohort field is unclassified, a source-owner payload is copied, temporary
  data is published, or prohibited data is collected;
- readiness, representative plan, representative run, or external review input fails
  cross-artifact reference, digest, candidate, measure, or leaf-scenario
  closure;
- unavailable evidence is synthesized or a rate lacks an owned denominator;
- a verdict targets a different digest;
- mandatory findings remain unresolved under an acceptance disposition;
- one disposition is reused for source, runtime, enforcement, or delivery; or
- any successor or effect is selected from this report-only record.

## Validation And Lifecycle

Validate the HITL, optimization, gate, readiness, representative-plan,
representative-run, calibration-bundle, loop-architecture, registry, link,
composition, and central governance suites on the final writer candidate.
Then settle the worktree and create the external freeze without mutating the
tracked candidate. Validate that external input against the same bundle before
the next permitted step: read-only independent review of that exact freeze.

Version 1 does not implement provider/runtime behavior. Future runtime work
must start from an accepted report-only source candidate and a separately
selected runtime plan; no readiness field anticipates or simulates that effect.

## Related Governance

- [Human-In-The-Loop Decision Governance](../../work/human-decision/human-in-the-loop-governance.md)
- [Engineering Optimization Governance](../../improvement/engineering-optimization/engineering-optimization-governance.md)
- [Engineering Gate Governance](../../../gates/spec/engineering-gate-governance.md)
- [Phase Acceptance Gate Governance](../../../gates/phase-acceptance/phase-acceptance-gate-governance.md)
- [Worktree Lifecycle Governance](../../work/shared-worktree-coordination/worktree-lifecycle-governance.md)
