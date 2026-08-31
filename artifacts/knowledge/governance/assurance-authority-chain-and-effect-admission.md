# Assurance Authority Chain And Effect Admission

## Knowledge Identity

- Knowledge ID: `knowledge:governance:assurance-authority-chain-effect-admission`
- Knowledge type: `procedure`
- Status: `draft`
- Scope: `reviewer eligibility, independent safety/architecture review acceptance, external policy ownership, owner-to-issuer delegation, governance risk acceptance, and integration or activation admission`
- Owners: `assurance governance owner and knowledge publication owner`
- Tags: `reviewer-eligibility, independent-review, policy-owner, delegation, risk-acceptance, integration, activation`
- Last reviewed: `2026-08-17`
- Review cadence: `90 days or on authority, policy, review, integration, activation, or cited-source change`
- Content revision: `authority-chain admission POC 2026-08-17`
- Reuse role: `authority-chain design, evidence acquisition, report-only admission, and external handoff`

## Summary

The six requested concerns are not six labels on one approval. They form an
ordered authority chain in which each decision has a different subject,
decider, policy source, evidence set, invalidation rule, and effect boundary:

```text
reviewer qualification evidence
  -> external policy-owner approval
  -> owner-to-issuer delegation
  -> reviewer eligibility issuance
  -> independent safety and architecture review acceptance
  -> governance residual-risk acceptance
  -> integration decision OR activation decision
```

No downstream receipt repairs a missing predecessor. A signature proves
integrity only relative to a selected trust root; a runtime identity proves who
acted, not that the actor had authority; a passing review proves neither risk
acceptance nor permission to mutate source or operational state.

## Scope And Applicability

Use this page when a work item needs to move from observed reviewer
qualification toward external policy authorization, eligibility, independent
review, risk acceptance, and either source integration or runtime activation.
It applies to provider-neutral evidence design and report-only admission. It
does not select actors, adopt a policy, authorize a provider effect, define a
six-mode transition, specify deployment/canary rollout, or modify
`apps/components/core-domain/agent-runtime`.

## Sources And Provenance

| Source ID                          | Authority        | Locator                                                                                                                                                                      | Observed revision                                        | Used for                                                                              | Limitation                                                                                               |
| ---------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `source:nist:sp800-53a`            | primary-external | [NIST SP 800-53A Rev. 5](https://csrc.nist.gov/pubs/sp/800/53/a/r5/final)                                                                                                    | Release 5.2.0 noted; observed 2026-08-17                 | assessment plans, methods, objects, depth, coverage, lifecycle use                    | Federal control-assessment context; does not qualify project agents.                                     |
| `source:nist:sp800-53`             | primary-external | [NIST SP 800-53 Rev. 5 downloads](https://csrc.nist.gov/projects/risk-management/sp800-53-controls/downloads)                                                                | current Rev. 5 derivative set observed 2026-08-17        | separation of duties and configuration-change control concepts                        | Local responsibility mapping remains project-owned.                                                      |
| `source:nist:sp800-37`             | primary-external | [NIST SP 800-37 Rev. 2](https://csrc.nist.gov/pubs/sp/800/37/r2/final)                                                                                                       | Rev. 2; observed 2026-08-17                              | qualified/independent assessors, authorization package, accountable risk acceptance   | Federal RMF roles are an operating analogy, not local appointments.                                      |
| `source:nist:ai-rmf`               | primary-external | [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)                                                                                                  | AI RMF 1.0 with revision work noted; observed 2026-08-17 | clear roles, executive risk responsibility, independent TEVV, tool/test documentation | Voluntary framework; supplies no repository authority.                                                   |
| `source:sei:atam`                  | primary-external | [SEI ATAM collection](https://www.sei.cmu.edu/library/architecture-tradeoff-analysis-method-collection/)                                                                     | collection and 2026 fact sheet observed 2026-08-17       | architecture scenarios, quality goals, risks, sensitivity and tradeoff points         | This project uses a bounded review, not a full ATAM claim.                                               |
| `source:iso:42010`                 | primary-external | [ISO/IEC/IEEE 42010:2022](https://www.iso.org/standard/74393.html)                                                                                                           | 2022 edition; observed 2026-08-17                        | concern/viewpoint/model separation in architecture evidence                           | Public summary only; no conformance claim.                                                               |
| `source:slsa:vsa`                  | primary-external | [SLSA VSA v1.2](https://slsa.dev/spec/v1.2/verification_summary)                                                                                                             | approved v1.2; observed 2026-08-17                       | subject, verifier, policy, input-attestation and root-of-trust binding                | A VSA does not protect against a compromised or wrongly trusted verifier.                                |
| `source:tuf:delegation`            | primary-external | [TUF Specification](https://theupdateframework.github.io/specification/latest/)                                                                                              | v1.0.36, modified 2026-08-05                             | scoped delegation, threshold trust, expiry/versioning and revocation concepts         | Software-update PKI analogy; no requirement to adopt TUF wire formats.                                   |
| `source:spiffe:federation`         | primary-external | [SPIFFE Federation](https://spiffe.io/docs/latest/spiffe-specs/spiffe_federation/)                                                                                           | v1.15.2; observed 2026-08-17                             | trust-domain identity and external bundle validation                                  | Identity authentication does not establish business authority.                                           |
| `source:github:protected-branches` | primary-external | [GitHub protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) | observed 2026-08-17                                      | stale-review invalidation, last-push approval, code-owner merge mechanics             | Provider enforcement is not safety, architecture, or risk acceptance.                                    |
| `source:ietf:rfc8342`              | primary-external | [RFC 8342 NMDA](https://www.rfc-editor.org/info/rfc8342/)                                                                                                                    | Standards Track; observed 2026-08-17                     | intended versus operational state and post-effect observation                         | Network configuration analogy; local adapters define actual receipts.                                    |
| `source:local:qualification`       | owner-document   | [Reviewer runtime qualification](reviewer-runtime-qualification-and-pair-admission.md)                                                                                       | current branch                                           | actual runtime, assignment, methods, relationships and pair correlation               | Current actual pair is not ready for eligibility issuance.                                               |
| `source:local:control-transition`  | owner-document   | [Assurance and control transition contract](../../agent-loop/assessment/engineering-gate/assurance-control-transition/contract.md)                                           | current branch                                           | knowledge verification, eligibility, reviews, governance and observed activation      | Collapses policy-owner approval/delegation into eligibility references and has no integration admission. |
| `source:local:authority`           | owner-document   | [Assurance agent authority contract](../../agent-loop/assessment/engineering-gate/assurance-agent-authority/contract.md)                                                     | current branch                                           | assignment separation and bounded delegation preflight                                | Structural readiness only; it produces no authority receipt.                                             |

## Verification Record

- Decision: `revise`
- Verified by: `authoring runtime source/contract comparison; independent knowledge verification pending`
- Method: `official-source review, local responsibility mapping, representation-gap analysis, deterministic POC and actual-candidate report-only assessment`
- Residual uncertainty: `external policy owner, trust root, delegation, eligible reviewers, review acceptances, governance risk owner and effect owners are not appointed or observed`

## Knowledge Claims

| Claim ID                                        | Kind           | Statement                                                                                                                                                                                                               | Confidence | Source refs                                                                                                          |
| ----------------------------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------- |
| `claim:authority:eligibility-is-scoped`         | fact/inference | Reviewer eligibility is a policy decision over a reviewer, lens, exact subject, evidence, validity window, conflicts and limitations; profile presence or task completion is insufficient.                              | high       | `source:nist:sp800-53a`, `source:nist:ai-rmf`, `source:local:qualification`                                          |
| `claim:authority:independence-is-observed`      | fact/inference | Distinct names or runtimes are necessary but insufficient; authorship, mutation, reporting/authority relations, incentives, assignment provenance, methods and material correlations must be evidenced.                 | high       | `source:nist:ai-rmf`, `source:nist:sp800-37`, `source:local:qualification`                                           |
| `claim:authority:trust-is-consumer-selected`    | fact           | Digest/signature verification establishes integrity and producer identity only under a consumer-selected root; it does not establish that the producer owns the decision.                                               | high       | `source:slsa:vsa`, `source:spiffe:federation`, `source:tuf:delegation`                                               |
| `claim:authority:delegation-is-bounded`         | fact/inference | Owner-to-issuer delegation must identify the direct owner, issuer, lenses, subject scope, validity, revocation and receipt; delegation is not transitive or expandable by default.                                      | high       | `source:tuf:delegation`, `source:nist:sp800-37`                                                                      |
| `claim:authority:risk-acceptance-is-distinct`   | fact/inference | Governance risk acceptance is an accountable decision over residual risk and permitted effect envelope; reviewer, issuer, implementation owner and integration/activation operator cannot infer it.                     | high       | `source:nist:sp800-37`, `source:nist:ai-rmf`                                                                         |
| `claim:authority:integration-activation-differ` | fact/inference | Integration changes a source/integration target, while activation requests operational state. Both need separate pre-effect admission and post-effect evidence, and neither follows automatically from risk acceptance. | high       | `source:github:protected-branches`, `source:nist:sp800-53`, `source:ietf:rfc8342`, `source:local:control-transition` |
| `claim:authority:mechanics-not-authority`       | inference      | Branch rules, signed attestations, task status and adapter success can enforce or observe mechanics but cannot appoint owners or accept risk.                                                                           | high       | `source:github:protected-branches`, `source:slsa:vsa`, `source:local:authority`                                      |

## Required Evidence By Decision

### 1. Reviewer qualification and eligibility

Collect baseline competence, exact-assignment observation, pair admission,
reviewer runtime identity, Task/Dispatch acknowledgement, methods and
scenarios, candidate relationship, conflicts, recusal triggers, and the five
model/prompt/source/harness/dataset comparisons. The result before issuance is
only `ready_for_eligibility_issuance`.

The issuer then needs a current external policy-owner approval and direct
delegation. Each eligibility receipt binds the reviewer, lens, issuer, policy
digest, candidate commit/tree, pair-admission digest, decision, limitations,
expiry and invalidation triggers.

### 2. Independent safety and architecture acceptance

Each reviewer consumes their own eligibility receipt and the same immutable
candidate. Safety evidence covers authority expansion, privacy/security,
fail-open/closed behavior, false completion, recovery and operator misuse.
Architecture evidence covers responsibility allocation, dependency direction,
compatibility, completeness/unknown semantics, overflow, maintainability,
observability and quality-attribute tradeoffs.

The receipt retains method IDs, scenario IDs, evidence IDs, findings,
limitations and invalidation triggers. A review conclusion is not governance
risk acceptance. Candidate, policy, evidence-bundle, reviewer eligibility or
review-method drift invalidates it.

### 3. External policy-owner approval

The approval record must name:

- policy owner runtime or organizational identity and its authority basis;
- consumer-selected trust root;
- policy URI, version and content digest;
- permitted issuer identities, lenses and candidate/scope bounds;
- effective/expiry state, revocation route and approval receipt;
- prohibited delegation and self-approval cases.

Policy content in Git is a proposal until this external approval exists. The
implementation owner cannot fill this record by copying a profile or signing
their own packet.

### 4. Owner-to-issuer delegation

The delegation must be directly traceable to the approved policy owner and may
only narrow its envelope. Record owner, issuer, policy digest, exact candidate
or approved subject class, allowed lenses, issue/expiry state, revocation
status, receipt digest and evidence source. An issuer cannot re-delegate unless
the policy explicitly permits it; the default is non-transitive.

Eligibility delegation never implies governance-risk or effect authority.
Those need different authority sources and receipts.

### 5. Governance risk acceptance

The owner receives accepted reviews and every retained limitation, then records
residual risks, affected scope, prohibited effects, permitted effect kinds and
targets, expiry/review/rollback triggers, and an exact-candidate decision.
`pending`, stale, self-approved, expired or weaker-than-requested decisions keep
the effect boundary closed.

NIST's authorizing-official model is deliberately conservative: accountability
for the authorization decision remains with the official even when preparatory
work is delegated. Locally, therefore, owner-to-issuer delegation must never be
reused as a governance-risk delegation.

### 6. Integration or activation admission

Treat these as alternatives selected before any effect:

- `integration`: bind integration owner, exact candidate, expected target
  commit/ref, accepted predecessor receipts, validation/settlement and the
  requested operation. Return only `ready_for_integration_decision`.
- `activation`: bind activation owner/operator, exact candidate and policy,
  selected plan digest, target/scope, current capability evidence, pre-state
  observation, rollback plan and governance envelope. Return only
  `ready_for_activation_decision`.

After an effect, source integration needs a target re-read and reachability
receipt. Activation needs distinct installed and observed-state receipts; RFC
8342's intended/operational separation explains why a request or installation
receipt is not observed convergence.

## Representation Gap And Selected Improvement

| Existing surface                      | Useful fact                                                        | Remaining gap                                                                | Selected improvement                                                   |
| ------------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| reviewer qualification contract       | runtime, assignment, method/scenario and pair correlation evidence | no external decision chain                                                   | consume its digest-bound decision as predecessor                       |
| assurance agent authority contract    | five-role structural separation                                    | a ready packet can still lack actual owner approval and delegation receipts  | model owner approval and direct delegation separately                  |
| assurance control transition contract | eligibility, review, governance and activation states              | policy authority is embedded in eligibility; no source integration admission | add a successor `assurance-authority-transition/v1` admission contract |
| GitHub/provider state                 | merge mechanics and current target state                           | cannot prove safety/architecture or governance authority                     | use only as effect evidence after authority gates                      |

The successor contract is intentionally report-only and provider-neutral. It
checks closed structure, exact bindings, scope narrowing, decision order and
non-substitution. It does not verify signatures, authenticate workloads,
appoint owners, dispatch reviewers, merge, or activate anything.

## Decision Order And Failure Semantics

Evaluate every gap for diagnostics, but return the first actionable gate:

1. `invalid_authority_transition_packet`;
2. `require_reviewer_qualification`;
3. `require_external_policy_owner_approval`;
4. `require_owner_issuer_delegation`;
5. `require_reviewer_eligibility`;
6. `revise_candidate` for a rejected/revise review;
7. `require_independent_review_acceptance`;
8. `require_governance_risk_acceptance`;
9. `effect_not_authorized` for an out-of-envelope request;
10. `authority_chain_ready`, `ready_for_integration_decision`, or
    `ready_for_activation_decision`.

Every result has `authorityEffect: none` and `acceptedAsEvidence: false`.
Unknown, stale, absent, self-owned or mismatched authority fails closed.

## Tradeoffs And Countermeasures

| Tradeoff                                             | Risk                                           | Countermeasure                                                                             |
| ---------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------ |
| stronger separation vs review latency                | scarce issuers/reviewers block flow            | bounded queues, prequalified pools, expiry-aware scheduling; never self-approval           |
| signed receipts vs false confidence                  | trusted key signs a wrong or over-scoped claim | verify subject/policy/root/issuer scope and retain semantic evidence                       |
| exact-candidate binding vs reuse                     | every change invalidates expensive review      | reuse baseline competence only; re-run assignment/review for changed subject               |
| strict ordering vs operational flexibility           | emergency work waits for all gates             | separately authorized emergency policy with explicit scope/expiry; no implicit bypass      |
| integration and activation unification vs simplicity | one `approved` flag causes unintended effects  | separate effect kind, owner, plan, target and post-effect observation                      |
| deterministic checker vs organizational truth        | declarations can be false                      | require separately owned provider/identity/authority evidence and independent verification |

## Current Project Finding And Wake Conditions

The current reviewer-qualification evidence has two observed runtimes but still
reports insufficient baseline/assignment/pair evidence. No external policy
owner approval, trusted-root decision, owner-to-issuer delegation, eligibility
receipt, accepted safety/architecture review, governance risk acceptance,
integration decision or activation decision exists for the current candidate.

Work may continue on schemas, deterministic evaluation, synthetic fixtures and
report-only actual-candidate assessment. The following effects remain blocked
until separately supplied:

1. external policy owner identity and authority basis;
2. versioned/digest-bound policy approval and consumer trust-root selection;
3. direct owner-to-issuer delegation with lens/scope/validity/revocation;
4. accepted reviewer qualification, eligibility and exact-candidate reviews;
5. named governance owner risk acceptance;
6. separately owned integration or activation admission and post-effect
   observation.

## Relationships

- `knowledge:governance:reviewer-runtime-qualification-pair-admission`
- `knowledge:governance:agent-assurance-authority-delegation`
- `knowledge:governance:independent-assurance-control-activation`
- [Assurance authority transition contract](../../agent-loop/assessment/engineering-gate/assurance-authority-transition/contract.md)
- [Assurance control transition contract](../../agent-loop/assessment/engineering-gate/assurance-control-transition/contract.md)
- [Reviewer competence evaluation contract](../../agent-loop/assessment/agent-review/reviewer-competence/contract.md)
- [Branch-operation governance](../../agent-loop/work/shared-worktree-coordination/branch-operation-governance.md)

## Retrieval Cues

`reviewer eligibility`, `safety review acceptance`, `architecture review
acceptance`, `external policy owner`, `owner issuer delegation`, `trust root`,
`governance risk acceptance`, `integration admission`, `activation admission`,
`effect authority`, `stale review`, `scope narrowing`.

## Unknowns And Conflicts

- The project has no external authority registry that can prove who owns the
  reviewer-eligibility policy for this candidate.
- The identity/trust provider and consumer-selected trust root for external
  receipts are not selected.
- Existing reviewer runtime observations concern an older candidate and do not
  satisfy current exact-assignment qualification.
- A deterministic checker can reject malformed or inconsistent declarations;
  it cannot prove organizational independence, competence or authority truth.
- Integration and activation share predecessor assurance evidence but have
  different target, operator, recovery and post-effect observation contracts.

## Invalidation And Refresh

Refresh this page when NIST RMF/control-assessment guidance, AI RMF, SLSA VSA,
TUF delegation, SPIFFE trust semantics, GitHub protected-branch behavior, RFC
8342, or any related local authority/review/effect contract changes. A candidate,
policy, evidence bundle, pair-admission, owner, issuer, review, risk decision,
effect target or plan digest change invalidates the affected run-specific
receipt and requires reassessment.

## Non-Authority Boundary

This page and its checker do not appoint an actor, approve a policy, delegate
authority, issue eligibility, accept a review, accept risk, integrate a commit,
activate a control, or claim conformance with any cited standard.

## Change History

- 2026-08-17: Added the source-backed authority-chain and effect-admission model.
