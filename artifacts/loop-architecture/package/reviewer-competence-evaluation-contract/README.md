# Reviewer Competence Evaluation Contract

## Purpose

This report-only contract evaluates whether one runtime has sufficient,
current evidence to perform one safety or architecture review for one exact
subject. It replaces role-name qualification with a scope-aware competence
assessment. It does not appoint a reviewer, issue eligibility, accept a review,
accept risk, or authorize integration or activation.

## Responsibility Boundary

The model may classify impacts, generate scenarios, connect concerns to
project context, and explain tradeoffs. Deterministic validation owns catalog
coverage, exact subject and policy binding, required method coverage,
freshness/invalidation fields, conflict and correlation disclosure, and the
non-authority output boundary. The eligibility issuer consumes a passing
assessment under an externally owned policy and makes the separate eligibility
decision.

The CLI adapter owns filesystem reads, SHA-256 calculation, profile/catalog
resolution, explicit observation-time injection, and assignment-packet
resolution. The pure evaluator owns decisions over those values. It does not
read clocks, invoke Orca, inspect Git, or require a third-party JSON Schema
runtime. This keeps tool failure from changing decision semantics while still
allowing independent schema validation as an additional check.

The evaluator enforces a closed shape for both top-level and security-relevant
nested objects, including collection types, item types, minimum cardinality,
bounded enum values, and uniqueness where the contract selects an identity
key. Baseline method capabilities are unique by `method`, and competence claims
are unique by `dimension`; this prevents set/map construction from hiding
conflicting duplicate evidence. Its public entry points are total over JSON
values: malformed nested values return a structured none-effect decision
instead of an uncaught exception. JSON Schema validation remains a useful
independent compatibility check, but it is not the only enforcement path and
its absence cannot turn an invalid packet into an admissible one.

This package also provides three report-only qualification records that keep
reusable competence, actual execution, reviewer-pair comparison, and external
issuer authority separate:

- `reviewer-baseline-competence/v1` records reusable lens/method calibration;
- `reviewer-assignment-observation/v1` binds one actual runtime, Task,
  Dispatch, acknowledgement, subject, method/scenario execution, relationship,
  and output;
- `reviewer-pair-admission/v1` compares one safety and one architecture
  assignment, five material correlation axes, and external policy/delegation.

None of these records appoints a reviewer or issues eligibility.

## Contextual Objective Selection

[`review-objective-catalog.json`](vocabularies/review-objective-catalog.json)
contains universal and impact-triggered objectives. A runtime must:

1. freeze the candidate commit/tree, policy, evidence bundle, catalog and
   knowledge-projection digests;
2. classify material impact signals using the candidate diff, project boundary
   map, operating model and relevant package contracts;
3. select all `always` objectives for its lens plus every objective activated
   by those signals;
4. state the examination, test and scenario-analysis methods, depth, coverage,
   evidence and limitation for every selected objective;
5. supply distinct competence claims for lens knowledge, method application,
   project context, evidence handling and deterministic-tool boundaries;
6. disclose runtime identity, assignment provenance, candidate relationship and
   model/prompt/source/harness/dataset correlations.

The objective catalog is a minimum. A reviewer may add scoped objectives but
must not delete an activated hard gate. Question-driven review is used as an
elicitation technique; it is not a score that permits strong results to
compensate for a missing hard gate.

## Competence Decision

The evaluator returns one of:

- `competence_evidence_ready`: every activated hard gate and competence claim
  is supported, current and structurally admissible;
- `competence_evidence_limited`: no hard gate failed, but disclosed limitations
  require the issuer to narrow scope or expiry;
- `competence_evidence_insufficient`: evidence, coverage, freshness,
  provenance, independence or correlation is missing or unknown;
- `competence_disqualified`: candidate mutation, self-qualification or another
  declared hard conflict exists.

All results set `authorityEffect`, `eligibilityEffect`,
`riskAcceptanceEffect`, and `activationEffect` to `none`.

## Freshness And Validity

Competence is not a permanent title. An assessment is exact-subject and
exact-lens evidence. It is invalid immediately when the candidate, policy,
catalog, knowledge projection, source set, model, prompt contract, harness,
dataset, runtime identity, assignment, relevant project boundary, or declared
relationship changes. The assessment also carries `evaluatedAt` and
`validUntil`; the issuer policy chooses the maximum duration according to risk.
This package intentionally supplies no universal number of days.

Qualification can be reused only when a consumer proves all bindings unchanged
and the issuer policy permits reuse. An uncertain change fails closed to
reassessment.

## Knowledge Projection And Reasoning

The runtime receives stable knowledge IDs, source revisions/digests, claim IDs,
project paths and applicability notes through a prompt-engineering contract.
Prompt bodies, transcripts and private reasoning remain outside tracked
artifacts. Settled evidence retains objective selection rationale, scenarios,
findings, evidence references, limitations and decision summaries—the material
facts needed for review, not hidden reasoning traces.

## Validation

```sh
python3 -m unittest discover \
  -s artifacts/loop-architecture/package/reviewer-competence-evaluation-contract/scripts \
  -p 'test_*.py'
python3 artifacts/loop-architecture/package/reviewer-competence-evaluation-contract/scripts/check_reviewer_competence.py \
  --input artifacts/loop-architecture/package/reviewer-competence-evaluation-contract/examples/ready-safety-assessment.json
python3 artifacts/loop-architecture/package/reviewer-competence-evaluation-contract/scripts/check_reviewer_qualification.py \
  --observed-at 2026-08-16T12:00:00Z \
  --input artifacts/loop-architecture/package/reviewer-competence-evaluation-contract/examples/ready-safety-baseline.json
python3 artifacts/loop-architecture/package/reviewer-competence-evaluation-contract/scripts/check_reviewer_qualification.py \
  --observed-at 2026-08-16T12:00:00Z \
  --input artifacts/loop-architecture/package/reviewer-competence-evaluation-contract/examples/missing-external-authority-pair-admission.json \
  --safety-assignment artifacts/loop-architecture/package/reviewer-competence-evaluation-contract/examples/ready-safety-assignment-observation.json \
  --architecture-assignment artifacts/loop-architecture/package/reviewer-competence-evaluation-contract/examples/ready-architecture-assignment-observation.json
```

The examples are synthetic contract evidence. They do not qualify any live
agent or satisfy the current Phase 5 entry gate.

## Qualification Decision Order

Baseline evaluation returns ready, limited, insufficient, or disqualified.
Assignment evaluation requires a ready/limited baseline, exact execution
provenance, activated objective methods/scenarios, and independently observed
relationship evidence. It also binds the lens to trusted profile and catalog
digests, rejects unknown impact signals, and checks validity against an
adapter-supplied observation time. Pair evaluation resolves the two actual
assignment packets and compares their content digests and decisions before it
requires each resolved assignment to occupy its declared safety or architecture
slot, distinct runtime, Task, and Dispatch identities; complete pair
correlations; and a current externally owned policy and owner-to-issuer
delegation bound to the canonical commit/tree scope. Method execution must state
assessment depth, coverage, and a scenario summary in addition to method and
evidence references. The final local decision is only
`ready_for_eligibility_issuance`.

All qualification outputs set authority, eligibility, review acceptance, risk,
integration, and activation effects to `none`. Unknown runtime, provenance,
relationship, material correlation, policy, or delegation fails closed.

## Relationships

- [Assurance Agent Governance Structure](../../../agents/assurance/assurance-agent-governance-structure.md)
- [Reviewer Eligibility Authority Policy](../../../agents/assurance/references/reviewer-eligibility-authority-policy.md)
- [Prompt Engineering Contract](../prompt-engineering-contract/README.md)
- [Assurance Agent Authority Contract](../assurance-agent-authority-contract/README.md)
- [Scope-aware Reviewer Competence](../../../knowledge/governance/scope-aware-assurance-reviewer-competence.md)
