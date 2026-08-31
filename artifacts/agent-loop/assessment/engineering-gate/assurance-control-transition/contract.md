# Assurance And Control Transition Contract

## Purpose

This package defines provider-neutral, report-only evidence for reviewer
eligibility, independent acceptance, governance risk acceptance and control
activation. It prevents a review label, agent count, signature, governance
record or installed configuration from standing in for the other decisions.

The checker has no effect authority. It does not appoint a reviewer, verify a
human assertion, accept risk, install a control or observe a provider.

## Role Separation And Responsibility Boundaries

| Responsibility        | Owns                                                                  | Must not infer                                                   |
| --------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------- |
| candidate owner       | exact subject, policy and evidence-bundle identity                    | knowledge/reviewer verification, acceptance or activation        |
| knowledge verifier    | source-backed claim, source-set and policy verification               | reviewer eligibility, implementation acceptance or risk approval |
| eligibility issuer    | reviewer relation, competence, correlation and conflict evidence      | review outcome or governance approval                            |
| independent reviewer  | one required lens and exact-candidate review decision                 | their own eligibility or runtime authority                       |
| governance owner      | residual-risk decision and permitted control envelope                 | installation or operational convergence                          |
| activation operator   | desired-state request within an accepted envelope                     | governance acceptance from adapter success                       |
| activation observer   | installed/effective-state evidence and divergence                     | desired intent from operational state alone                      |
| deterministic checker | closed schema, exact bindings, disqualifiers and state reconciliation | truth, competence, authority validity or external effect success |

One actor may hold multiple roles only when the governing authority source
explicitly permits it. The implementation owner cannot issue their own reviewer
eligibility, act as an independent reviewer or accept their own governance
request.

Before dispatching agent-backed assurance roles, validate their registered
profiles, external authority policy, distinct assignments, orchestration
non-authority and bounded delegation through the
[Assurance Agent Authority Contract](../assurance-agent-authority/contract.md).
An admissible authority packet permits dispatch only; the receipts produced by
the dispatched roles remain required by this transition contract.

## Guaranteed References And Discovered Evidence

The schema, checker, synthetic example and package relationships are guaranteed
local references: their presence and digest can be checked in the selected
repository tree. Reviewer qualifications, authority currency, relationship
facts, installed state and effective state are discovered evidence supplied by
separately owned sources. A local reference can define or validate their closed
shape, but cannot establish that discovered evidence is true or current.

## Governance And Guardrails

Governance owns the human or organizational risk decision, permitted control
envelope, expiry and review triggers. Deterministic guardrails only reject
malformed, stale, self-approved, underqualified, unbound or divergent packets.
A guardrail finding cannot create governance authority, and governance approval
cannot override a closed-schema or exact-binding failure.

## Packet

`assurance-control-transition/v2` binds:

- candidate commit, tree, policy, evidence bundle, governing contract,
  algorithm and adapter revisions;
- independent knowledge verification over exact content, source-set, policy
  and candidate digests;
- a requested control profile;
- reviewer-eligibility decisions and material correlation disclosures;
- exact-candidate review decisions for required lenses;
- governance authority status, residual risk and permitted control envelope;
- activation desired, installed and observed state plus rollback evidence.

Version 1 remains readable as historical/replay evidence. Because it has no
independent knowledge-verification predecessor or distinct activation
plan/installation/observer receipts, it returns
`require_independent_knowledge_verification` and cannot prove the corrected
promotion gate.

The JSON schema is
[`schemas/assurance-control-transition.schema.json`](schemas/assurance-control-transition.schema.json).

## Reviewer Eligibility

Eligibility is evaluated before and independently from the review conclusion.
Every record binds one reviewer and lens to the exact candidate. It names a
distinct issuer, authority source and evidence ref, plus:

- `authorityStatus`: `current`, `stale` or `unknown`;
- `decision`: `eligible`, `eligible_with_limitations`, `ineligible` or
  `pending`;
- authorship, candidate-mutation, organization, authority, conflict-of-interest
  and incentive relationships;
- hard `disqualifierCodes`;
- model, prompt, source, harness and dataset correlation disclosures;
- competence, limitation and recusal evidence.

The checker fails eligibility on implementation ownership, self-issuance,
candidate mismatch, non-current authority, any disqualifier, unknown material
correlation, absent competence evidence or inconsistent limitations. Shared
correlation is retained as a limitation. Required safety and architecture
reviewers must be distinct.

This proves only that a closed packet declares the required relationship. It
does not establish the truth of that declaration.

## Independent Knowledge Verification

Before reviewer eligibility, v2 binds one knowledge verifier to the exact
candidate, knowledge content, source-set and verification-policy digests. The
record carries author/verifier relation evidence, model/prompt/source/harness/
dataset correlations, verified claim and source identities, qualification
evidence, limitations and invalidation triggers.

The verifier must differ from the implementation owner and knowledge author.
Unknown material correlation fails closed; shared correlation must remain a
limitation. `revise` or `quarantine` precedes and blocks implementation review.
This receipt verifies a declared knowledge package only. It does not qualify a
safety/architecture reviewer or create governance authority.

## Independent Acceptance

Each review references one eligible record and repeats the reviewer, lens,
candidate, policy and evidence-bundle bindings. Decisions are `accepted`,
`accepted_with_limitations`, `revise`, `rejected` or `pending`.

Candidate, policy or evidence drift invalidates the review. Rejected/revise
results are non-compensable. Accepted limitations must be retained by governance
before a stronger profile can be accepted.

## Governance Acceptance

Governance binds a named owner and current authority source to the same subject,
policy and evidence bundle. An accepted decision records:

- residual risk and retained review limitations;
- maximum enforcement and exposure;
- explicitly permitted failure modes;
- scope, rollback and review triggers;
- expiry state and evidence ref.

The accepted envelope is permission evidence, not an activation command.
`pending`, `rejected`, `expired`, stale authority, self-approval or a weaker
envelope cannot authorize a requested profile.

## Orthogonal Control Profile

The profile dimensions are deliberately independent:

| Axis        | Values                                                              |
| ----------- | ------------------------------------------------------------------- |
| enforcement | `report_only`, `warning`, `strict_local_gate`, `hard_workflow_gate` |
| exposure    | `synthetic`, `historical_replay`, `shadow`, `canary`, `full`        |
| failure     | `fail_open`, `defer_to_human`, `fail_closed`                        |

Enforcement and exposure are ordered only for envelope comparison. Failure
behavior is an allowlist because fail-open and fail-closed trade safety against
availability and are not one universally stronger ordering.

## Activation State

Activation states are `not_selected`, `requested`, `installed`, `observed` or
`rolled_back`.

- `not_selected` is required before an activation plan exists.
- `requested` binds desired state to an accepted governance decision.
- `installed` additionally records the adapter-reported installed profile.
- `observed` additionally records effective state and requires convergence.
- `rolled_back` records containment evidence and does not erase history.

Version 2 also requires a separately selected plan, adapter capability evidence,
an installation receipt and a fresh observer receipt. Observed convergence
requires distinct operator/observer identities and distinct installation/
observation receipts. These structural checks do not prove an external
observer's honesty or adapter correctness.

Desired, installed and observed profiles must match the same candidate, policy,
evidence bundle, adapter revision and scope. A stronger observed profile,
unknown/diverged state or missing rollback route returns a reconciliation or
containment decision. No report activates or deactivates a control.

## Decision Order

1. Close malformed packets as `invalid_assurance_packet`.
2. Return `revise_knowledge` for revised or quarantined knowledge verification.
3. Return `require_independent_knowledge_verification` for missing, stale,
   correlated-without-limitation or non-independent knowledge verification.
4. Return `revise_candidate` for rejected/revise independent reviews.
5. Return `require_independent_review` for eligibility or review gaps.
6. Return `ready_for_governance_acceptance` when review is complete and
   governance is pending.
7. Reject stale, unauthorized, expired or insufficient governance.
8. Return `ready_for_activation_plan` when an accepted profile has no selected
   activation.
9. Reject desired or installed state outside the accepted envelope.
10. Return `activation_reconciliation_required` for missing, stale or divergent
    installed/observed state.
11. Report converged observed or rolled-back evidence without granting authority.

Hard findings cannot be offset by latency, utilization, reviewer count,
false-positive rate or operator preference.

## Runtime Artifact Projection

Materialize run evidence under:

```text
.collab/artifacts/<work-id>/<run-id>/
  candidate/subject.json
  knowledge/verification-receipt.json
  reviews/reviewer-eligibility.json
  reviews/<lens>-review.json
  governance/decision-receipt.json
  activation/requested-state.json
  activation/installation-receipt.json
  activation/effective-state.json
  activation/rollback-receipt.json
```

Keep current assignments and provider handles outside the bundle. Settle and
then treat the bundle as immutable. A correction creates a successor bundle.

## Validation

```sh
python3 -m unittest discover \
  -s artifacts/agent-loop/assessment/engineering-gate/assurance-control-transition/scripts \
  -p 'test_*.py'
python3 artifacts/agent-loop/assessment/engineering-gate/assurance-control-transition/scripts/check_assurance_control_transition.py \
  --input artifacts/agent-loop/assessment/engineering-gate/assurance-control-transition/examples/accepted-shadow-observed.json
```

The accepted example is synthetic checker evidence only. It is not an
independent review, governance decision or activation receipt for this
repository.

## Relationships

- [Independent Assurance And Control Activation](../../../../knowledge/governance/independent-assurance-and-control-activation.md)
- [Assurance Agent Authority Contract](../assurance-agent-authority/contract.md)
- [Agent Assurance Authority And Delegation](../../../../knowledge/governance/agent-assurance-authority-and-delegation.md)
- [Loop Governance Management](../../../management/loop-governance-management/governance.md)
- [Governance-Managed Loop Inspection Workflow](../../../../workflows/loop-assurance/governance-managed-loop-inspection/README.md)
- [Runtime Artifact Governance](../../../../loop-architecture/spec/runtime-artifact-governance.md)
- [Runtime Artifact Bundle Contract](../../../spec/runtime-artifact-bundle/contract.md)
- [Work Coordination Promotion Readiness Contract](../../../work/issue-worktree-orchestration/work-coordination-promotion-readiness-contract.md)
