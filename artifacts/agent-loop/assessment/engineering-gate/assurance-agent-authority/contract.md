# Assurance Agent Authority Contract

## Purpose

This report-only contract admits agent assignments into the independent
assurance chain. It verifies that identity, qualification, review and delegated
risk acceptance are separate responsibilities bound to one exact candidate.
It does not prove competence, relationship truth, external authority validity
or review correctness.

The contract corrects a common orchestration failure: a Run, Task, Dispatch or
`worker_done` event proves lifecycle provenance only. It cannot qualify a
reviewer, accept a review, advance a phase or accept residual risk.

## Role Separation And Roots Of Trust

| Responsibility                 | Required authority source                               | Output                                  |
| ------------------------------ | ------------------------------------------------------- | --------------------------------------- |
| independent knowledge verifier | accepted verification policy and qualification evidence | `independent-knowledge-verification/v1` |
| reviewer eligibility issuer    | current external authority policy                       | `reviewer-eligibility/v1`               |
| safety reviewer                | exact reviewer-eligibility receipt                      | `independent-safety-review/v1`          |
| architecture reviewer          | exact reviewer-eligibility receipt                      | `independent-architecture-review/v1`    |
| bounded governance delegate    | current external delegation                             | `bounded-governance-decision/v1`        |
| orchestrator                   | coordination binding                                    | no assurance decision                   |

Workload identity evidence identifies the actor. Authority-policy and
delegation evidence limit the actor's decision scope. The consumer still owns
which roots and issuers it trusts.

Reviewer competence is evaluated before eligibility through the separate
[Reviewer Competence Evaluation Contract](../../agent-review/reviewer-competence/contract.md).
Its report is input evidence only: the external authority policy and distinct
issuer still own eligibility.

## Guaranteed Local References And Discovered Evidence

The schema, pure evaluator, synthetic example, registered profiles and policy
templates are guaranteed local references. Runtime identity, competence,
relationships, authority-policy currency, delegation currency and external
state are discovered evidence. The checker validates their declared shape and
binding but cannot prove that discovered evidence is truthful or current.

## Governance

The external authority-policy owner defines issuer scope, qualification rules,
expiry and revocation. The external governance delegator defines the maximum
risk-acceptance envelope. Consumers select trusted roots and retain all review
limitations; an admissible packet cannot widen either source.

## Guardrails

The evaluator rejects self-conflict, candidate mutation, unknown material
correlation, shared correlation without a limitation, stale roots, reviewer
reuse, lifecycle events used as authority and out-of-envelope requests. These
guardrails produce no external effect and cannot create missing authority.

## Packet And Decision Order

[`schemas/assurance-agent-authority.schema.json`](schemas/assurance-agent-authority.schema.json)
binds:

- exact candidate commit, tree, policy and evidence-bundle digests;
- implementation owner and knowledge author;
- lifecycle-only orchestrator provenance;
- current external issuer authority policy;
- five distinct role assignments, expected profiles and output contracts;
- read-only/no-mutation relations and material correlation disclosures;
- current governance delegation and its maximum control envelope;
- the requested report-only profile.

The pure evaluator returns the first actionable gate:

1. `invalid_authority_packet` for an incomplete contract;
2. `require_external_authority_policy` for stale or self-owned issuer roots;
3. `require_independent_knowledge_verifier` for verifier conflicts;
4. `require_reviewer_eligibility_issuer` for issuer conflicts;
5. `require_independent_reviewers` for reviewer conflicts;
6. `require_governance_delegation` for absent, stale or insufficient delegation;
7. `authority_chain_ready` when the declared structure is admissible.

Every decision reports `authorityEffect: none` and
`acceptedAsEvidence: false`. A ready packet may be used to dispatch the real
roles; it is not their receipt.

## Independence And Correlation

The implementation owner, knowledge author, orchestrator and five assurance
assignments are checked against the role-specific separation rules. Safety and
architecture reviewers must be distinct; the eligibility issuer cannot be a
reviewer. Unknown material model, prompt, source, harness or dataset
correlation fails closed. Shared correlation must be preserved by a limitation
identifier.

These checks validate declared relationships only. Independent evidence must
come from separately owned identity, assignment and repository/provider
sources.

## Governance Envelope

Agent risk acceptance is limited to `report_only` enforcement, no more than
`shadow` exposure, `fail_open` behavior and the exact declared scope. Anything
stronger is routed to the external governance owner. The delegate cannot
activate, install, merge or mutate provider state.

## Runtime Projection

Materialize live assignments and claims under `.collab/memory/**`. After the
run settles, store a sanitized immutable packet and receipts under:

```text
.collab/artifacts/<work-id>/<run-id>/
  authority/admission-packet.json
  knowledge/verification-receipt.json
  eligibility/<lens>-eligibility.json
  reviews/<lens>-review.json
  governance/delegated-decision.json
```

Runtime credentials, raw prompts, transcripts, private reasoning and provider
handles do not enter either reusable or published artifacts.

## Validation

```sh
python3 -m unittest discover \
  -s artifacts/agent-loop/assessment/engineering-gate/assurance-agent-authority/scripts \
  -p 'test_*.py'
python3 artifacts/agent-loop/assessment/engineering-gate/assurance-agent-authority/scripts/check_assurance_agent_authority.py \
  --input artifacts/agent-loop/assessment/engineering-gate/assurance-agent-authority/examples/accepted-report-only-shadow.json
```

The example is synthetic checker evidence. It is not an authority policy,
delegation, qualification, review or governance decision for this repository.

## Relationships

- [Assurance Agent Governance Structure](../../../../agents/assurance/assurance-agent-governance-structure.md)
- [Agent Assurance Authority And Delegation](../../../../knowledge/governance/agent-assurance-authority-and-delegation.md)
- [Agent Composition Binding Contract](../../../../agents/spec/agent-composition-binding-contract.md)
- [Assurance And Control Transition Contract](../assurance-control-transition/contract.md)
- [Reviewer Competence Evaluation Contract](../../agent-review/reviewer-competence/contract.md)
