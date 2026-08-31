# AI Data Literacy And Representative Cohort Data Governance

## Knowledge Identity

- Knowledge ID: `knowledge:governance:ai-data-literacy-and-representative-cohort-data-governance`
- Knowledge type: `procedure`
- Status: `draft`
- Scope: `engineering-user projections, representative human or pilot cohorts, provider-resource cohorts, calibration evidence, and publication boundaries`
- Owners: `engineering-governance, representative-calibration, privacy, and evidence-publication owners`
- Tags: `AI-literacy, data-literacy, representative-cohort, data-governance, privacy, data-quality, provenance, minimization, de-identification, user-experience`
- Last reviewed: `2026-08-21`
- Review cadence: `90 days or on law, standard, cohort purpose, data class, or publication-policy change`
- Content revision: `ai-data-literacy-cohort-governance/v3`
- Reuse role: `bounded user-context projection and lifecycle data-disposition pattern`

## Summary

Representative calibration is a governed evidence activity, not permission to
collect everything that might later be useful. Define the engineering purpose,
population, intended claims, data items, quality dimensions, source owners,
rights, retention, and publication boundary before collection. Preserve data
that is necessary to reproduce and challenge a bounded result; reference
authoritative external records instead of copying them; publish only minimized
derived evidence; delete temporary processing material; and prohibit payloads
whose collection is unnecessary or unsafe.

AI literacy is contextual. Adapt the review packet to the user's declared or
boundedly observed technical knowledge, experience, education or training,
task context, and affected groups. Do not convert tool use, interest, job label,
or identity into a competence score. An engineering-user projection changes
explanation, evidence navigation, uncertainty disclosure, and correction
support only. It does not qualify an independent reviewer, issue authority,
lower a mandatory rubric floor, or validate a representative cohort.

## Scope And Applicability

Apply this procedure when planning, collecting, evaluating, publishing, or
reviewing representative HITL, pilot-personalization, provider-resource, or
engineering-user evidence. It governs the task-bounded user projection and the
disposition of prospective cohort data. It does not authorize outreach, create
a lawful basis, appoint a reviewer, accept a candidate, implement runtime
collection, or supersede the privacy, source-system, reviewer-eligibility, or
effect owner.

## Knowledge Claims

| Claim ID                                         | Kind      | Statement                                                                                                                                                                                                                                                | Confidence | Source refs                                                                                                       |
| ------------------------------------------------ | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------- |
| `claim:cohort:contextual-ai-literacy`            | fact      | AI literacy measures should account for technical knowledge, experience, education/training, use context, and affected persons or groups.                                                                                                                | high       | `source:eu:ai-act-article-4`                                                                                      |
| `claim:cohort:bounded-literacy-projection`       | inference | A user projection should preserve `not_assessed`, evidence basis, freshness, uncertainty, correction, withdrawal, and expiry; it changes evidence presentation, not authority or reviewer eligibility.                                                   | high       | `source:eu:ai-act-article-4`, `source:unesco:ai-competency-framework`, `source:local:reviewer-eligibility-policy` |
| `claim:cohort:data-governance-before-collection` | fact      | Intended-purpose data governance includes design choices, collection origin and original purpose, preparation and labelling, assumptions, availability, quantity, suitability, and bias examination.                                                     | high       | `source:eu:ai-act-article-10`                                                                                     |
| `claim:cohort:purpose-minimization-lifecycle`    | fact      | Personal data governance should preserve purpose limitation, minimization, accuracy, storage limitation, and accountability rather than retaining data speculatively.                                                                                    | high       | `source:eu:gdpr-article-5`, `source:nist:privacy-framework`                                                       |
| `claim:cohort:quality-is-governed`               | fact      | Data quality requires lifecycle oversight, assigned responsibilities, measurable characteristics, and alignment with organizational purpose; it is not only a cleaning task.                                                                             | high       | `source:iso:5259-5`, `source:iso:38505-1`                                                                         |
| `claim:cohort:representativeness-is-contextual`  | fact      | Test sets and measurements should be representative of expected-use conditions, with methodology, provenance, context, coverage, and limitations documented.                                                                                             | high       | `source:nist:ai-rmf`, `source:nist:ai-rmf-playbook`                                                               |
| `claim:cohort:affected-user-input`               | fact      | Human factors, end users, domain experts, affected individuals, and communities are relevant actors in impact assessment, TEVV, context mapping, and continual monitoring.                                                                               | high       | `source:nist:ai-rmf-actors`, `source:iso:42005`                                                                   |
| `claim:cohort:documentation-is-user-facing`      | research  | Dataset documentation should state motivation, composition, collection, intended and unacceptable uses, transformations, maintenance, limitations, and lifecycle context for different consumers.                                                        | high       | `source:research:datasheets`, `source:research:data-cards`                                                        |
| `claim:cohort:deidentification-is-not-zero-risk` | fact      | De-identification can reduce privacy risk but requires a release model and re-identification risk assessment; masking alone is not a sufficient guarantee.                                                                                               | high       | `source:nist:sp-800-188`                                                                                          |
| `claim:cohort:not-managed-is-a-disposition`      | inference | Data outside central management must still be explicitly classified as external-owner reference, derived-only, temporary-local, or prohibited; “not managed” never means ownerless or silently retained.                                                 | high       | `source:nist:privacy-framework`, `source:iso:38505-1`, `source:local:workspace-memory`                            |
| `claim:cohort:lifecycle-settlement`              | fact      | Research data governance spans envision, plan, acquire, process/analyze, share/use/reuse, and preserve/discard; collection authority, chain of custody, provenance, publication, and terminal disposition therefore require distinct records.            | high       | `source:nist:rdaf-v2`, `source:iso:27701-2025`                                                                    |
| `claim:cohort:universal-use-is-not-validation`   | inference | A participant-neutral, accessible mechanism can be available to many users while population validity, mode equivalence and cross-user score comparability remain unproven.                                                                               | high       | `source:w3c:wcag-2.2`, `source:iso:9241-210`, `source:research:questionnaire-mode-equivalence`                    |
| `claim:cohort:consent-needs-understanding`       | fact      | Consent information should be understandable to the participant and treated as an ongoing communication process; interactive test/feedback or teach-back can improve comprehension, while a signed form alone is insufficient evidence of understanding. | high       | `source:hhs:informed-consent-faq`, `source:research:consent-comprehension-review`                                 |
| `claim:cohort:managed-record-controls`           | fact      | Managed personal-data processing needs purpose/minimization, restricted access, review/alter/delete capability, policy-bound destruction and auditable processing rather than an unspecified storage folder.                                             | high       | `source:eu:gdpr-principles`, `source:nist:privacy-framework`, `source:nist:sp-800-53r5`                           |

## Engineering-User Projection

Use a task-bounded projection with these fields:

- pseudonymous `engineeringUserRef` and one explicit purpose, scope, and impact;
- declared context evidence separated from observed task evidence;
- five literacy dimensions: human-centred context, AI ethics/governance, AI
  techniques/applications, AI system design, and data provenance/quality/privacy;
- `not_assessed`, `understand`, `apply`, or `create`, with evidence basis,
  freshness, uncertainty, and no identity-wide extrapolation;
- presentation preferences for detail, terminology, evidence navigation,
  counterevidence, accessibility, and next-action explanation;
- correction, withdrawal, neutral-fallback, and expiry policies; and
- explicit `reviewerQualificationEffect: none` and `authorityEffect: none`.

For `engineering-user:judangs`, the only current facts are user-declared use of
the engineering environment and the requested evidence-first, detailed,
traceable separation of managed and non-managed material. Keep all literacy
dimensions `not_assessed` until bounded evidence or a direct declaration
supports another value. Do not infer demographic attributes, sensitive
characteristics, general competence, reviewer eligibility, or approval power.

## Review Composition Boundary

The engineering user is the consumer and correction source for the review
packet, not the independent reviewer. Reuse the assurance profiles already
owned by `artifacts/agents` in this order:

1. independent knowledge verification of the exact source and knowledge set;
2. eligibility issuance under external reviewer-eligibility authority;
3. safety assurance review; and
4. architecture assurance review of the exact frozen candidate.

The eligibility issuer is distinct from reviewers and the implementation
owner. Safety and architecture reviewers are distinct. A selected reusable
profile is not an assignment, a competence receipt, an independence receipt,
or a verdict. Until those external records exist, the correct state is
`unassigned` with no result evidence.

## Five Data Dispositions

| Disposition                  | Centrally retained  | Examples                                                                                                                                                    | Required treatment                                                                                                                               |
| ---------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `managed_record`             | yes, when necessary | cohort definition, consent/withdrawal state, eligibility, sampling frame, exact measures, oracle/adjudication, provenance, quality, limitations             | purpose and field necessity, steward, access, version/lineage, quality, retention, correction/withdrawal/deletion, audit and claim ceiling       |
| `external_owner_reference`   | reference only      | identity and HR authority, reviewer eligibility source, provider logs, protected telemetry, source-system records                                           | retain owner/scope/version/digest/freshness/coverage only; source owner controls payload and correction                                          |
| `derived_sanitized_evidence` | derived form only   | aggregate rates/distributions, coverage, uncertainty, limitations, sanitized findings                                                                       | disclose denominator and derivation; suppress linkable rows/small cells; assess re-identification risk; invalidate or recompute on source change |
| `ephemeral_local`            | temporarily         | join buffers, local handles, transforms and sanitization work products                                                                                      | purpose-bound local access; no tracked/cross-worktree publication; delete on settlement, timeout, cancellation, withdrawal, or purpose end       |
| `prohibited_collection`      | never               | raw prompts/transcripts, private reasoning, secrets, credentials, replayable approvals, unconsented identity-wide profiles, irrelevant sensitive attributes | collect no payload; record only a prohibition or sanitized incident; contain and delete accidental capture                                       |

These classes are non-compensatory. Convenience, personalization value, a
larger sample, or another field's quality cannot turn prohibited material into
a managed record. Pseudonymization or de-identification does not by itself
authorize collection, retention, or publication.

## Pre-Collection Record

Before outreach or observation, freeze:

1. the engineering question, intended decision, population and claim ceiling;
2. inclusion/exclusion, consent or other valid basis, sampling frame, strata,
   adequacy and stopping rules;
3. each measure's unit, population, denominator, time window, join, missing
   data, confounder, interim-look and tail policies;
4. each data item's disposition, source, steward, quality dimensions, access,
   retention, correction/withdrawal/deletion and publication rule;
5. ground-truth/oracle and disagreement/adjudication procedures;
6. re-identification and disclosure review for derived publication; and
7. limitations, invalidation triggers, correction path and the fact that no
   observation means no representative claim.

Use stratification because “representative” is always relative to a declared
use context. Engineering experience, task familiarity, accessibility needs,
review load, failure modes, and environment conditions can be relevant strata.
Collect a sensitive attribute only when its necessity, lawful basis, safeguards
and decision value are separately established. Otherwise use a less invasive
proxy-free design or record the coverage limitation.

## Management And Publication Rules

- Keep a machine-checkable data-item catalog; an unlabeled field is not
  admissible to collection.
- Bind results to the exact cohort, source versions, measurement contract,
  denominator, missingness, quality assessment, and candidate revision.
- Keep subject correction or withdrawal distinct from engineering acceptance.
- Prefer external references when another owner is authoritative. Do not
  create a second identity, authority, provider, or protected-log database.
- Publish minimized aggregates and limitations, not raw participant or
  operational payloads. Run disclosure and re-identification review before
  moving derived evidence into tracked artifacts.
- Do not claim causality from a descriptive or associational design. Do not
  infer population validity from deterministic fixtures or one current user.
- A `judangs` projection can validate presentation usability for that user; it
  cannot represent other users or substitute for a representative cohort.

## Collection Admission And Settlement

Keep the planning contract, collection authorization, participant or source
basis, managed-record custody, analysis result, publication review, and
terminal settlement as distinct evidence. A collection owner must authorize
an exact plan revision, cohort set, non-prohibited data-item set, managed
record system, validity window, and limitation set before outreach or
observation. Consent or another source-specific basis is then recorded per
eligible cohort; it does not replace the collection owner's authorization.

Raw participant, provider, authority, or protected telemetry payloads remain
outside tracked repository artifacts. The run record retains only opaque
owner-governed references and digests. An observed measure is admissible only
after the cohort closes and analysis binds the exact cohort, measurement
contract, denominator, missingness, claim ceiling, provenance, and sanitized
result digest. Publication is a later decision that requires disclosure and
re-identification review. Terminal settlement reconciles correction,
withdrawal and deletion requests, temporary-data deletion, source tombstones,
derived-evidence recomputation or withdrawal, and zero unresolved rights
requests. Denied, expired or revoked collection authority invalidates the run;
it does not silently become a smaller authorized run.

### Reusable agent assistance

Use a person-neutral `representative-collection-readiness-curator` to resolve
the exact plan/run, inventory requested cohorts and data items, and prepare a
minimum closed authorization candidate. Use a distinct
`managed-record-custody-verifier` to inspect content-free system, custodian,
policy, access, audit, retention, rights, incident, lineage, and repository
boundary metadata. Both roles preserve `pass`, `limited`, `fail`, and `unknown`
per hard gate and retain an owner wake condition when external facts are
missing.

These agents assist evidence preparation; they do not create authority or
custody. The collection owner still issues the exact decision, the data steward
operates the authorized lifecycle, and the existing assurance profiles own
reviewer eligibility and independent review after freeze. In a single-user
Organization, binding `judangs` as collection owner and data steward does not
make a second local agent label an independent verifier. Preserve the verifier
vacancy or limitation until a distinct evidenced assignment exists.

Material instructions for either reusable profile use
`knowledge:ai:prompt-design-quality-engineering` and a
`prompt-engineering-contract/v1`: stable procedures and evidence refs are
tracked, while prompt bodies, runtime assignments, transcripts, private
reasoning, credentials, and concrete private locators remain outside tracked
artifacts.

## Single-User Role Composition

Role names describe responsibilities, not one interchangeable owner. In the
current Organization, `@judangs` is the sole member and bootstrap steward for
the evidence, product-experience, agent-runtime, and platform-engineering
teams. For this report-only candidate, `engineering-user:judangs` may therefore
hold engineering user, candidate owner, collection-decision owner, data
steward, evidence publisher, and acceptance-owner bindings.

Those bindings are compatible only with compensating controls:

- collection ownership does not itself supply consent, a lawful or policy
  basis, a managed-record system, or authorization to begin outreach;
- data stewardship does not permit raw data in tracked artifacts;
- the evidence publisher may package a sanitized aggregate only after a
  separate disclosure and re-identification review; and
- acceptance may consider an independent verdict but cannot manufacture one.

The independent reviewer and reviewer-eligibility issuer remain unassigned.
The candidate owner, evidence publisher, or acceptance owner cannot fill those
vacancies for the same candidate. If no independent person becomes available,
the result remains `accepted_with_limitations`-eligible at most and cannot make
an independent or representative assurance claim.

## Cohort Rubric And Filesystem Projection

Apply every cohort rubric in this order:

```text
authorization, basis, eligibility, privacy, oracle, exact joins
  -> non-compensatory feasible set
  -> criterion vector with unknown kept distinct
  -> evidence-strength assessment
  -> personalized ranking inside the feasible set only
  -> claim ceiling and user/engineering action
```

A higher user preference weight may require stronger evidence for the favored
side of a tradeoff: more task-matched repetitions, broader declared strata,
fresher evidence, tighter uncertainty, or independent reproduction. It must
not increase the score of weak evidence, reduce a mandatory floor, or turn
missing evidence into zero. Self-report, observed behavior, oracle correctness,
and accepted outcome remain separate evidence channels.

### Single-user calibration boundary

When the environment has one engineering user, a self-pilot may bind that
person to the HITL and personalization measurement contracts without calling
the person a representative cohort. The admissible claim is limited to the
named user, task/candidate revision, scope, purpose, impact and validity
window. Repeated sessions, counterbalanced order, holdout tasks and a
predeclared oracle can reduce some within-person uncertainty, but they do not
cover novice/expert, accessibility, organization or cross-user strata.

The study design must therefore record `participantCount: 1`,
`representative: false`, `claimCeiling: descriptive_single_user`, no provider
domain binding, no cross-user generalization and no collection effect until a
separate run authorization supplies custody, permitted items and validity.
Self-observation also cannot issue reviewer eligibility or an independent
verdict. An `n=1` aggregate remains readily attributable to the subject, so it
does not enter tracked evidence merely because it is numerically aggregated.

The filesystem has four explicit routes:

| Route                      | Stored material                                                          | Repository rule                                                                                                                      |
| -------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| managed source record      | consent/basis, observations, oracle, rights events                       | external managed system only; locator is still pending                                                                               |
| external-owner reference   | HR/authority/provider/protected telemetry ref, version, digest, coverage | reference only; do not copy the payload                                                                                              |
| ephemeral transform        | bounded join and sanitization buffer                                     | local, untracked, temporary, delete at settlement                                                                                    |
| tracked sanitized evidence | aggregate metric, rubric finding, coverage, uncertainty, limitation      | only under `docs/report/hitl-optimization-gates-architecture/representative-evidence/` after disclosure and re-identification review |

The current directory is intentionally empty of results. Its README is a
storage contract, not evidence that collection, observation, review, or
publication occurred.

## Inclusive Reusable Self-Pilot Mechanism

Make a self-pilot reusable by parameterizing participant, language, locale,
presentation route, accommodation, task, purpose and impact while keeping the
same non-compensatory privacy, consent, authority, oracle and claim-ceiling
gates. Do not create demographic, disability, literacy or competence facts from
identity or interface behavior. `not_assessed` plus an accessible neutral
fallback is the default.

Use the following distinction:

```text
universal mechanism availability
  = any pseudonymous participant may select a supported route and retain rights

population validation
  = evidence supports declared users, contexts and presentation modes

cross-user comparability
  = the rubric measures the same construct with adequate equivalence evidence
```

The first can be engineered now. The latter two require additional people and
data. Before comparing users or presentation routes, examine content and
response-process equivalence, accessibility-route effects, and differential
item/test functioning with an adequate multi-user design. Until then, retain
within-user and route-specific descriptions. The same rubric identifier is not
proof of measurement equivalence.

Consent is a process, not one checkbox. Present purpose, data categories,
duration, rights, risks and claim ceiling in the selected language and route;
use open-ended teach-back; permit neutral clarification, retry, pause, abstain
and withdrawal; and keep the participant's original and corrected answers
distinct. A facilitator cannot answer for the participant.

Use a portable managed-record environment profile with an opaque private
system ref, named custodian, policy digest, least-privilege roles, audit path,
confidentiality/integrity/backup controls, item-specific retention, correction,
withdrawal, deletion, incident and lineage routes. Keep concrete locators and
payload outside tracked artifacts. Specification, provisioning, distinct
metadata verification, authorization, observation, analysis and settlement are
separate states.

For low-risk report-only self-pilots, the project default is raw response
deletion no later than 30 days after collection close, control-metadata review
and deletion no later than 90 days after settlement, ephemeral-transform
deletion no later than 24 hours, and 90-day review of any retained sanitized
result. These are conservative project defaults, not legal advice or a claim
that a particular human-subjects regulation applies. A named policy owner must
record any applicable override and basis.

## Sources And Provenance

| Source ID                                        | Authority        | Locator                                                                                                                                                     | Observation                                    | Supports                                                                                                   | Limitations                                                                                     |
| ------------------------------------------------ | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `source:eu:ai-act-article-4`                     | primary-external | [Regulation (EU) 2024/1689, Article 4](https://eur-lex.europa.eu/eli/reg/2024/1689/oj?locale=en)                                                            | accessed 2026-08-20                            | contextual AI literacy                                                                                     | Legal applicability requires jurisdiction-specific review.                                      |
| `source:eu:ai-act-article-10`                    | primary-external | [Regulation (EU) 2024/1689, Article 10](https://eur-lex.europa.eu/eli/reg/2024/1689/oj?locale=en)                                                           | accessed 2026-08-20                            | data governance, provenance, suitability, bias                                                             | Direct obligations focus on covered high-risk AI systems; used here as a governance reference.  |
| `source:eu:gdpr-article-5`                       | primary-external | [Regulation (EU) 2016/679, Article 5](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32016R0679)                                               | accessed 2026-08-20                            | purpose limitation, minimization, accuracy, storage limitation                                             | This page is not project-specific legal advice.                                                 |
| `source:nist:ai-rmf`                             | primary-external | [NIST AI RMF 1.0](https://doi.org/10.6028/NIST.AI.100-1)                                                                                                    | version 1.0, accessed 2026-08-20               | Govern/Map/Measure/Manage, context, TEVV, representative tests, provenance                                 | Voluntary; NIST reports a revision is in progress.                                              |
| `source:nist:ai-rmf-playbook`                    | primary-external | [NIST AI RMF Playbook](https://airc.nist.gov/airmf-resources/playbook/)                                                                                     | accessed 2026-08-20                            | affected parties, context metrics, representativeness, limitations                                         | Suggestions are selective, not a mandatory checklist.                                           |
| `source:nist:ai-rmf-actors`                      | primary-external | [NIST AI RMF actor tasks](https://airc.nist.gov/airmf-resources/airmf/appendices/app-a-descriptions-of-ai-actor-tasks/)                                     | accessed 2026-08-20                            | human factors, users, affected communities, independent TEVV                                               | Actor categories do not grant project authority.                                                |
| `source:nist:privacy-framework`                  | primary-external | [NIST Privacy Framework 1.0](https://www.nist.gov/privacy-framework/privacy-framework)                                                                      | version 1.0, accessed 2026-08-20               | inventory, data-processing roles, privacy risk and governance                                              | Voluntary; version 1.1 was still draft at observation time.                                     |
| `source:nist:sp-800-53r5`                        | primary-external | [NIST SP 800-53 Rev. 5](https://doi.org/10.6028/NIST.SP.800-53r5)                                                                                           | current revision, accessed 2026-08-21          | least privilege, audit generation/protection/retention, system access and privacy controls                 | A control catalog; selection and tailoring remain context-specific.                             |
| `source:nist:rdaf-v2`                            | primary-external | [NIST Research Data Framework 2.0](https://doi.org/10.6028/NIST.SP.1500-18r2)                                                                               | version 2.0, accessed 2026-08-20               | lifecycle stages, data-management planning, chain of custody, provenance, sharing and disposition          | Community-informed voluntary framework; project authorization remains separately owned.         |
| `source:nist:sp-800-188`                         | primary-external | [NIST SP 800-188](https://doi.org/10.6028/NIST.SP.800-188)                                                                                                  | final, 2023, accessed 2026-08-20               | de-identification governance, release models and re-identification risk                                    | Written for US government datasets; technical principles are reused cautiously.                 |
| `source:pipc:pseudonymization-2026`              | primary-external | [PIPC revised pseudonymization guidance](https://www.pipc.go.kr/np/cop/bbs/selectBoardArticle.do?bbsId=BS217&mCode=G010030000&nttId=11931)                  | revised March 2026, accessed 2026-08-20        | preparation, risk review, adequacy review, safe management and practical forms                             | Korean guidance; applicability and legal basis still require qualified review.                  |
| `source:iso:42001`                               | primary-external | [ISO/IEC 42001:2023](https://www.iso.org/standard/42001)                                                                                                    | published, accessed 2026-08-20                 | AI management system, continual improvement, traceability and accountability                               | Only the official public summary was reviewed.                                                  |
| `source:iso:27701-2025`                          | primary-external | [ISO/IEC 27701:2025](https://www.iso.org/standard/27701)                                                                                                    | published, accessed 2026-08-20                 | privacy information management roles, controls and continual improvement                                   | Only the official public summary was reviewed; no certification claim is made.                  |
| `source:iso:42005`                               | primary-external | [ISO/IEC 42005:2025](https://www.iso.org/standard/42005)                                                                                                    | published, accessed 2026-08-20                 | lifecycle impact assessment for individuals, groups and society                                            | Only the official public summary was reviewed.                                                  |
| `source:iso:5259-5`                              | primary-external | [ISO/IEC 5259-5:2025](https://www.iso.org/standard/84150.html)                                                                                              | published, accessed 2026-08-20                 | data-quality governance, responsibilities and lifecycle oversight                                          | Only the official public summary was reviewed.                                                  |
| `source:iso:38505-1`                             | primary-external | [ISO/IEC 38505-1:2017](https://www.iso.org/standard/56639.html)                                                                                             | confirmed current in 2022, accessed 2026-08-20 | effective, efficient, acceptable data governance and protection                                            | Only the official public summary was reviewed.                                                  |
| `source:unesco:ai-competency-framework`          | primary-external | [UNESCO AI competency framework](https://www.unesco.org/en/articles/ai-competency-framework-students)                                                       | 2024, accessed 2026-08-20                      | human-centred, ethics, techniques/applications, design; understand/apply/create progression                | Education-oriented; dimensions are adapted, not treated as personnel certification.             |
| `source:research:datasheets`                     | primary-external | [Datasheets for Datasets](https://arxiv.org/abs/1803.09010)                                                                                                 | v3, accessed 2026-08-20                        | motivation, composition, collection, uses and maintenance documentation                                    | A research proposal, not a binding standard.                                                    |
| `source:research:data-cards`                     | primary-external | [Data Cards, FAccT 2022](https://doi.org/10.1145/3531146.3533231)                                                                                           | published 2022, accessed 2026-08-20            | purposeful, user-facing lifecycle documentation and stakeholder usability                                  | Case-study evidence; adapt to project constraints.                                              |
| `source:w3c:wcag-2.2`                            | primary-external | [Web Content Accessibility Guidelines 2.2](https://www.w3.org/TR/WCAG22/)                                                                                   | W3C Recommendation, accessed 2026-08-21        | perceivable, operable, understandable, robust, input assistance and compatible status semantics            | Web-content standard; non-web session routes require an explicit adaptation.                    |
| `source:iso:9241-210`                            | primary-external | [ISO 9241-210:2019](https://www.iso.org/standard/77520.html)                                                                                                | confirmed current in 2025, accessed 2026-08-21 | human-centred lifecycle, specified users, contexts, usability and accessibility                            | Only the official public summary was reviewed.                                                  |
| `source:hhs:informed-consent-faq`                | primary-external | [HHS OHRP Informed Consent FAQs](https://www.hhs.gov/ohrp/regulations-and-policy/guidance/faq/informed-consent/index.html)                                  | accessed 2026-08-21                            | understandable language, voluntary decision and ongoing question/answer process                            | Used as ethical design guidance; it does not establish that this project is regulated research. |
| `source:eu:gdpr-principles`                      | primary-external | [European Commission GDPR principles](https://commission.europa.eu/law/law-topic/data-protection/information-business-and-organisations/principles-gdpr_en) | accessed 2026-08-21                            | purpose limitation, minimization, storage limitation, accuracy, confidentiality, accountability and rights | Applicability requires jurisdiction-specific legal review.                                      |
| `source:research:consent-comprehension-review`   | primary-external | [Interventions to Improve Patient Comprehension in Informed Consent](https://pmc.ncbi.nlm.nih.gov/articles/PMC7079202/)                                     | systematic review, 2020, accessed 2026-08-21   | interactive consent and teach-back/test-feedback evidence                                                  | Clinical consent literature; effects and instruments were heterogeneous.                        |
| `source:research:questionnaire-mode-equivalence` | primary-external | [Assessing questionnaire mode equivalence with DIF/DTF](https://pmc.ncbi.nlm.nih.gov/articles/PMC5891556/)                                                  | primary study, 2018, accessed 2026-08-21       | differential item/test functioning as a way to test measurement equivalence across administration modes    | One questionnaire/domain; method transfer requires adequate design and sample.                  |
| `source:local:reviewer-eligibility-policy`       | owner-document   | `artifacts/agents/assurance/references/reviewer-eligibility-authority-policy.md`                                                                            | current candidate                              | reviewer qualification and independence separation                                                         | Repository policy, no external assignment by itself.                                            |
| `source:local:workspace-memory`                  | owner-document   | [Working Memory Governance](../../agent-loop/execution-preparation/working-memory/governance.md)                                                            | current candidate                              | source namespace, local/shared and privacy boundaries                                                      | Applies to workspace memory; cohort rules remain separately owned.                              |

## Verification Record

- Decision: `revise`
- Verified by: `current writer research synthesis; independent knowledge verification pending`
- Method: `primary-source comparison, local owner-contract review, schema and negative-fixture validation`
- Residual uncertainty: `jurisdiction-specific legal basis, actual cohort adequacy, reviewer eligibility, and re-identification thresholds require their specialized owners`

## Unknowns And Conflicts

- Recheck the NIST AI RMF when the announced successor becomes final.
- Reassess law and privacy controls before collecting personal or sensitive
  data in a particular jurisdiction.
- Reclassify an item when its purpose, source owner, sensitivity, linkability,
  retention, sharing audience, or supported claim changes.
- Reassess a user projection on direct correction, task-context change,
  material evidence change, withdrawal, or expiry.
- Do not start representative collection until an authorized owner supplies
  the cohort purpose, consent/basis, steward, privacy review, collection
  environment, adequacy rule and publication disposition.

## Relationships

- `knowledge:operation:human-in-the-loop-decision-loop`
- `knowledge:architecture:personalized-rubric-preference-evidence`
- `knowledge:governance:scope-aware-assurance-reviewer-competence`
- [Engineering Calibration And Independent Review Governance](../../agent-loop/assessment/engineering-calibration/engineering-calibration-and-review-governance.md)
- [Engineering Calibration And Review Readiness Contract](../../agent-loop/assessment/engineering-calibration/contract.md)

## Retrieval Cues

`AI literacy`, `data literacy`, `engineering user`, `judangs`,
`representative cohort`, `cohort data`, `managed record`,
`external owner reference`, `sanitized aggregate`, `ephemeral data`,
`prohibited collection`, `data minimization`, `data quality`,
`provenance`, `re-identification`, `review presentation`.

## Invalidation And Refresh

Refresh when the EU AI Act or applicable privacy law changes, NIST finalizes a
successor AI RMF, an ISO source is revised, the cohort purpose/population/claim
changes, a data item changes source or sensitivity, a publication audience
changes, a re-identification review finds new risk, the reviewer-eligibility
policy changes, or the engineering user corrects, withdraws, or expires the
projection.

## Non-Authority Boundary

This procedure is evidence input only. It does not authorize data collection,
human outreach, reviewer assignment, eligibility, independence, acceptance,
runtime/provider mutation, hard-gate promotion, source integration, delivery,
or an external effect. Legal and sensitive-data decisions require their
qualified owners.

## Change History

- 2026-08-20: Added the task-bounded engineering-user projection, reusable
  assurance composition boundary, five non-interchangeable data dispositions,
  and pre-collection cohort-data record.
- 2026-08-20: Added collection-admission, managed-record custody, publication
  review, rights reconciliation, and terminal data-settlement guidance based
  on the NIST Research Data Framework and ISO/IEC 27701:2025 public summary.
- 2026-08-20: Bound the current single-user-compatible roles to `judangs`, kept
  independent roles vacant, and added the cohort-rubric evidence-strength and
  four-route filesystem projection.
- 2026-08-20: Added a non-representative single-user calibration boundary that
  limits repetitions to within-person evidence, excludes provider substitution,
  and preserves collection, publication and independent-review separation.
