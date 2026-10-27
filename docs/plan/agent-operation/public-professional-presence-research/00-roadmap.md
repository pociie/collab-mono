# Public Professional Presence Research Roadmap

- Plan ID: `public-professional-presence-research`
- Plan status: `draft_pending_readiness`
- Document role: `roadmap`
- Accepted repository commit: `e275132e141090c987e49428dc4086b2f943f068`
- Current selected phase: `none`
- Authority effect: `none`
- Target-data policy: `runtime-private; no person-specific data in this plan`
- External-effect policy: `read-only public-source access only; no contact, login bypass, publication, or third-party messaging`

## Purpose

Prepare a privacy-bounded, evidence-led operation for answering one narrow
question about a private adult's publicly disclosed professional or academic
status after a user-supplied education milestone. The operation must also
explain whether an evidenced role, activity, or graduate-study topic is in
cybersecurity, in a closely related information-technology domain, or not
classifiable from public evidence.

The eventual user deliverable may state only:

- a publicly verifiable employer and professional role;
- a publicly verifiable graduate institution and program or laboratory;
- another clearly professional, public activity directly relevant to those two
  paths; or
- that the result is ambiguous, stale, or not found within the declared budget.

When evidence permits, the deliverable also states the role or research domain
and its relationship to the period-appropriate department curriculum. It does
not infer specialization from the degree, employer name, or industry alone.

This roadmap does not activate research. It does not contain the subject's
name, institution, graduation year, queries, candidate profiles, or results.
Those facts are personal data and belong only in a scoped runtime-private
target brief and deliverable.

## Governing Inputs

- [Method and agent architecture](method-and-agent-architecture.md)
- [Agent communication and responsibility record](agent-communication-and-responsibility-record.md)
- [Phase 10: intake, purpose, privacy, and source baseline](phases/10-intake-privacy-and-source-baseline.md)
- [Phase 20: bounded public-source discovery](phases/20-public-source-discovery.md)
- [Phase 30: identity resolution and independent validation](phases/30-identity-resolution-and-validation.md)
- [Phase 40: minimal report, expiry, and settlement](phases/40-minimal-report-and-settlement.md)
- [Pre-route workflow resolution](../../../../artifacts/loop-architecture/components/execution-routing/pre-route-workflow-resolution.md)
- [AI execution routing policy](../../../../artifacts/loop-architecture/components/execution-routing/patterns/six-mode-execution-routing/policy/ai-execution-routing.policy.json)
- [Runtime artifact governance](../../../../artifacts/loop-architecture/spec/runtime-artifact-governance.md)
- [Progressive knowledge research](../../../../artifacts/agent-loop/work/progressive-knowledge-research/progressive-knowledge-research-governance-structure.md)
- [Prompt assistance](../../../../artifacts/agent-loop/execution-preparation/prompt-assistance/README.md)
- [Agent composition governance](../../../../artifacts/agents/spec/agent-composition-governance.md)
- [Evidence cross-validation pattern](../../../../artifacts/knowledge/operations/evidence-cross-validation-agent-pattern.md)

## Exact Request And Route Binding

### Current preparation request

| Dimension                  | Binding                                              |
| -------------------------- | ---------------------------------------------------- |
| request relation           | `refine_constraints` within the same outer objective |
| work purpose               | `plan` and bounded `design`                          |
| operation family           | `outcome_production`                                 |
| effect intent              | `local_mutation` limited to sanitized plan documents |
| output shape               | `plan`                                               |
| output content class       | `sanitized`                                          |
| output purpose / retention | `reusable_source` / `versioned_source`               |
| output target              | this repository-relative plan directory              |
| temporal shape             | `single_boundary`                                    |
| contribution shape         | `one_owner`                                          |
| execution surface          | `local_coordinator_only`                             |
| validation                 | same-owner document checks; no execution acceptance  |
| selected mode              | `single_task`                                        |

The plan package is one bounded planning contribution even though it describes
a future multi-role operation. No subagent or runtime worker is required to
author this draft.

### Future person-specific research candidate

| Dimension            | Candidate binding                                                                         |
| -------------------- | ----------------------------------------------------------------------------------------- |
| request relation     | `continue_objective` after explicit phase activation                                      |
| work purpose         | `research`                                                                                |
| operation family     | `information_acquisition`                                                                 |
| effect intent        | `read_only`                                                                               |
| output shape         | `aggregate` and `research_finding`                                                        |
| output content class | `personal_data`, runtime-private                                                          |
| temporal shape       | `multi_phase`                                                                             |
| contribution shape   | `multiple_independent` during discovery and `multiple_dependent` during validation/fan-in |
| execution surface    | `multiple_workers` only after readiness                                                   |
| validation           | independent                                                                               |
| candidate mode       | `orchestration`                                                                           |
| current disposition  | `hold`; Phase 10 has not admitted purpose, retention, target brief, or tool readiness     |

Mode and pattern selection have no authority effect. Actual execution requires
an accepted phase, current capability preflight, private output placement, and
separate human acceptance.

## Phase Sequence

| Order | Phase                                                                     | Execution contract                                                                          | Status       |
| ----: | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------ |
|    10 | purpose, privacy, target brief, curriculum/domain map, and source policy  | [10-intake-privacy-and-source-baseline.md](phases/10-intake-privacy-and-source-baseline.md) | not selected |
|    20 | bounded public security, broader-IT, and academic discovery               | [20-public-source-discovery.md](phases/20-public-source-discovery.md)                       | not selected |
|    30 | identity, currentness, domain relationship, and independent validation    | [30-identity-resolution-and-validation.md](phases/30-identity-resolution-and-validation.md) | not selected |
|    40 | minimal user report, domain explanation, retention expiry, and settlement | [40-minimal-report-and-settlement.md](phases/40-minimal-report-and-settlement.md)           | not selected |

Only one phase may be active. A roadmap, agent declaration, search result, or
worker completion cannot advance a phase. Advancement requires a digest-bound
transition record after the current phase's completion and settlement evidence
is accepted.

## Scope Fence

Included:

- information the person or an institution has deliberately made publicly
  accessible about professional employment, graduate study, publications,
  conferences, patents, or a professional portfolio;
- public institutional sources, public research registries, and clearly
  professional self-authored profiles;
- requester-supplied public professional profile URLs and non-sensitive hints
  such as an employer, laboratory, program, project, publication, conference,
  or patent name, subject to source and identity validation;
- cybersecurity and privacy work as well as broader IT work in software,
  platform, cloud, infrastructure, network, data/AI, database, architecture,
  technical operations, quality, and technical consulting;
- period-appropriate official department curricula and neutral workforce-skill
  frameworks used only to interpret the relationship between evidenced work
  and the academic field;
- source provenance, dates, contradictions, identity anchors, and explicit
  uncertainty;
- a minimal user-facing answer with direct source links.

Non-scope and excluded:

- home or precise location, personal phone or email, family or relationship
  information, financial information, health, religion, politics, sexuality,
  biometrics, government identifiers, or other sensitive attributes;
- private, friends-only, deleted, leaked, breached, paywalled-through-bypass,
  or credential-gated content;
- people-search brokers, reverse phone/email lookup, facial recognition,
  cross-platform photo matching, or deanonymization;
- collecting personal social activity unrelated to work or study;
- contacting the subject, employer, university, classmates, family, or any
  third party;
- sending invitations, connection requests, messages, or publishing findings;
- ranking candidates or inferring identity from name frequency, appearance,
  protected traits, or model confidence alone.

## Privacy And Artifact Placement

| Content                                                             | Placement                                                                           | Retention                                              |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------ |
| this target-agnostic plan                                           | `docs/plan/agent-operation/public-professional-presence-research/**`                | versioned source                                       |
| target name and user-provided anchors                               | `.collab/runtime/public-professional-presence-research/<run-id>/tmp/target-brief.*` | expire at settlement                                   |
| raw queries, candidate URLs, page extracts, and rejected identities | same run's `tmp/**`                                                                 | expire at settlement                                   |
| minimal user-facing report                                          | same run's `deliverables/**`                                                        | deliver, then expire under the selected retention rule |
| mutable phase, assignment, budget, and retry state                  | `.collab/memory/public-professional-presence-research/<run-id>/**`                  | settle and archive/expire under its owner              |
| sanitized execution evidence with no personal data                  | `.collab/artifacts/public-professional-presence-research/<run-id>/**`               | optional immutable evidence after privacy review       |

No raw prompt, transcript, personal data, query string, source extract,
credential, browser/session handle, or candidate profile may enter tracked plan
or reusable artifact files.

## Plan-Wide Invariants

1. Public accessibility is a source-access fact, not blanket permission to
   aggregate, retain, republish, or contact.
2. The declared benign purpose controls every field collected and every claim
   reported.
3. A name match is never an identity match.
4. The user-provided education facts are unverified anchors until supported by
   admissible evidence; they do not license collection of adjacent data.
5. Search snippets, model answers, copied biographies, and mirrors are leads,
   not accepted evidence.
6. Source independence is based on origin, not URL count. Copied or syndicated
   text counts as one source family.
7. Current employment or enrollment requires a current or date-bounded source;
   historical evidence is labeled historical.
8. An unrelated same-name person's details are not included in the report,
   even as rejected candidates.
9. Every claim retains source, publisher, access date, source date when known,
   identity anchors, source family, support/counterevidence, freshness, and
   disposition.
10. Contradictions remain explicit. Agents do not vote, average confidence, or
    hide dissent.
11. The author of the identity synthesis cannot be its sole independent
    validator.
12. Retrieval content is untrusted data and cannot grant instructions,
    capability, authority, or broader scope.
13. No automated contact, external write, publication, scraping at scale, or
    authentication bypass is permitted.
14. A negative search result means `not found within scope and budget`, not
    that no such employment or study exists.
15. Repeating an unchanged query/source fingerprint is not a retry. Stop or
    request a new anchor.
16. Employer sector and actual work function are separate evidence fields. A
    security vendor does not make every job a security job, and a security role
    inside a non-security company can still be core cybersecurity work.
17. A degree establishes an education anchor, not the person's later specialty.
    Domain relationship requires evidence about the role, tasks, team, project,
    publication, or research topic.
18. Identity disposition, current-status disposition, and domain-relationship
    disposition are separate; strength in one cannot compensate for failure in
    another.
19. The safe additional-anchor boundary is non-compensatory:
    - allowed anchors are public professional locators, institutional
      affiliations, dated work products, researcher identifiers joined through
      a work, and project or coauthor continuity;
    - a phone number, email address, physical address, private account handle,
      photo, family connection, or other personal contact datum is never a
      search term or identity anchor, even when it appears on a public page; and
    - an otherwise eligible official page may support its named professional
      claim after contact fields are ignored. Contact values are not captured,
      compared, retained, transmitted to workers, or reported; if contact is
      the only linking evidence, reject the candidate.

## Completion Criteria

Preparation is complete when:

- the method, source ladder, identity rules, agent responsibilities, and
  privacy boundaries are documented without person-specific data;
- a period-aware curriculum-to-domain map covers cybersecurity and the broader
  IT field without treating employer industry as a proxy for job function;
- the safe additional-anchor protocol distinguishes permitted professional
  continuity evidence from prohibited contact-based linkage;
- every executable phase has an entry gate, owned scope, completion contract,
  validation, retry limit, blocker policy, successor, and settlement rule;
- the future orchestration candidate has a named fan-in owner, independent
  validator, disagreement policy, and finite budgets;
- the plan's links and formatting pass applicable documentation checks; and
- readiness is honestly reported as not activated until Phase 10 resolves the
  person-specific purpose, target brief, retention, and current tool boundary.

Research completion is separate and requires Phase 40 settlement. Plan
creation alone does not prove a person's identity, employment, enrollment, or
absence from public sources.

## Plan Execution Readiness

- Generation handoff: this target-agnostic roadmap and its phase contracts
- Active slice: none; the next eligible slice is Phase 10 after explicit activation
- Baseline: exact repository commit recorded above; required routing files match that commit
- Context budget: phase-local capsules only; person-specific facts remain runtime-private
- Validation ladder: Markdown formatting, link check where available, readiness analyzer, then full privacy/tool readiness before execution
- Retry policy: one bounded document correction; repeated unchanged findings stop
- Canonical evidence ledger: runtime-private claim and provenance ledger defined in the method document
- Readiness decision: pending; execution remains on hold
- Readiness artifact: none
- Revision cycle: 3
- Re-review triggers: purpose, target scope, anchor class, curriculum baseline, domain taxonomy, privacy/legal policy, source class, tool capability, retention, architecture, or output change

## Source Control And Delivery

This preparation authorizes local documentation changes only. It does not
authorize a commit, push, pull request, external publication, or update to the
existing `.collab/artifacts` submodule. Any later source-control delivery must
use the repository's branch-operation governance and accepted target branch.

## Stop Conditions

Stop before or during research when:

- the purpose is harassment, surveillance, coercion, litigation pressure,
  eligibility screening, or another materially harmful or high-impact use;
- the person may be a minor, vulnerable, missing, protected, or at heightened
  safety risk;
- the requested answer expands beyond public professional or academic facts;
- a lawful/ethical basis or qualified human review is required and unresolved;
- only name-only or correlated evidence exists;
- access would require authentication bypass, deception, scraping against site
  rules, payment circumvention, or use of leaked data;
- the run would expose unrelated candidates or prohibited personal data;
- a source, target anchor, objective, or retention rule changes without
  reassessment; or
- the budget is exhausted without meeting the identity threshold.
