# Managed-Record And Inclusive Self-Pilot Operation

## Purpose

This report-only procedure turns one selected `single_user_self_pilot` design
into five separately evidenced stages: managed-record specification, distinct
custody verification, collection-owner authorization, actual participant
response, and descriptive single-user analysis plus settlement. It is reusable
for any engineering user. It does not provision storage, fabricate a response,
make a population claim, or create runtime, provider, hard-gate, source, Git,
review, acceptance, or publication authority.

## Universal-Use Boundary

Universal use means that the mechanism accepts any pseudonymous participant
reference and provides an accessible, correctable, participant-controlled
route. It does not mean the questionnaire is already valid for every language,
ability, experience level, culture, organization, or task.

Apply these non-compensatory gates before a session:

| Gate                    | Pass condition                                                                                                                                           |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| understandable purpose  | purpose, data, duration, risks, rights and claim ceiling are stated in the participant's selected language and confirmed by open-ended teach-back        |
| accessibility           | perceivable, operable, understandable and robust presentation route is declared; an accommodation request can pause or replace the route without penalty |
| participant control     | consent, correction, abstention, withdrawal and deletion routes are available throughout the validity window                                             |
| neutral personalization | unknown literacy, accessibility or preference facts stay `not_assessed`; identity, inactivity or job labels are not converted into traits                |
| measurement fidelity    | wording, scale, task, oracle and response meaning remain equivalent across presentation routes, or results stay route-specific                           |
| data minimization       | every allowed field is necessary for a named purpose and has one disposition, steward, access boundary and expiry                                        |
| custody                 | a private managed system, policy, custodian, audit path, rights path, retention and incident route are verified without reading payload                  |
| exact authorization     | owner, basis, decision time, expiry, exact cohort and data-item allowlists are digest-bound                                                              |

`fail` or `unknown` on a hard gate stops collection. Convenience, a preference
weight, a clearer interface, or a higher criterion score cannot compensate.

## Managed-Record Environment Profile

The portable profile describes controls without publishing a concrete private
locator or credentials:

- environment class and opaque system identifier;
- configuration/provisioning state and named custodian;
- policy version and digest;
- least-privilege access roles and authorization expiry;
- access/change/deletion audit-event policy;
- confidentiality, integrity, backup and recovery control references;
- item-specific retention trigger, maximum duration and review point;
- correction, withdrawal, deletion, incident and lineage routes; and
- repository boundary: raw response, local locator and replayable authority
  material are never tracked.

For a local private filesystem implementation, the concrete root stays in an
untracked participant-controlled configuration. The tracked record stores only
the opaque system ref, policy digest, control refs and verification receipt.
Specification is not provisioning, and provisioning is not verified custody.

The default lifecycle policy for a low-risk report-only self-pilot is:

| Record class                                | Default maximum                                         | Earlier deletion trigger                                                  |
| ------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------- |
| raw rubric response and task observation    | 30 days after collection closes                         | withdrawal, invalidation, purpose end, or successful minimized derivation |
| consent, authorization and custody metadata | 90 days after settlement                                | applicable policy or participant right requiring earlier deletion         |
| ephemeral transformation material           | 24 hours after creation                                 | session end, cancellation, failure, or withdrawal                         |
| disclosure-reviewed descriptive result      | review every 90 days while the candidate remains active | supersession, correction, withdrawal, invalidation, or purpose end        |

These are project defaults, not a legal retention rule. An applicable legal or
organizational requirement may shorten or lengthen a period only through a
named policy owner and recorded basis. `keep forever` and an absent review date
are invalid.

## Distinct Custody Verification

The custody assertion author or custodian supplies metadata. A different
assigned verifier checks exact binding, system and custodian identity, policy
integrity, least privilege, audit, retention, deletion, participant rights,
incident handling, lineage and repository boundary. The verifier discloses the
relationship and conflicts and must not inspect response payload.

The formal verifier input binds the exact plan and canonical run bytes, the
operation and policy digests, and the preceding collection-readiness finding
ref/digest. A matching label or run identifier without byte binding is
insufficient.

A reusable agent profile may perform deterministic metadata validation, but a
second agent label alone does not prove external truth or organizational
independence. The result is `pending`, `passed`, `passed_with_limitations`, or
`failed`; every hard check must be `pass` before collection authorization.

## Collection Authorization

The collection owner records a decision separate from consent and custody:

- owner and authority-basis references;
- exact plan, run, study and custody-verification binding;
- decision time and `validUntil`;
- exact permitted cohort and non-prohibited data-item refs;
- purpose, task, claim ceiling and retained limitations; and
- drift, expiry, revocation and withdrawal invalidation events.

An authorization candidate may pre-populate proposed allowlists. Only the
owner's digest-bound receipt changes the canonical run to
`authorized_not_started`.

## Participant Session

The facilitator presents the bounded questionnaire in the participant's
selected route. It records actual responses in the managed system and stores
only an opaque ref and digest in tracked artifacts. The facilitator must not
answer, infer, improve, translate semantically, or backfill a response.

Use open-ended teach-back for purpose, data use, voluntary participation,
withdrawal and claim limits. A yes/no consent box alone is not evidence of
understanding. Permit `unknown`, `tie`, `abstain`, correction, pause and stop.
Keep task order, candidate order and response time only when they are declared
data items needed by the measurement contract.

## Analysis And Settlement

Analyze only after the actual-response ref, task/oracle binding, missingness,
correction and withdrawal state are complete. The result must retain:

- `participantCount: 1` separately from repeated observation count;
- exact user, task, purpose, impact, route, plan and candidate revision;
- criterion vector and hard-gate results without a compensating total;
- preference weights as a joint uncertain simplex region, not personal truth;
- order, trend, carryover, abstention and missingness limitations;
- outcome attribution separated from self-report; and
- `claimCeiling: descriptive_single_user`, no cross-user transport.

Settlement requires zero unresolved rights requests, deletion of ephemeral
material, an explicit retain/delete decision per managed class, recomputation
or withdrawal of affected derivatives, and a disclosure/re-identification
decision before any tracked result. A settled self-pilot still provides no
independent-review, provider, runtime, hard-gate safety, or population-validity
evidence.

## Cross-User Upgrade Rule

Do not compare rubric scores across users or presentation modes merely because
the same item identifiers were used. First define the target population and
test content/construct equivalence, response-process equivalence, accessibility
route effects and differential item/test functioning with adequate data. Until
then, retain route-specific and within-user descriptions. Universal mechanism
availability and population validation remain different claims.
