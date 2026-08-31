# Agent Assurance Authority And Delegation

## Knowledge Identity

- Knowledge ID: `knowledge:governance:agent-assurance-authority-delegation`
- Knowledge type: `procedure`
- Status: `draft`
- Scope: `agent-backed knowledge verification, reviewer qualification, independent review and bounded governance delegation`
- Owners: `assurance agent profile owner and knowledge publication owner`
- Tags: `agent, verifier, reviewer, eligibility, issuer, authority, delegation, orchestration, attestation, identity, risk`
- Last reviewed: `2026-08-16`
- Review cadence: `90 days or on identity, authority, orchestration, review or governance policy change`
- Content revision: `phase 5/6 assessment and authorization refinement 2026-08-16`

## Summary

An agent profile describes responsibility but cannot create authority. A usable
assurance chain separates workload identity, qualification policy, verification
or review outcome, phase acceptance and organizational risk acceptance. An
Orchestrator may route work and verify receipts, but task completion has no
qualification or acceptance effect. A governance agent may accept only a
pre-authorized bounded envelope whose root is external to the candidate it
assesses.

## Scope And Applicability

Use this page when a loop proposes agent-backed knowledge verification,
reviewer qualification, independent safety or architecture review, or bounded
residual-risk acceptance. It applies to reusable role/policy design and to the
evidence boundaries of a concrete assignment. It does not select a live agent,
appoint a person, activate a control or establish an external trust root.

## Knowledge Claims

| Claim ID                                           | Kind           | Statement                                                                                                                                                                                                                                  | Confidence | Source refs                                                                          |
| -------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | ------------------------------------------------------------------------------------ |
| `claim:agent-authority:identity-not-authorization` | fact/inference | A verifiable workload identity proves which trust-domain identity executed an action; competence, reviewer eligibility and risk-acceptance authority require separate policy evidence.                                                     | high       | `source:spiffe:concepts`, `source:spiffe:trust-domain`, `source:local:authority-map` |
| `claim:agent-authority:subject-policy-binding`     | fact           | A delegated verification summary binds verifier, subject digest, applied policy and input attestations; consumers must select trusted verifier/signer pairs and cannot rely on format validity alone.                                      | high       | `source:slsa:vsa`                                                                    |
| `claim:agent-authority:independence-relational`    | fact/inference | Independence is a risk-calibrated relationship that excludes self-assessment and conflicting interests; distinct process, terminal or model labels alone do not establish it.                                                              | high       | `source:nist:sp800-53`, `source:local:knowledge-policy`                              |
| `claim:agent-authority:orchestration-nonauthority` | local fact     | Orca worker completion and project task completion prove lifecycle execution only; validation verdict, phase acceptance, reviewer qualification and governance authorization are separate events.                                          | high       | `source:local:phase-acceptance`, `source:local:execution-provenance`                 |
| `claim:agent-authority:policy-execution-not-root`  | fact/inference | A policy engine can evaluate a signed policy revision and emit auditable decision identifiers, but the policy bundle and its owner supply the trust root; the evaluator does not create that authority.                                    | high       | `source:opa:bundles`, `source:opa:decision-logs`                                     |
| `claim:agent-authority:stale-review-invalidation`  | fact/inference | Protected review systems can require owner review, approval by someone other than the latest pusher and dismissal of stale approvals; exact-candidate agent receipts should preserve the same invalidation semantics.                      | high       | `source:github:codeowners`, `source:github:protected-branches`                       |
| `claim:agent-authority:risk-owner-separate`        | fact/inference | Structured risk management separates assessment, authorization and continuous monitoring and assigns accountability for authorization; a reviewer recommendation does not itself accept organizational risk.                               | high       | `source:nist:sp800-37`, `source:local:engineering-model`                             |
| `claim:agent-authority:bounded-delegation`         | inference      | An agent can exercise a governance decision only when a current external delegation binds its identity, decision scope, exact candidate/policy, maximum control envelope, expiry and invalidation triggers; otherwise it can prepare only. | high       | `source:nist:sp800-37`, `source:slsa:vsa`, `source:local:agent-composition`          |
| `claim:agent-authority:planned-assessment`         | fact/inference | Independent assessment needs an explicit assessment plan, procedures, evidence and findings; running a checker or assigning a reviewer does not by itself establish that the control objective was assessed.                               | high       | `source:nist:sp800-53a`, `source:local:phase-acceptance`                             |
| `claim:agent-authority:attestation-envelope`       | fact/inference | An attestation statement binds claims to named subjects while a separate envelope carries authentication; a repository receipt therefore needs exact subject digests and separately trusted signer/verifier provenance.                    | high       | `source:intoto:attestation`, `source:slsa:vsa`                                       |

## Sources And Provenance

| Source ID                           | Authority        | Locator                                                                                                                                                                      | Revision or observation             | Supports                                                                                   | Limitations                                                                                     |
| ----------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| `source:spiffe:concepts`            | primary-external | [SPIFFE Concepts](https://spiffe.io/docs/latest/spiffe/concepts/)                                                                                                            | SPIFFE v1.15.2, observed 2026-08-16 | `claim:agent-authority:identity-not-authorization`                                         | Workload identity standard; it does not define reviewer competence or local authorization.      |
| `source:spiffe:trust-domain`        | primary-external | [SPIFFE Trust Domain And Bundle](https://spiffe.io/docs/latest/spiffe-specs/spiffe_trust_domain_and_bundle/)                                                                 | observed 2026-08-16                 | `claim:agent-authority:identity-not-authorization`                                         | Trust bundle establishes identity roots, not project decision policy.                           |
| `source:slsa:vsa`                   | primary-external | [SLSA Verification Summary Attestation](https://slsa.dev/spec/v1.2/verification_summary)                                                                                     | SLSA v1.2, observed 2026-08-16      | `claim:agent-authority:subject-policy-binding`, `claim:agent-authority:bounded-delegation` | VSA does not protect a compromised verifier; consumers choose roots of trust.                   |
| `source:nist:sp800-53`              | primary-external | [NIST SP 800-53 Rev. 5, Release 5.2.0](https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final)                                                                                   | CA independent-assessment controls  | `claim:agent-authority:independence-relational`                                            | Organization selects the required degree of independence.                                       |
| `source:nist:sp800-53a`             | primary-external | [NIST SP 800-53A Rev. 5](https://csrc.nist.gov/pubs/sp/800/53/a/r5/final)                                                                                                    | Release 5.2.0, observed 2026-08-16  | `claim:agent-authority:planned-assessment`                                                 | Supplies assessment procedures; it does not appoint this project's assessor or risk owner.      |
| `source:nist:sp800-37`              | primary-external | [NIST SP 800-37 Rev. 2](https://csrc.nist.gov/pubs/sp/800/37/r2/final)                                                                                                       | RMF, observed 2026-08-16            | `claim:agent-authority:risk-owner-separate`, `claim:agent-authority:bounded-delegation`    | Federal risk model; project owner and envelope remain locally defined.                          |
| `source:intoto:attestation`         | primary-external | [in-toto Attestation Framework](https://github.com/in-toto/attestation/blob/main/spec/README.md)                                                                             | specification, observed 2026-08-16  | `claim:agent-authority:attestation-envelope`                                               | Defines interoperable statement/envelope semantics, not local reviewer competence or authority. |
| `source:opa:bundles`                | primary-external | [OPA Bundles](https://www.openpolicyagent.org/docs/management-bundles)                                                                                                       | signed-bundle guidance, 2026-08-16  | `claim:agent-authority:policy-execution-not-root`                                          | Signing proves bundle provenance, not correctness or owner legitimacy.                          |
| `source:opa:decision-logs`          | primary-external | [OPA Decision Logs](https://www.openpolicyagent.org/docs/management-decision-logs)                                                                                           | observed 2026-08-16                 | `claim:agent-authority:policy-execution-not-root`                                          | Logs may contain sensitive input and require masking; they are evidence, not authority.         |
| `source:github:codeowners`          | primary-external | [GitHub Code Owners](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners)                  | observed 2026-08-16                 | `claim:agent-authority:stale-review-invalidation`                                          | Provider configuration routes repository review, not semantic agent competence.                 |
| `source:github:protected-branches`  | primary-external | [GitHub Protected Branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) | observed 2026-08-16                 | `claim:agent-authority:stale-review-invalidation`                                          | Provider administrators may retain bypass powers; project policy must classify them.            |
| `source:local:authority-map`        | owner-document   | [Project Agent Authority Map](../../agents/agent-authority-map.json)                                                                                                         | current branch revision             | `claim:agent-authority:identity-not-authorization`                                         | Report-only reusable defaults; runtime assignment may narrow but not widen them.                |
| `source:local:knowledge-policy`     | owner-document   | [Knowledge Repository Policy](knowledge-repository-policy.md)                                                                                                                | current branch revision             | `claim:agent-authority:independence-relational`                                            | Publication policy, not reviewer appointment.                                                   |
| `source:local:phase-acceptance`     | owner-document   | [Phase Acceptance Gate Governance](../../gates/phase-acceptance/phase-acceptance-gate-governance.md)                                                                         | current branch revision             | `claim:agent-authority:orchestration-nonauthority`                                         | Does not implement an external authority provider.                                              |
| `source:local:execution-provenance` | owner-document   | [Execution Provenance Governance](../../agent-loop/observation/execution-supervision/execution-provenance-governance.md)                                                                           | current branch revision             | `claim:agent-authority:orchestration-nonauthority`                                         | Provenance identifies execution, not semantic truth.                                            |
| `source:local:engineering-model`    | owner-document   | [Engineering Operating Model](../../../docs/architecture/engineering-operating-model.md)                                                                                     | current branch revision             | `claim:agent-authority:risk-owner-separate`                                                | Decision support only; no runtime or acceptance authority.                                      |
| `source:local:agent-composition`    | owner-document   | [Agent Composition Governance](../../agents/spec/agent-composition-governance.md)                                                                                 | current branch revision             | `claim:agent-authority:bounded-delegation`                                                 | Provider-neutral composition; live identities and delegation receipts remain runtime evidence.  |

## Project Operating Model

```text
external authority policy owner
  -> exact policy/delegation digest
  -> independent knowledge verifier
  -> eligibility issuer
  -> distinct safety and architecture reviewers
  -> bounded governance delegate or human decision gate
  -> separately selected activation plan
```

The Orchestrator owns Task/Dispatch routing, receipt collection, exact-binding
checks and successor-gate closure. It must not author missing receipts, infer
eligibility from `worker_done`, or expand a delegation envelope.

For Phase 5 and Phase 6, use the following non-substitutable sequence:

1. freeze the exact candidate, policy set, evidence bundle and assessment plan;
2. independently verify the knowledge/source package for that exact subject;
3. have an externally authorized eligibility issuer evaluate each reviewer and
   lens before either review begins;
4. run safety and architecture assessments independently and retain both
   findings and limitations;
5. reconcile the two packets without turning reviewer consensus into risk
   acceptance;
6. present the exact reconciled bundle to the governance owner, who may accept,
   reject or defer only within a current authority envelope.

The assessment plan is part of the evaluated evidence. It names the objective,
method, sample or fixture set, required observations, decision vocabulary,
stop conditions and invalidation triggers. Evidence should be sufficient for a
separate consumer to reproduce the deterministic checks and understand which
claims remain judgmental or externally asserted.

## Phase 5 And Phase 6 Evidence Matrix

| Decision               | Required input                                                                                                      | Decision owner                                 | Hard invalidation                                                               | Output effect                             |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------- | ----------------------------------------- |
| knowledge verification | exact content/source/policy/candidate digests and claim coverage                                                    | independent knowledge verifier                 | author/self-verification, mutation, unknown material correlation, subject drift | evidence only                             |
| reviewer eligibility   | external issuer policy, competence and relationship evidence per reviewer/lens                                      | eligibility issuer                             | self-issuance, stale authority, missing competence, conflict/disqualifier       | assignment admission only                 |
| safety review          | accepted safety eligibility plus false-negative, recovery, authority and misuse evidence                            | safety reviewer                                | candidate mutation, missing hard-gate evidence, stale eligibility               | recommendation only                       |
| architecture review    | accepted architecture eligibility plus boundary, completeness, overflow, maintainability and observability evidence | architecture reviewer                          | candidate mutation, missing hard-gate evidence, stale eligibility               | recommendation only                       |
| Phase 5 reconciliation | both exact-subject reviews and retained limitations                                                                 | integration owner                              | lens missing/reused, revise/reject, drift, unsettled worker                     | `ready_for_governance_acceptance` at most |
| governance acceptance  | accepted Phase 5 bundle, authority source, residual risk and bounded envelope                                       | governance owner or explicitly delegated agent | stale/unknown authority, self-approval, insufficient envelope, expired evidence | permission evidence only                  |

Neither the matrix nor an Orca decision gate grants authority. The gate records
that the selected authority owner made a decision and blocks successors until
that decision is present; it cannot resolve the decision on the owner's behalf.

## Authority And Storage Boundary

| Surface                   | Allowed content                                                                                        | Prohibited content                                                              |
| ------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| `artifacts/agents/**`     | reusable profiles, policies, output contracts, non-authority and escalation rules                      | live agent ids, current Tasks, replayable approvals, credentials                |
| `docs/human-resources/**` | durable people/team stewardship and owner source                                                       | current run assignment or ephemeral reviewer selection                          |
| `.collab/memory/**`       | live assignment, Task/Dispatch, claims, gate state, current authority projection                       | portable authority roots or peer-memory merging                                 |
| `.collab/artifacts/**`    | sanitized immutable verification, eligibility, review, delegation and governance receipts              | must not contain mutable state, prompt bodies, private reasoning or credentials |
| protected external system | organization/team identity, owner policy, protected review/ruleset and optional workload trust bundles | candidate-controlled self-authorization                                         |

## Minimum Agent Admission

Before dispatch, bind each assurance agent to an exact profile, candidate,
authority policy, output contract, execution identity and invalidation set.
Knowledge verifier and reviewers must have read-only source authority and a
separate artifact output path. The issuer cannot issue its own eligibility or
review the candidate. Safety and architecture reviewers are distinct. A
governance delegate requires an external delegator and cannot approve an
envelope above the delegation maximum.

## Recommended Independence Levels

| Level | Evidence                                                                  | Disposition                                     |
| ----- | ------------------------------------------------------------------------- | ----------------------------------------------- |
| L0    | same session or candidate author                                          | not independent                                 |
| L1    | separate session, task-local context and read-only candidate              | report-only PoC; disclose shared correlations   |
| L2    | distinct model/provider or harness plus exact relation/correlation record | promotion candidate with governance limitations |
| L3    | separate team or qualified human under an external authority source       | high-risk review candidate                      |

Agent count is not a level. Shared model, prompt, sources, harness or dataset
must remain visible and cannot be compensated by more reviewers.

## Delegated Governance Envelope

The first automatic candidate is bounded to:

- enforcement: `report_only`;
- exposure: `shadow`;
- failure mode: `fail_open`;
- external/source effect: `none`;
- expiry: exact candidate, policy or delegation change;
- escalation: any stronger profile, exception, false negative or authority
  ambiguity.

An agent without a current external delegation may prepare a decision packet
but cannot return an accepted governance decision.

## Failure And Evaluation Model

Non-compensatory failures include self-verification, self-issuance, candidate
mutation by a reviewer, reviewer reuse across required lenses, stale or unknown
authority, undisclosed material correlation, delegation/policy mismatch,
stronger requested profile and `worker_done` treated as acceptance.

Evaluate unauthorized-acceptance false negatives, self-issuance and stale
receipt detection, normal-flow false positives, human escalation rate,
authority-policy drift recovery and receipt replay handling. Safety goals are
zero false negatives for self-authorization, stale exact-binding and envelope
expansion fixtures.

## Verification Record

- Decision: `revise`
- Verified by: `unassigned independent verifier`
- Method: `primary-source comparison and local architecture analysis by author`
- Residual uncertainty: `no cryptographic runtime identity or external governance delegation has been selected for this repository`

## Relationships

- `knowledge:governance:independent-assurance-control-activation`
- `knowledge:operation:evidence-cross-validation`
- [Assurance Agent Governance Structure](../../agents/assurance/assurance-agent-governance-structure.md)
- [Assurance Agent Authority Contract](../../agent-loop/assessment/engineering-gate/assurance-agent-authority/contract.md)
- [Agent Composition Binding Contract](../../agents/spec/agent-composition-binding-contract.md)

## Retrieval Cues

`agent authority`, `knowledge verifier`, `reviewer eligibility`, `eligibility issuer`,
`governance delegate`, `orchestrator authority`, `worker_done`, `risk acceptance`,
`SPIFFE`, `OPA policy`, `SLSA VSA`, `CODEOWNERS`

## Unknowns And Conflicts

The repository has not selected an external eligibility-policy owner,
cryptographic workload-identity authority or governance delegator. Distinct
agents may still share model, prompt, sources, harness or dataset, so declared
separation is not sufficient evidence of effective independence. NIST guidance
also leaves the required degree of independence to the adopting organization.
The current request authorizes preparation and execution of the assessment
workflow, but it is not an exact-candidate residual-risk decision made after
review evidence exists. Phase 6 must therefore retain a pending governance
decision until the named authority owner decides on that exact bundle.

## Invalidation And Refresh

Refresh this page when the agent authority map, composition contract, Orca
lifecycle semantics, identity provider, reviewer qualification policy,
governance delegation, GitHub review protections, SLSA VSA or SPIFFE trust
model changes. Candidate, policy, evidence-bundle or delegation drift
invalidates a runtime receipt even when this reusable page remains current.

## Non-Authority Boundary

This page does not appoint an issuer or reviewer, verify a knowledge package,
accept a safety or architecture review, advance a phase, accept residual risk,
activate a control, mutate provider state or grant an Orca worker authority.

## Change History

- 2026-08-16: Added SP 800-53A assessment-planning and in-toto
  statement/envelope guidance, plus the non-substitutable Phase 5/6 evidence
  matrix and exact-bundle governance boundary.
- 2026-08-16: Added the source-backed agent assurance authority and bounded
  delegation model as a draft awaiting independent knowledge verification.
