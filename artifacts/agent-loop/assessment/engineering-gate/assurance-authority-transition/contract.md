# Assurance Authority Transition Contract

## Purpose

This provider-neutral, report-only contract evaluates the ordered boundary
between reviewer qualification, external policy-owner approval, direct
owner-to-issuer delegation, reviewer eligibility, independent safety and
architecture acceptance, governance residual-risk acceptance, and a requested
integration or activation decision.

It is a successor/composition contract. It consumes digest-bound outputs from
the reviewer-qualification, assurance-agent-authority and assurance-control-
transition contracts without replacing their detailed competence,
independence, control-profile or observed-state checks.

## Why A Separate Contract Exists

The earlier contracts express most reviewer and activation facts, but their
eligibility records reduce policy authority to an issuer and authority-source
reference. They do not make external policy-owner approval and the direct
owner-to-issuer delegation independently testable, and they do not represent
source integration admission as an alternative to activation admission.

`assurance-authority-transition/v1` closes those representation gaps while
keeping all decisions non-compensable and all effects outside the checker.

## Ordered Gates

The evaluator returns the first actionable gate while retaining every finding:

1. `invalid_authority_transition_packet`;
2. `require_reviewer_qualification`;
3. `require_external_policy_owner_approval`;
4. `require_owner_issuer_delegation`;
5. `require_reviewer_eligibility`;
6. `revise_candidate`;
7. `require_independent_review_acceptance`;
8. `require_governance_risk_acceptance`;
9. `effect_not_authorized`;
10. `require_integration_admission_evidence` or
    `require_activation_admission_evidence`;
11. `authority_chain_ready`, `ready_for_integration_decision`, or
    `ready_for_activation_decision`.

`ready_for_integration_decision` is not an integration receipt.
`ready_for_activation_decision` is not installation, activation or observed
state. Every report fixes `authorityEffect` to `none` and
`acceptedAsEvidence` to `false`.

## Packet Responsibilities

[`schemas/assurance-authority-transition.schema.json`](schemas/assurance-authority-transition.schema.json)
binds:

- exact candidate commit/tree, policy and evidence digests;
- reviewer-pair qualification predecessor;
- external policy owner, authority basis, trust root, versioned policy,
  permitted issuers/lenses/scope and approval receipt;
- a direct, current, scope-narrowing owner-to-issuer delegation;
- two exact-candidate eligibility receipts and their pair-admission digest;
- safety and architecture review receipts with methods, scenarios, findings,
  limitations and invalidation triggers;
- governance owner, authority basis, retained limitations, residual risks and
  permitted effect envelope;
- either no effect, integration preconditions, or activation preconditions.

Identity, policy integrity and authority are separate. A digest or runtime ID
cannot substitute for owner approval. Eligibility delegation cannot substitute
for governance-risk or effect authority.

## Effect Boundary

Integration admission requires an effect owner, target, expected target commit
and digest-bound plan inside the governance envelope. Activation admission
requires an owner/operator, target, digest-bound plan, current capability
evidence, pre-state observation and rollback plan. Post-effect target re-read,
installation and observed-state receipts belong to their owning integration or
activation contracts.

The pure evaluator imports no filesystem, network, Git, Orca or provider code.
Adapters collect external facts; this package only evaluates the declared
closed packet.

## Runtime Projection

Current assignments and credentials remain in `.collab/memory/**`. A settled
run may publish sanitized immutable evidence under:

```text
.collab/artifacts/<work>/<run>/
  candidate/subject.json
  qualification/pair-admission.json
  authority/policy-approval.json
  authority/issuer-delegation.json
  eligibility/<lens>.json
  reviews/<lens>.json
  governance/risk-acceptance.json
  effect/admission-request.json
  evaluation/report.json
```

Missing external facts remain null/pending/absent and create wake conditions.
Synthetic examples prove checker behavior only.

## Validation

```sh
python3 -m unittest discover \
  -s artifacts/agent-loop/assessment/engineering-gate/assurance-authority-transition/scripts \
  -p 'test_*.py'
python3 artifacts/agent-loop/assessment/engineering-gate/assurance-authority-transition/scripts/check_assurance_authority_transition.py \
  --input artifacts/agent-loop/assessment/engineering-gate/assurance-authority-transition/examples/ready-for-integration.synthetic.json
```

## Relationships

- [Assurance authority chain knowledge](../../../../knowledge/governance/assurance-authority-chain-and-effect-admission.md)
- [Reviewer competence and qualification](../../agent-review/reviewer-competence/contract.md)
- [Assurance agent authority](../assurance-agent-authority/contract.md)
- [Assurance and control transition](../assurance-control-transition/contract.md)
- [Worktree lifecycle and settlement](../../../work/shared-worktree-coordination/worktree-lifecycle-recovery-contract.md)
- [Branch-operation governance](../../../work/shared-worktree-coordination/branch-operation-governance.md)

## Non-Authority Boundary

This package does not authenticate evidence, appoint an owner, approve a
policy, delegate authority, issue eligibility, accept a review, accept risk,
merge, activate, install, observe or mutate any external state.
