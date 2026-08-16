# Independent Assurance And Control Activation

## Knowledge Identity

- Knowledge ID: `knowledge:governance:independent-assurance-control-activation`
- Knowledge type: `procedure`
- Status: `draft`
- Scope: `digest-bound review, governance authorization and progressive control activation for loop operations`
- Owners: `architecture governance, independent assurance and operation owners`
- Tags: `independent-review, acceptance, governance, authorization, attestation, control-strength, activation, rollback`
- Last reviewed: `2026-08-16`
- Review cadence: `90 days or on assurance, authority, evidence, activation or provider-policy change`
- Content revision: `initial source-backed draft 2026-08-16`

## Summary

Independent reviewer eligibility, independent acceptance, governance risk
acceptance and runtime activation answer different questions and require
separate evidence. A reviewer count, role label, signature, test pass or agent
agreement cannot substitute for relation-based independence. A governance
decision bounds permitted use but does not prove that a control was installed
or became operational. Progressive activation must keep enforcement, evidence
exposure and failure behavior independent and reconcile desired state with
observed state.

## Scope And Applicability

Use this procedure when a report-only loop check, graph analysis, lifecycle
hook, policy or generated control is considered for warning or blocking use. It
applies to human and AI-assisted reviews. It does not appoint people, create
organization authority, establish legal compliance or authorize a provider
effect.

Run-specific identities, decisions, observations and receipts belong in
`.collab/artifacts/<work>/<run>/**`. Mutable assignments, current provider
handles and retry state belong in `.collab/memory/**`. This page retains only
sanitized reusable claims and procedures.

## Knowledge Claims

| Claim ID                                           | Kind           | Statement                                                                                                                                                                                                   | Confidence | Source refs                                                                                             |
| -------------------------------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------- |
| `claim:assurance:separate-duties`                  | fact           | Separation of duties reduces abuse and conflict risk by separating duties and supporting access authorizations; assessment independence must be selected at a level appropriate to risk.                    | high       | `source:nist:sp800-53`, `source:nist:ai-rmf`                                                            |
| `claim:assurance:relation-not-label`               | inference      | Reviewer independence is a relationship across authorship, mutation, authority, interest, organization, evidence, model, prompt, harness and data; a self-declared label or reviewer count is insufficient. | high       | `source:nist:sp800-53`, `source:nist:ai-rmf`, `source:local:knowledge-policy`                           |
| `claim:assurance:digest-bound-verification`        | fact/inference | Verification must bind the actual subject digest, applied policy and input attestations; integrity metadata makes evidence traceable but does not prove semantic correctness or reviewer competence.        | high       | `source:slsa:artifact-verification`, `source:slsa:vsa`                                                  |
| `claim:assurance:stale-review-invalidation`        | fact/inference | A candidate change after review invalidates exact-candidate acceptance unless a governing policy explicitly revalidates the new subject; stale-review dismissal is a practical provider control.            | high       | `source:github:protected-branches`, `source:slsa:artifact-verification`                                 |
| `claim:assurance:risk-acceptance-separate`         | fact/inference | Governance authorization is an accountable owner's explicit acceptance of bounded residual risk based on an evidence package; technical review success does not create that authority.                      | high       | `source:nist:sp800-37`, `source:local:engineering-model`                                                |
| `claim:activation:orthogonal-control-profile`      | inference      | Enforcement action, evidence exposure and failure behavior are independent dimensions; combining report-only, shadow and hard-gate states into one scalar hides materially different risk.                  | high       | `source:kubernetes:validating-admission`, `source:google:sre-canary`, `source:local:governance-fitness` |
| `claim:activation:intended-operational-separation` | fact/inference | Approved or intended configuration can differ from operational state; activation completion requires an observed-state receipt and cannot be inferred from a decision or installation request.              | high       | `source:ietf:rfc8342`, `source:local:runtime-artifact-governance`                                       |
| `claim:activation:confirmed-rollback`              | fact/inference | Candidate validation, time-bounded confirmed application and automatic rollback reduce the impact of an unsafe control change; shared-state rollback still requires locking or conflict reconciliation.     | high       | `source:ietf:rfc6241`, `source:google:sre-canary`                                                       |

## Sources And Provenance

| Source ID                                  | Authority        | Locator                                                                                                                                                                            | Revision or observation                                 | Supports                                                                                 | Limitations                                                                                        |
| ------------------------------------------ | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `source:nist:sp800-53`                     | primary-external | [NIST SP 800-53 Rev. 5.1](https://csrc.nist.gov/CSRC/media/Projects/risk-management/800-53%20Downloads/800-53r5/SP_800-53_v5_1-derived-OSCAL.pdf)                                  | AC-5 and CA-2, observed 2026-08-16                      | `claim:assurance:separate-duties`, `claim:assurance:relation-not-label`                  | Security/privacy control catalog; local software assurance roles require project interpretation.   |
| `source:nist:ai-rmf`                       | primary-external | [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)                                                                                                        | Govern role and independent-review guidance, 2026-08-16 | `claim:assurance:separate-duties`, `claim:assurance:relation-not-label`                  | Voluntary framework; it does not define this repository's reviewer-eligibility schema.             |
| `source:slsa:artifact-verification`        | primary-external | [SLSA Build artifact verification](https://slsa.dev/spec/v1.2/verifying-artifacts)                                                                                                 | SLSA v1.2, observed 2026-08-16                          | `claim:assurance:digest-bound-verification`, `claim:assurance:stale-review-invalidation` | Supply-chain provenance verifies expectations and integrity, not semantic acceptance.              |
| `source:slsa:vsa`                          | primary-external | [SLSA Verification Summary Attestation](https://slsa.dev/spec/v1.2/verification_summary)                                                                                           | SLSA v1.2, observed 2026-08-16                          | `claim:assurance:digest-bound-verification`                                              | A trusted verifier remains a root-of-trust decision outside the attestation format.                |
| `source:github:protected-branches`         | primary-external | [GitHub protected branch reviews](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) | GitHub Docs, observed 2026-08-16                        | `claim:assurance:stale-review-invalidation`                                              | Provider review rules do not prove organization, epistemic or AI-model independence.               |
| `source:nist:sp800-37`                     | primary-external | [NIST SP 800-37 Rev. 2](https://csrc.nist.gov/pubs/sp/800/37/r2/final)                                                                                                             | RMF authorization guidance, observed 2026-08-16         | `claim:assurance:risk-acceptance-separate`                                               | Federal security/privacy risk model; local owner scope and risk vocabulary remain project-owned.   |
| `source:kubernetes:validating-admission`   | primary-external | [Kubernetes ValidatingAdmissionPolicy](https://kubernetes.io/docs/reference/access-authn-authz/validating-admission-policy/)                                                       | Audit, Warn and Deny actions, observed 2026-08-16       | `claim:activation:orthogonal-control-profile`                                            | Kubernetes admission semantics are an analogy, not the local loop runtime or authority source.     |
| `source:google:sre-canary`                 | primary-external | [Google SRE Workbook: Canarying Releases](https://sre.google/workbook/canarying-releases/)                                                                                         | Canary and progressive rollout guidance, 2026-08-16     | `claim:activation:orthogonal-control-profile`, `claim:activation:confirmed-rollback`     | Service rollout practice; control-policy evaluation still needs local metrics and risk thresholds. |
| `source:ietf:rfc8342`                      | primary-external | [RFC 8342 Network Management Datastore Architecture](https://www.rfc-editor.org/info/rfc8342/)                                                                                     | Proposed Standard, observed 2026-08-16                  | `claim:activation:intended-operational-separation`                                       | Network configuration model; local control-state adapters must define equivalent receipts.         |
| `source:ietf:rfc6241`                      | primary-external | [RFC 6241 NETCONF](https://www.rfc-editor.org/info/rfc6241/)                                                                                                                       | Standards Track, observed 2026-08-16                    | `claim:activation:confirmed-rollback`                                                    | Confirmed commit is device/session scoped and does not solve cross-worktree semantic conflicts.    |
| `source:local:knowledge-policy`            | owner-document   | [Knowledge Repository Policy](knowledge-repository-policy.md)                                                                                                                      | current branch revision                                 | `claim:assurance:relation-not-label`                                                     | Defines publication and non-authority boundaries, not reviewer appointment.                        |
| `source:local:engineering-model`           | owner-document   | [Engineering Operating Model](../../../docs/architecture/engineering-operating-model.md)                                                                                           | current branch revision                                 | `claim:assurance:risk-acceptance-separate`                                               | Decision support only; no acceptance or runtime authority.                                         |
| `source:local:governance-fitness`          | owner-document   | [Governance Fitness Management](../../loop-architecture/core/governance-fitness-management.md)                                                                                     | current branch revision                                 | `claim:activation:orthogonal-control-profile`                                            | Defines local lifecycle vocabulary; actual promotion still needs named authority and evidence.     |
| `source:local:runtime-artifact-governance` | owner-document   | [Runtime Artifact Governance](../../loop-architecture/core/runtime-artifact-governance.md)                                                                                         | current branch revision                                 | `claim:activation:intended-operational-separation`                                       | Defines evidence placement and non-authority; provider activation remains outside the artifact.    |

## Verification Record

- Decision: `revise`
- Verified by: `implementation-owner source review; independent knowledge review pending`
- Method: `primary-source comparison, local authority-boundary review, negative-case derivation`
- Residual uncertainty: `organization reviewer pool, governance authority registry, live activation adapter and production evidence remain unavailable`

The page is usable as draft decision support. It must not be marked `current`
or used as independent acceptance until a distinct knowledge reviewer validates
the claims, applicability and source interpretations.

## Assurance Model

### Reviewer eligibility

Evaluate eligibility before accepting a review. Do not derive it from the
reviewer's conclusion.

Hard disqualifiers are:

- reviewer authored the candidate or mutated it after candidate freeze;
- reviewer is the implementation owner or grants their own eligibility;
- candidate, policy or evidence-bundle digest is absent or stale;
- conflict of interest is unresolved;
- a material model, prompt, source, harness or dataset correlation is unknown;
- the reviewer lacks the required lens or current authority source.

Non-disqualifying correlations remain visible. Two AI reviewers using the same
model, instructions, evidence corpus and test oracle are correlated review
instances, not two independent evidence families.

### Independent acceptance

Bind each review to:

- candidate commit and tree;
- policy and evidence-bundle digests;
- reviewer-eligibility evidence;
- review lens and criteria results;
- findings, limitations and unknowns;
- decision, expiry and invalidation triggers.

Safety, architecture and operations lenses are not interchangeable. A risk
tier selects the required lenses before results are known.

### Governance authorization

Bind the decision to a named accountable owner, current external authority
source, candidate and accepted reviews, residual risk, maximum permitted control
profile, scope, expiry, review triggers, rollback triggers and waiver rules.
The implementation owner may request a decision but cannot self-grant reviewer
eligibility, risk acceptance or effect authority.

### Control profile and activation

Represent at least three dimensions:

| Dimension   | Ordered or bounded values                                           | Meaning                                                   |
| ----------- | ------------------------------------------------------------------- | --------------------------------------------------------- |
| enforcement | `report_only`, `warning`, `strict_local_gate`, `hard_workflow_gate` | consequence of a failed evaluation                        |
| exposure    | `synthetic`, `historical_replay`, `shadow`, `canary`, `full`        | portion and realism of inputs receiving the control       |
| failure     | `fail_open`, `defer_to_human`, `fail_closed`                        | behavior when the control or required evidence is unknown |

Governance accepts a maximum profile. A separate operator requests desired
state. An adapter reports installed state, and an observer reports effective
state. Activation converges only when those states match the same candidate,
policy, scope and adapter revision within the allowed bounds.

## Evaluation And Promotion Gates

Hard non-compensable findings include:

- a known conflict or false-completion false negative;
- unknown required edge or label represented as empty/complete;
- stale subject, policy, evidence or authority binding;
- reviewer or governance self-approval;
- failed required recovery scenario;
- installed/observed control stronger than governance permits;
- hard gate without a tested containment and rollback route.

Advisory measures include false-positive rate, evaluation latency, review lead
time, warning volume, operator override rate and utilization. They help tune a
safe control but cannot compensate for a hard finding.

Record the following separately:

- assurance effectiveness: defect escape, newly found risk, stale-review and
  correlated-review rates;
- governance quality: missing owner, expired decision, waiver aging and
  unbounded residual-risk rates;
- activation quality: desired/observed drift, unknown rate, block rate,
  rollback success/time and control-caused unavailability.

## Runtime Artifact Projection

A run-specific bundle should separate:

```text
.collab/artifacts/<work>/<run>/
  candidate/subject.json
  evidence/validation-summary.json
  reviews/reviewer-eligibility.json
  reviews/<lens>-review.json
  governance/decision-request.json
  governance/decision-receipt.json
  activation/activation-plan.json
  activation/effective-state.json
  activation/rollback-receipt.json
```

Bundle existence grants no authority. A settled bundle is immutable; correction
uses a successor revision and preserves supersession evidence.

## Tradeoffs And Countermeasures

| Tradeoff                                         | Risk                                              | Countermeasure                                                                                   |
| ------------------------------------------------ | ------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| stronger independence versus delivery latency    | scarce reviewers become a global bottleneck       | risk-tiered lenses, bounded queues, reviewer rotation and explicit lower-strength retention      |
| attestations versus false confidence             | signed but incorrect or correlated evidence       | verify subject/policy/input digests and retain semantic review plus root-of-trust limitations    |
| hard gates versus availability                   | false positives or checker outage stop valid work | report-only/shadow first, measured canary, explicit failure mode and automatic containment       |
| immutable evidence versus privacy/retention cost | excessive sensitive or stale runtime data in Git  | sanitized opaque refs, retention policy, no transcripts/provider payloads and successor receipts |
| rollback versus concurrent intervening work      | rollback removes unrelated accepted changes       | scope-bound state, locking/conflict reconciliation, granular disable and verified fix-forward    |

## Relationships

- `knowledge:governance:repository-policy`
- `knowledge:operation:evidence-cross-validation`
- `knowledge:operation:work-coordination-promotion-readiness`
- [Assurance And Control Transition Contract](../../loop-architecture/package/assurance-control-transition-contract/README.md)
- [Work Coordination Promotion Readiness Contract](../../loop-architecture/package/work-coordination-promotion-readiness-contract.md)
- [Runtime Artifact Bundle Contract](../../loop-architecture/package/runtime-artifact-bundle-contract/README.md)

## Retrieval Cues

`independent acceptance`, `reviewer independence`, `reviewer eligibility`,
`self review`, `correlated AI reviewer`, `governance owner`, `risk acceptance`,
`control strength`, `shadow`, `hard gate`, `activation`, `desired state`,
`operational state`, `rollback`, `attestation`, `candidate digest`.

## Unknowns And Conflicts

- The repository has no evidenced organization-wide independent reviewer pool
  or reviewer-eligibility authority registry for this candidate.
- A deterministic checker can validate declared relationships and bindings but
  cannot prove the truth of a conflict-of-interest statement, human competence
  or organizational independence.
- Statistical evidence requirements for shadow and canary promotion still need
  risk-tier-specific windows and sample-size decisions.
- No live provider collector or control-activation adapter is selected by this
  knowledge page.
- Provider branch rules can enforce review mechanics but do not establish
  epistemic independence or governance authority by themselves.

## Invalidation And Refresh

Refresh on changes to NIST control/RMF guidance, SLSA attestation formats,
GitHub review rules, Kubernetes admission actions, IETF configuration models,
local authority roles, evidence retention, reviewer policy, control-profile
vocabulary or activation adapters. A changed candidate, policy, evidence bundle
or authority source invalidates affected run-specific decisions immediately.

## Non-Authority Boundary

This page does not appoint a reviewer or governance owner, accept a candidate,
approve risk, activate a control, change a provider setting, dispatch work,
waive a finding or prove compliance. It supplies draft source-backed decision
and artifact-design guidance only.

## Change History

- 2026-08-16: Added the initial draft separating reviewer eligibility,
  independent acceptance, governance authorization and control activation.
