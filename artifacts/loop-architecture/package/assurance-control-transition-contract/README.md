# Assurance And Control Transition Contract

## Purpose

This package defines provider-neutral, report-only evidence for reviewer
eligibility, independent acceptance, governance risk acceptance and control
activation. It prevents a review label, agent count, signature, governance
record or installed configuration from standing in for the other decisions.

The checker has no effect authority. It does not appoint a reviewer, verify a
human assertion, accept risk, install a control or observe a provider.

## Responsibility Boundaries

| Responsibility        | Owns                                                                  | Must not infer                                                   |
| --------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------- |
| candidate owner       | exact subject, policy and evidence-bundle identity                    | reviewer eligibility, acceptance or activation                   |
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

## Packet

`assurance-control-transition/v1` binds:

- candidate commit, tree, policy, evidence bundle, governing contract,
  algorithm and adapter revisions;
- a requested control profile;
- reviewer-eligibility decisions and material correlation disclosures;
- exact-candidate review decisions for required lenses;
- governance authority status, residual risk and permitted control envelope;
- activation desired, installed and observed state plus rollback evidence.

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

Desired, installed and observed profiles must match the same candidate, policy,
evidence bundle, adapter revision and scope. A stronger observed profile,
unknown/diverged state or missing rollback route returns a reconciliation or
containment decision. No report activates or deactivates a control.

## Decision Order

1. Close malformed packets as `invalid_assurance_packet`.
2. Return `revise_candidate` for rejected/revise independent reviews.
3. Return `require_independent_review` for eligibility or review gaps.
4. Return `ready_for_governance_acceptance` when review is complete and
   governance is pending.
5. Reject stale, unauthorized, expired or insufficient governance.
6. Return `ready_for_activation_plan` when an accepted profile has no selected
   activation.
7. Reject desired or installed state outside the accepted envelope.
8. Return `activation_reconciliation_required` for missing or divergent
   installed/observed state.
9. Report converged observed or rolled-back evidence without granting authority.

Hard findings cannot be offset by latency, utilization, reviewer count,
false-positive rate or operator preference.

## Runtime Artifact Projection

Materialize run evidence under:

```text
.collab/artifacts/<work-id>/<run-id>/
  candidate/subject.json
  reviews/reviewer-eligibility.json
  reviews/<lens>-review.json
  governance/decision-receipt.json
  activation/requested-state.json
  activation/effective-state.json
  activation/rollback-receipt.json
```

Keep current assignments and provider handles outside the bundle. Settle and
then treat the bundle as immutable. A correction creates a successor bundle.

## Validation

```sh
python3 -m unittest discover \
  -s artifacts/loop-architecture/package/assurance-control-transition-contract/scripts \
  -p 'test_*.py'
python3 artifacts/loop-architecture/package/assurance-control-transition-contract/scripts/check_assurance_control_transition.py \
  --input artifacts/loop-architecture/package/assurance-control-transition-contract/examples/accepted-shadow-observed.json
```

The accepted example is synthetic checker evidence only. It is not an
independent review, governance decision or activation receipt for this
repository.

## Relationships

- [Independent Assurance And Control Activation](../../../knowledge/governance/independent-assurance-and-control-activation.md)
- [Governance Fitness Management](../../core/governance-fitness-management.md)
- [Runtime Artifact Governance](../../core/runtime-artifact-governance.md)
- [Runtime Artifact Bundle Contract](../runtime-artifact-bundle-contract/README.md)
- [Work Coordination Promotion Readiness Contract](../work-coordination-promotion-readiness-contract.md)
