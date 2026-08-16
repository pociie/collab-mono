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
```

The examples are synthetic contract evidence. They do not qualify any live
agent or satisfy the current Phase 5 entry gate.

## Relationships

- [Assurance Agent Governance Structure](../../../agents/assurance/assurance-agent-governance-structure.md)
- [Reviewer Eligibility Authority Policy](../../../agents/assurance/references/reviewer-eligibility-authority-policy.md)
- [Prompt Engineering Contract](../prompt-engineering-contract/README.md)
- [Assurance Agent Authority Contract](../assurance-agent-authority-contract/README.md)
- [Scope-aware Reviewer Competence](../../../knowledge/governance/scope-aware-assurance-reviewer-competence.md)
