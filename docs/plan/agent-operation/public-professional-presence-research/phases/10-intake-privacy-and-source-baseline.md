# Phase 10: Intake, Privacy, And Source Baseline

- Phase ID: `public-professional-presence-research-10`
- Status: `not_selected`
- Parent roadmap: [00-roadmap.md](../00-roadmap.md)
- Primary owner: research coordinator
- Independent gate: human acceptance owner; qualified privacy/legal owner when applicable
- Authority effect: `none`

## Intent

Turn the user's request into one purpose-bound, privacy-bounded, runtime-private
research brief without beginning person-specific web research.

## Entry Gate

- the roadmap and this exact phase revision are selected;
- the requester states a benign use and intended audience;
- the subject is reasonably believed to be an adult and not in a heightened
  safety category;
- the question is limited to public professional employment or graduate study,
  including their relationship to cybersecurity and the broader IT field;
- runtime-private placement and retention are accepted; and
- current legal/privacy and read-only web capability checks are available.

If these facts are missing, the phase returns one consolidated human question
or `hold`; it does not search for more personal data to infer intent.

## Owned Scope

1. Create a private target brief containing only:
   - target name as supplied by the requester;
   - user-supplied education/discipline/time anchors, each marked `unverified`;
   - optional safe professional locators: public profile URL, employer,
     laboratory, program, project, publication, conference, patent, or award;
   - allowed claim types: `employment`, `graduate_study`, and optionally one
     explicitly requested professional-activity type;
   - intended use, audience, retention, and delivery boundary.
2. Bind the official department curriculum applicable to the supplied education
   window and keep later curriculum material as separately labeled context.
3. Produce a target-agnostic curriculum-to-domain map covering cybersecurity,
   privacy, software, data/AI, cloud/platform, infrastructure/network,
   database, architecture, technical operations, and computing research.
4. Refresh the official privacy, workforce-framework, and source-method
   references in the method document.
5. Resolve allowed and prohibited sources, current access constraints, and
   per-lane query/document budgets.
6. Produce competency questions and explicit knowledge gaps, including one
   security queue and one broader-IT queue under the shared professional budget.
7. Decide whether the future execution remains an orchestration candidate or
   should scale down to one read-only investigation owner.
8. If a phone number, email address, physical address, private handle, image, or
   family connection is supplied, exclude it from the brief and return the safe
   additional-anchor alternatives without copying the value.

## Non-Responsibilities

- no person-specific searching;
- no candidate discovery;
- no employment or enrollment conclusion;
- no direct contact or publication;
- no legal conclusion by an unqualified agent.

## Outputs

- runtime-private `target-brief/v1`;
- target-agnostic `purpose-and-privacy-gate/v1` projection;
- target-agnostic `curriculum-to-domain-map/v1` with effective dates, source
  refs, query families, and closed relationship dispositions;
- `safe-anchor-inventory/v1`, containing only allowed anchor types, source refs,
  verification state, and any `contact_identifier_rejected` category;
- source policy and budget snapshot;
- competency-question and gap model;
- phase disposition: `admitted`, `ask_human`, or `held`.

## Completion Contract

Complete only when purpose, audience, subject-risk screen, data fields,
period-appropriate curriculum baseline, domain map, source classes, budgets,
retention, tool boundary, output placement, and human gate are explicit and
mutually compatible. The target brief must contain no contact identifier or
sensitive attribute, and each optional professional locator must have an
explicit source and verification state.

## Validation Ladder

1. focused: target-brief field allowlist and prohibited-term scan;
2. privacy: purpose/minimization/retention review;
3. anchor: allowlist safe professional locators and verify that no contact
   value, hash, partial value, or comparison result entered the brief;
4. source: official references are current and accessible;
5. domain: a reviewer confirms that the map covers both security and broader IT,
   distinguishes employer sector from work function, and labels later curricula;
6. route: contribution shape, validation independence, and tool readiness are
   reassessed;
7. human: accept, narrow, or stop.

## Retry And External-Blocker Policy

- One correction is allowed for missing or inconsistent brief fields.
- An unchanged purpose, authority, privacy, or access blocker ends equivalent
  attempts.
- Access denial is not bypassed and does not activate another source class
  unless the source policy already admits it.

## Stop Or Replan If

- benign purpose or intended audience remains unclear;
- the request involves a minor, vulnerable person, surveillance, coercion,
  eligibility screening, or a legal/high-impact decision;
- the requested fields exceed the roadmap scope;
- a qualified privacy/legal decision is required but unavailable;
- target data cannot be isolated to the runtime-private boundary; or
- the applicable curriculum version or domain-map basis cannot be established;
- actual execution would require external writes or prohibited access.

## Successor

An accepted digest-bound transition may select
[Phase 20](20-public-source-discovery.md). No automatic transition is allowed.

## Settlement

Release unused tool/browser sessions, preserve only the accepted private brief
and sanitized gate result, and record any held condition plus its exact wake
condition.
