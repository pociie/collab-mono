# Engineering Calibration And Review Readiness Contract

## Purpose

`engineering-calibration-readiness/v1` is the provider-neutral, report-only
contract that separates deterministic mechanism calibration, representative
operational evidence, exact candidate freeze, independent review, and adoption
dispositions. It prevents a passing fixture suite from being presented as
human, pilot, provider, concurrency, recovery, or runtime evidence.

The contract also separates requested-scope completion from successor
readiness. `implementation_complete` with `selectedSuccessor: none` closes the
current report-only objective and requires empty remaining/blocked-selected
work. Independent review, representative collection, freeze, delivery, runtime
adoption, and promotion stay dormant or excluded until explicitly selected.

## Package Layout

```text
engineering-calibration-readiness-contract/
  README.md
  schemas/engineering-calibration-readiness.schema.json
  schemas/engineering-independent-review-input.schema.json
  schemas/engineering-representative-calibration-plan.schema.json
  schemas/engineering-representative-calibration-run.schema.json
  schemas/engineering-single-user-self-pilot-operation.schema.json
  schemas/engineering-managed-record-custody-readiness.schema.json
  references/managed-record-and-inclusive-self-pilot-operation.md
  references/single-user-self-pilot-questionnaire.md
  examples/engineering-calibration-readiness.example.json
  examples/engineering-independent-review-input.example.json
  examples/engineering-representative-calibration-plan.example.json
  examples/engineering-representative-calibration-run.example.json
  examples/engineering-single-user-self-pilot-operation.example.json
  examples/engineering-managed-record-custody-readiness.example.json
  scripts/check_engineering_calibration_readiness.cjs
  scripts/check_engineering_calibration_bundle.cjs
  scripts/check_engineering_independent_review_input.cjs
  scripts/check_engineering_representative_calibration_plan.cjs
  scripts/check_engineering_representative_calibration_run.cjs
  scripts/check_engineering_single_user_self_pilot_operation.cjs
  scripts/check_engineering_managed_record_custody_readiness.cjs
  scripts/test_check_engineering_calibration_readiness.cjs
  scripts/test_check_engineering_calibration_bundle.cjs
  scripts/test_check_engineering_independent_review_input.cjs
  scripts/test_check_engineering_representative_calibration_plan.cjs
  scripts/test_check_engineering_representative_calibration_run.cjs
  scripts/test_check_engineering_single_user_self_pilot_operation.cjs
  scripts/test_check_engineering_managed_record_custody_readiness.cjs
```

## Role Separation

Mechanism owners supply deterministic fixtures. Metric owners supply observed
operational measures. A settlement owner creates one external, exact freeze.
The reviewer-competence owner establishes eligibility and independence for
that freeze. An independent reviewer records findings and a verdict. Existing
assurance authority and control-transition owners govern what that verdict may
affect. The contract records these references but acquires none of their
authority.

## Guaranteed And Discovered Evidence

The schema, checker, example, local suites, repository fitness, and declared
scenario coverage are guaranteed local evidence. Representative user behavior,
preference validity, false allow/block rates, latency distributions, provider
parity, resource contention, partial effects, recovery, reviewer eligibility,
and a final verdict are discovered evidence. An unavailable observation stays
unavailable and carries a limitation; it is never backfilled from a synthetic
fixture.

## Governance And Guardrails

The contract requires separate current baseline, representative, and
independent-review layers. HITL, personalized optimization, and engineering
gates each retain a deterministic baseline and a distinct representative
cohort layer; architecture composition retains repository fitness and one
independent-review layer. An unavailable cohort remains an explicit layer with
a cohort definition, measurement contract, no result evidence, and a
limitation. Deterministic and repository-fitness planes cannot claim to be
representative.

Review-ready state requires candidate content, changed paths, validation,
policy/criteria, ownership settlement, privacy review, external-effect state,
and the external freeze receipt to become exact together. The companion
`engineering-independent-review-input/v1` contract validates that external
packet. When a representative run exists, its repository ref and exact digest
travel with the plan in the freeze. A review must bind its input, criteria, eligible reviewer,
independence evidence, timestamps, and verdict digests to the same candidate.
Acceptance cannot retain unresolved mandatory findings.

`preparing_freeze` is not the default development state. It is admitted only
when independent review is explicitly selected. Similarly, a representative
run may remain `not_selected`; missing collection authority is then a dormant
wake condition, not a blocker. It becomes
`awaiting_collection_authorization` only after the representative study is
selected.

The companion `engineering-representative-calibration-plan/v1` resolves opaque
cohort and measurement refs before any collection. It defines one bounded
HITL, pilot-optimization, and gate cohort; consent/privacy/sampling/adequacy
rules; all readiness measures with population, denominator, window, coverage,
missing-data, confounder, interim-look, stopping, join, tail, and claim-ceiling
rules; plus separate deterministic and representative scenario coverage. Its
pre-collection state structurally permits no human outreach, runtime
implementation, provider mutation, hard promotion, automatic successor, or
representative result claim.

The plan also carries a task-bounded engineering-user projection, an ordered
reuse composition for existing assurance agent profiles, and a cohort data
catalog. The projection changes evidence presentation only and cannot infer
competence, qualify a reviewer, issue authority, lower mandatory criteria, or
make one user representative. The current example uses
`engineering-user:judangs` while leaving every AI/data-literacy dimension
`not_assessed` until bounded evidence exists.

Before the assurance composition, the reusable
`representative-collection-readiness-curator` and
`managed-record-custody-verifier` profiles may prepare a minimized
authorization candidate and validate content-free custody metadata. Their
named outputs are finding packets consumed by the collection owner; they do
not add fields to, replace, or authorize this contract. The canonical plan and
run continue to own cohort/data-item identity, authorization values, lifecycle,
and external evidence bindings.

The plan additionally binds eight current-work operating roles. In the
single-member bootstrap organization, `judangs` may be the engineering user,
candidate owner, collection-decision owner, data steward, evidence publisher,
and acceptance owner. The independent reviewer and reviewer-eligibility issuer
must remain unassigned until external eligibility and independence evidence
exists. Role assignment alone never starts collection or supplies consent,
storage, review, publication, or acceptance evidence.

Three cohort rubrics apply non-compensatory constraints before criteria:
human comprehension and outcome-graded reliance; pilot preference stability,
correction and outcome attribution; and provider false decisions, stage/tail
latency, retry, lock, recovery and settlement. Criteria reference 27 bounded
observations. Personal preference may rank eligible candidates and request a
stronger evidence budget, but cannot relax hard constraints or upgrade weak
evidence. Unknown stays distinct and no overall score is required.

The plan may also carry one `single_user_self_pilot` study design for the
current engineering user. That design binds only the HITL and optimization
rubrics, fixes participant count to one, excludes provider/runtime evidence,
and caps every claim at `descriptive_single_user`. Bounded repetitions,
counterbalanced order, holdout tasks, and a pre-fixed oracle may strengthen
within-person evidence only. They do not satisfy missing population strata,
create a cross-user claim, authorize collection or publication, or replace
independent review.

The study's statistical fragment calls the current design
`repeated_measures_self_pilot`, not an N-of-1 trial. It treats normalized
preference weights as a joint simplex region, distinguishes participant count
from observations and effective information, and requires elicitation,
estimator, order, dependence, trend, carryover, missingness, stopping, prior
sensitivity, and joint-uncertainty references. Point weights are seeds or
summaries rather than personal truth. Resampling stays within-person and no
target-population transport is available. Five separate upgrade paths preserve
multi-user, new-user, independent-review, provider-error, and deployment-like
latency/recovery evidence instead of statistically substituting one for
another.

The observation architecture separates managed source facts,
high-cardinality trace references, bounded sanitized metrics, and rubric
signals from decisions. Its filesystem routes require managed records to stay
outside the repository, authoritative payloads to remain references, temporary
transforms to stay local and untracked, and only disclosure- and
re-identification-reviewed aggregates to enter the tracked representative
evidence directory. Every route forbids raw tracked payloads.

The data catalog distinguishes `managed_record`,
`external_owner_reference`, `derived_sanitized_evidence`, `ephemeral_local`,
and `prohibited_collection`. Each concrete data item binds one disposition,
source, steward, quality dimensions, access, retention,
correction/withdrawal/deletion, publication, and prohibited payload policy.
These dispositions are non-interchangeable: personalization or data quality
cannot compensate for prohibited collection.

The companion `engineering-representative-calibration-run/v1` contract owns
the boundary after planning and before any representative claim. It binds one
exact plan to a separately owned collection-authorization decision, the three
cohort runs, all six measure results, the five data dispositions, rights
reconciliation, disclosure and re-identification review, and terminal data
settlement. Pending authorization structurally permits no outreach, managed
record, observation, or publication evidence. Authorized collection requires
an owner, authority basis, expiry, exact permitted cohorts and non-prohibited
data items. Raw participant and provider payloads remain in externally
governed managed systems; tracked artifacts may retain only sanitized,
disclosure-reviewed evidence.

The `engineering-single-user-self-pilot-operation/v1` companion narrows one
selected self-pilot design into five typed stages: managed-record environment,
distinct metadata verification, collection-owner authorization, actual
participant session, and descriptive analysis plus rights settlement. The
participant may change without changing the reusable schema. Language, locale,
presentation route and accommodation shape the session, while unknown literacy
or accessibility facts remain `not_assessed` and cannot become identity-wide
traits.

Universal mechanism availability is not population validation. Cross-user or
cross-route comparison stays unavailable until content, response-process and
measurement equivalence, including differential item/test functioning where
appropriate, has adequate evidence. The companion fixes one participant, no
cross-user/new-user claims, no response fabrication, no raw tracked payload and
no runtime/provider/hard-gate effect.

Its managed-record profile records an opaque system ref, custodian, policy
digest, access/audit/confidentiality/integrity/recovery controls, item-specific
retention, and rights/incident/lineage routes. A specification is not
provisioning; provisioning is not verified custody; verification is not
collection authorization. `awaiting_managed_environment` is therefore a valid
state that proves the policy and exact next wake condition, not actual storage.

Agent-assisted preparation follows the same semantics. A curator report may
propose only closed refs that resolve through the exact plan. A custody report
may validate only opaque system/custodian/policy metadata and must disclose its
relationship to the assertion owner. Neither report changes `pending` to
`authorized`. The owner decision evidence may reference a settled report
bundle, but its identity, authority basis, decision time, expiry, and permitted
sets remain separately owner-issued values.

The `engineering-managed-record-custody-readiness/v1` companion makes this
metadata handoff independently inspectable. It binds the exact candidate,
plan, canonical run, self-pilot operation, and custody-policy bytes; projects
the same nine non-compensatory checks; and separates a declared specification,
a content-free provisioning/control receipt, and a distinct verifier verdict.
An unprovisioned environment may pass repository-byte and policy-integrity
checks while remaining `not_ready`. It cannot become
`ready_for_owner_decision` until a verifier distinct from the custodian and
assertion owner supplies assignment, relationship, conflict, and verification
evidence and all nine checks pass.

The finding is content-free and non-authoritative. It neither creates the
private environment nor exposes its locator, and it cannot authorize
collection, fabricate a participant response, or grant acceptance. Future
provisioning stays participant-controlled and untracked; only an opaque,
digest-bound control receipt may be projected back into this contract.

## Cross-Artifact Closure

Passing the seven artifact checkers independently is necessary but not
sufficient. The bundle checker resolves the supplied files from the repository
root and verifies that readiness binds the exact representative-plan path and
bytes. It then checks schema and candidate scope; engineering-user projection,
review-profile, data-disposition, data-item, cohort, measurement-contract, and
measure identities; domain/evidence-class plane scope; concrete leaf
scenario sets; and every operational measure's contract, owner, and unit.

When an external review input is supplied, the same checker also binds its
readiness and representative-plan refs and digests to the supplied bytes and
requires the candidate identity and base commit to match readiness. This
cross-artifact closure is a deterministic evidence-integrity check. It does
not assert representative observation, reviewer eligibility, a verdict,
acceptance, or any runtime effect.

When a representative run is supplied, bundle closure additionally verifies
its repository plan reference, exact plan digest, candidate scope, cohort and
measurement bindings, and pre-authorization or observed-result semantics. A
passing pending run proves only that collection has not started and that the
authorization wake condition is explicit.

The single-user companion checker binds the exact plan and canonical-run bytes,
study design, participant, custody policy, and later readiness-finding digest;
rejects provider cohorts and prohibited or unplanned
data; requires four retention classes and nine non-compensatory custody checks;
enforces verifier separation; blocks authorization before verified custody;
blocks sessions before authorization; and blocks analysis or settlement
without an actual managed response and completed rights state.

The managed-record custody-readiness checker closes exact plan/run/operation/
policy bytes and rejects partial control receipts, self-verification, missing
hard checks, payload or locator exposure, premature owner readiness, and any
authority effect. Its `not_ready` result is an actionable typed wake condition,
not an incomplete implementation claim.

Source-candidate disposition follows the freeze and independent-review state.
Source integration, runtime adapter adoption, hard-gate promotion, external
delivery, and automatic successor activation are structurally fixed to
`none`. Successor entries are options only and are structurally unselected.

## State Model

```text
pre_collection
  -> awaiting_collection_authorization
  -> authorized_not_started
  -> collection_in_progress
  -> collection_closed
  -> analysis_complete
  -> publication_reviewed
  -> settled

denied | expired | revoked | material drift
  -> invalidated

preparing_freeze
  -> ready_for_independent_review
  -> under_independent_review
  -> reviewed

single-user companion:

awaiting_managed_environment
  -> awaiting_custody_verification
  -> awaiting_collection_authorization
  -> authorized_not_started
  -> awaiting_participant_response
  -> collection_closed
  -> analysis_complete
  -> settled
```

Any candidate, base, changed-path, validation, criteria, owner, independence,
privacy, or policy drift invalidates the freeze. A correction creates a new
candidate and returns to `preparing_freeze`; a previous verdict does not carry
forward.

## Operational Measure Binding

An `observed` measure binds its exact scope, measurement contract, unit,
population, window, denominator, coverage, evidence reference, and evidence
digest. `unavailable` and `not_applicable` bind none of those observation
values and carry a limitation. This prevents a fixture count, dashboard label,
or numerator without population/denominator identity from becoming an
operational rate or distribution.

## Validation

`scripts/capture_engineering_candidate_snapshot.cjs` is the canonical v1
working-tree snapshot producer. It obtains changed paths from NUL-delimited Git
output, sorts them, hashes the current bytes (or an explicit deletion marker),
and emits the dirty-status, path-list, content, algorithm, and whole-manifest
digests. A review-input record must reference this external manifest and its
digest; prose counts or an unregistered algorithm label are not sufficient.

`pre_phase_advisory_snapshot` means that the bytes are inspectable but Phase 50
has not been admitted or the candidate writer is still active. Only
`exact_snapshot_recorded` may claim review readiness, and only with digest-bound
Phase 40 acceptance, Phase 40-to-50 transition, phase-resource settlement,
released mutation authority, and zero active candidate writers.

```sh
node artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/test_check_engineering_calibration_readiness.cjs

node artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/test_check_engineering_calibration_bundle.cjs

node artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/test_check_engineering_independent_review_input.cjs

node artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/test_check_engineering_representative_calibration_plan.cjs

node artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/test_check_engineering_representative_calibration_run.cjs

node artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/test_check_engineering_single_user_self_pilot_operation.cjs

node artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/test_check_engineering_managed_record_custody_readiness.cjs

node artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/check_engineering_calibration_readiness.cjs \
  --input artifacts/loop-architecture/package/engineering-calibration-readiness-contract/examples/engineering-calibration-readiness.example.json \
  --pretty

node artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/check_engineering_independent_review_input.cjs \
  --input artifacts/loop-architecture/package/engineering-calibration-readiness-contract/examples/engineering-independent-review-input.example.json \
  --pretty

node artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/check_engineering_representative_calibration_plan.cjs \
  --input artifacts/loop-architecture/package/engineering-calibration-readiness-contract/examples/engineering-representative-calibration-plan.example.json \
  --pretty

node artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/check_engineering_representative_calibration_run.cjs \
  --input artifacts/loop-architecture/package/engineering-calibration-readiness-contract/examples/engineering-representative-calibration-run.example.json \
  --plan artifacts/loop-architecture/package/engineering-calibration-readiness-contract/examples/engineering-representative-calibration-plan.example.json \
  --pretty

node artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/check_engineering_managed_record_custody_readiness.cjs \
  --input artifacts/loop-architecture/package/engineering-calibration-readiness-contract/examples/engineering-managed-record-custody-readiness.example.json \
  --plan artifacts/loop-architecture/package/engineering-calibration-readiness-contract/examples/engineering-representative-calibration-plan.example.json \
  --run artifacts/loop-architecture/package/engineering-calibration-readiness-contract/examples/engineering-representative-calibration-run.example.json \
  --operation artifacts/loop-architecture/package/engineering-calibration-readiness-contract/examples/engineering-single-user-self-pilot-operation.example.json \
  --pretty

node artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/check_engineering_single_user_self_pilot_operation.cjs \
  --input artifacts/loop-architecture/package/engineering-calibration-readiness-contract/examples/engineering-single-user-self-pilot-operation.example.json \
  --plan artifacts/loop-architecture/package/engineering-calibration-readiness-contract/examples/engineering-representative-calibration-plan.example.json \
  --run artifacts/loop-architecture/package/engineering-calibration-readiness-contract/examples/engineering-representative-calibration-run.example.json \
  --pretty

node artifacts/loop-architecture/package/engineering-calibration-readiness-contract/scripts/check_engineering_calibration_bundle.cjs \
  --repo-root . \
  --readiness artifacts/loop-architecture/package/engineering-calibration-readiness-contract/examples/engineering-calibration-readiness.example.json \
  --representative-plan artifacts/loop-architecture/package/engineering-calibration-readiness-contract/examples/engineering-representative-calibration-plan.example.json \
  --representative-run artifacts/loop-architecture/package/engineering-calibration-readiness-contract/examples/engineering-representative-calibration-run.example.json \
  --pretty
```

## Lifecycle

Version 1 evaluates architecture artifacts only. It does not implement a
provider adapter, execute a workflow, activate a gate, integrate source, or
promote a policy. Those effects require separately selected plans and the
existing specialized owners after report-only source acceptance.

## Related Governance

- [Engineering Calibration And Independent Review Governance](../../core/engineering-calibration-and-review-governance.md)
- [Engineering Calibration Operation](../../../agent-loop/operation/engineering-calibration/engineering-calibration-governance-structure.md)
- [Evidence Governance Agent Structure](../../../agents/evidence-governance/evidence-governance-structure.md)
- [Representative Collection Operation](../../../agents/evidence-governance/references/representative-collection-operation.md)
- [Human Decision Loop Contract](../human-decision-loop-contract/README.md)
- [Engineering Optimization Contract](../engineering-optimization-contract/README.md)
- [Engineering Gate Contract](../engineering-gate-contract/README.md)
- [Reviewer Competence Evaluation Contract](../reviewer-competence-evaluation-contract/README.md)
- [Assurance Authority Transition Contract](../assurance-authority-transition-contract/README.md)
