# Cross-Domain Rubric Management

## Knowledge Identity

- Knowledge ID: `knowledge:architecture:cross-domain-rubric-management`
- Knowledge type: `decision-context`
- Status: `draft`
- Scope: `provider-neutral rubric definition, contextual profiling, evidence operation, observation, calibration, change lineage, and retirement across domains`
- Owners: `rubric-management Loop, domain criterion owners, evidence governance, and independent validation owners`
- Tags: `rubric, assessment, measurement, evidence, provenance, calibration, lifecycle, uncertainty, RSI`
- Last reviewed: `2026-09-04`
- Review cadence: `90 days or on rubric contract, measurement guidance, provenance, evaluation, privacy, or lifecycle change`
- Content revision: `cross-domain-rubric-management/v1-draft`
- Reuse role: `rubric structure, operation, provenance, lifecycle, and meta-evaluation guidance`

## Summary

A managed rubric is a small system of separately versioned records, not one
score table. A definition states what a construct and criterion mean. A
profile selects and narrows that definition for a context. An operation binds
an exact profile to frozen subjects, evidence, evaluators, tools, and time. A
lineage record explains why any semantic or operational revision changed and
which earlier operations became stale.

This separation permits qualitative, semi-quantitative, and quantitative
rubrics without treating every numeral as interval data or every total as an
acceptance decision. It also makes evidence admission, source rights,
uncertainty, evaluator disagreement, accepted outcomes, correction, cost, and
drift part of rubric management rather than invisible implementation detail.

## Scope And Applicability

This page applies when a human, model-assisted, or mixed evaluation uses
qualitative, semi-quantitative, or quantitative criteria whose definition,
context settings, evidence application, and change history can be frozen and
reviewed. Its consumers are domain Work Loops, assessment Loops, evaluator
profiles, deterministic integrators, validators, and lifecycle owners.

It does not replace domain metrology, statistical design, legal obligations,
source permission, evaluator competence, acceptance, publication, or effect
authority. A deterministic rule, state machine, test, or Gate remains the
owner when it fully closes the requirement. Domain constructs, source choices,
sample sizes, weights, thresholds, risk tolerances, and decision owners are
excluded from the global policy.

## Sources And Provenance

| Source ID | Authority | Locator | Revision or observation | Supports | Limitations |
| --- | --- | --- | --- | --- | --- |
| `source:nist:sp-800-55v1` | primary-external | [NIST SP 800-55 Vol. 1](https://doi.org/10.6028/NIST.SP.800-55v1) | December 2024; observed 2026-09-04 | `claim:rubric:record-separation`, `claim:rubric:construct-before-score`, `claim:rubric:operation-freeze`, `claim:rubric:subject-vs-rubric-observation` | Security-measure examples are not universal rubric criteria or thresholds. |
| `source:nist:ai-rmf-1` | primary-external | [NIST AI RMF 1.0 Core, Measure](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/) | AI RMF 1.0; observed 2026-09-04 | `claim:rubric:operation-freeze`, `claim:rubric:independence-by-relation`, `claim:rubric:outcome-join-ceiling`, `claim:rubric:immutable-lineage`, `claim:rubric:no-self-promotion` | AI-risk governance supplies lifecycle and evidence guidance, not domain acceptance authority. |
| `source:w3c:prov-o` | primary-external | [W3C PROV-O Recommendation](https://www.w3.org/TR/prov-o/) | 2013 Recommendation; observed 2026-09-04 | `claim:rubric:record-separation`, `claim:rubric:provenance-chain`, `claim:rubric:immutable-lineage` | The local contract uses portable refs inspired by PROV; it does not claim RDF or OWL conformance. |
| `source:aacu:value` | primary-external | [AAC&U VALUE Institute glossary](https://valuesupport.aacu.org/support/solutions/articles/48000269306-value-institute-glossary) | observed 2026-09-04 | `claim:rubric:construct-before-score`, `claim:rubric:missingness-is-data`, `claim:rubric:independence-by-relation` | Education scoring practice is an example of rubric anatomy, not a universal score meaning. |
| `source:oecd:evaluation-criteria` | primary-external | [OECD, Applying Evaluation Criteria Thoughtfully](https://doi.org/10.1787/543e84ed-en) | 2021; observed 2026-09-04 | `claim:rubric:profile-owned-context`, `claim:rubric:gate-before-aggregate` | The OECD criteria are not imported as mandatory cross-domain rows. |
| `source:iso:25010-2023` | primary-external | [ISO/IEC 25010:2023 overview](https://www.iso.org/standard/78176.html) | edition 2; observed 2026-09-04 | `claim:rubric:construct-before-score`, `claim:rubric:profile-owned-context` | The public overview supports quality-model structure but does not select local weights or thresholds. |
| `source:json-schema:2020-12` | primary-external | [JSON Schema 2020-12](https://json-schema.org/draft/2020-12) | 2020-12; observed 2026-09-04 | `claim:rubric:record-separation`, `claim:rubric:missingness-is-data` | JSON Schema closes record shape; semantic and cross-record invariants still require code. |
| `source:local:responsibility` | owner-document | [Workflow, Loop, And Agent Responsibility Governance](../../loop-architecture/spec/workflow-loop-agent-responsibility-governance.md) | current branch revision | `claim:rubric:profile-owned-context`, `claim:rubric:independence-by-relation`, `claim:rubric:no-self-promotion` | Responsibility placement does not supply domain criteria or runtime authority. |
| `source:local:runtime-artifacts` | owner-document | [Runtime Artifact Governance](../../loop-architecture/spec/runtime-artifact-governance.md) | current branch revision | `claim:rubric:record-separation`, `claim:rubric:provenance-chain`, `claim:rubric:immutable-lineage` | Runtime placement does not validate semantic truth or accept a result. |
| `source:local:engineering-rubric-operation` | owner-document | [Engineering Rubric Operation Contract](../../agent-loop/assessment/engineering-evaluation/rubric-operation/contract.md) | current branch revision | `claim:rubric:gate-before-aggregate`, `claim:rubric:scale-aware-arithmetic`, `claim:rubric:subject-vs-rubric-observation`, `claim:rubric:outcome-join-ceiling` | Engineering specialization is compatibility evidence, not the cross-domain semantic owner. |

## Knowledge Claims

The following claims are project inferences from the sources and current
artifact responsibility rules. They are not quotations or externally imposed
authority.

| Claim ID | Epistemic kind | Reusable roles | Statement | Confidence | Source refs |
| --- | --- | --- | --- | --- | --- |
| `claim:rubric:record-separation` | inference | interface, rule | Definition semantics, contextual choices, exact application evidence, and revision history change at different rates and require separate identities and digests. | high | `source:nist:sp-800-55v1`, `source:w3c:prov-o`, `source:json-schema:2020-12`, `source:local:runtime-artifacts` |
| `claim:rubric:construct-before-score` | inference | constraint, evidence | A rating is interpretable only when construct, observable boundary, evidence method, measurement level, anchor descriptors, and limitations are explicit. | high | `source:nist:sp-800-55v1`, `source:aacu:value`, `source:iso:25010-2023` |
| `claim:rubric:profile-owned-context` | inference | interface, decision | Sources, samples, thresholds, weights, budgets, and presentation are contextual profile choices rather than universal truth. | high | `source:oecd:evaluation-criteria`, `source:iso:25010-2023`, `source:local:responsibility` |
| `claim:rubric:gate-before-aggregate` | inference | constraint, rule | Comparative totals may distinguish eligible alternatives but cannot repair provenance, privacy, scope, or minimum-evidence failure. | high | `source:oecd:evaluation-criteria`, `source:local:engineering-rubric-operation` |
| `claim:rubric:scale-aware-arithmetic` | inference | rule, limitation | Nominal and ordinal labels do not automatically support interval or ratio arithmetic; any transformation must be explicit and context-bound. | high | `source:nist:sp-800-55v1`, `source:local:engineering-rubric-operation` |
| `claim:rubric:missingness-is-data` | inference | constraint, evidence | Unavailable, conflicting, not-applicable, rejected, and unscorable evidence have different meanings and must not be silently converted to zero. | high | `source:aacu:value`, `source:json-schema:2020-12` |
| `claim:rubric:provenance-chain` | inference | evidence, interface | Reproducibility needs reconstructable evidence entities, activities, responsible role profiles, collection windows, relations, and digests rather than only a source URL. | high | `source:w3c:prov-o`, `source:local:runtime-artifacts` |
| `claim:rubric:operation-freeze` | inference | constraint, procedure | Changing criteria, evidence, evaluator protocol, tool, formula, or context mid-assessment invalidates comparability and requires a new operation. | high | `source:nist:sp-800-55v1`, `source:nist:ai-rmf-1` |
| `claim:rubric:independence-by-relation` | inference | constraint, risk | A validator title or agent count does not prove independence; required role pairs need distinct principals and conflict disclosure. | high | `source:nist:ai-rmf-1`, `source:aacu:value`, `source:local:responsibility` |
| `claim:rubric:subject-vs-rubric-observation` | inference | rule, limitation | Coverage, rejection, agreement, duration, cost, and field validity assess an operation and do not automatically contribute to the subject score. | high | `source:nist:sp-800-55v1`, `source:local:engineering-rubric-operation` |
| `claim:rubric:outcome-join-ceiling` | inference | constraint, evidence | False-allow, false-block, and effectiveness claims require a complete independently labeled or owner-accepted outcome population and denominator. | high | `source:nist:ai-rmf-1`, `source:local:engineering-rubric-operation` |
| `claim:rubric:immutable-lineage` | inference | procedure, constraint | Correction and drift append a revision event and invalidate affected operations rather than rewriting past evidence or results. | high | `source:nist:ai-rmf-1`, `source:w3c:prov-o`, `source:local:runtime-artifacts` |
| `claim:rubric:no-self-promotion` | inference | constraint, risk | Rubric performance may propose improvement but cannot accept or activate its own policy, promotion, or effect. | high | `source:nist:ai-rmf-1`, `source:local:responsibility` |

## Required Structural Surfaces

### Definition

The definition is the stable semantic surface. It includes:

- purpose, evaluand kinds, intended and prohibited decision uses;
- constructs and their observable and non-observable boundaries;
- mandatory, qualifying, comparative, and observational criterion semantics;
- questions, observable indicators, evidence methods and minimum evidence;
- scale identity, measurement level, anchors, permitted operations, and missing
  behavior;
- allowed aggregation mechanisms and their non-compensatory preconditions;
- reusable evidence admission, rejection, duplicate, conflict, freshness,
  rights, and privacy rules;
- semantic, profile, operation, validation, acceptance, and effect owners; and
- lifecycle, change-control, deprecation, and retirement rules.

### Profile

The profile is the context surface. It includes:

- exact definition ref/digest and universal-to-task layer composition;
- subject, consumer, environment, decision, exclusions, and applicability;
- selected and scoped criteria with protected-floor changes;
- source and sampling policy, coverage floors, time/cost budgets, and stop
  conditions;
- selected comparative mechanism, scale transformations, weights, thresholds,
  normalization, tie-break, missing/conflict rules, and sensitivity plan;
- required independent role pairs and calibration material; and
- output projection, presentation, limitations, expiry, and invalidation.

### Operation

The operation is the exact evidence surface. It includes:

- exact policy, definition, profile, subject, population, evidence, evaluator,
  tool, and result bindings;
- frozen evidence entities, collection/classification activities, responsible
  role profiles, and provenance relationships;
- subject/image or item counts, inclusion and exclusion reasons, duplicates,
  missingness, source window, freshness, rights, and privacy;
- stage receipts and terminal or unavailable status;
- criterion coverage, protected eligibility, aggregation use, result refs,
  dissent, counterevidence, unknowns, conflicts, and limitations;
- operation metrics and their population, time window, unit, denominator,
  method, and evidence; and
- lifecycle transition, review date, corrections, appeals, invalidation, and
  settlement.

### Lineage

Lineage preserves ordered semantic changes. Each event identifies the trigger,
affected surface, prior and next revisions, rationale, source basis,
compatibility, migration, validation, rollback, affected operations, and
unresolved consequences. A lineage event is not itself approval.

## Measurement And Aggregation Rules

1. Use a deterministic rule when one exact invariant closes the decision.
2. Use nominal values for classification, ordinal values for ordered anchors,
   interval values only where equal differences are meaningful, and ratio
   values only where a meaningful zero and proportional comparison exist.
3. A number printed beside an ordinal anchor does not create interval data.
   Weighted arithmetic over such anchors requires an explicit, context-bound
   transformation and a stated limitation.
4. Normalize only after recording the original scale and transformation.
5. Weight only comparative criteria and record who selected the weights, for
   which consumer and revision, and whether sensitivity analysis could change
   the order.
6. Keep thresholds, tie-breakers, and missing/conflict behavior explicit.
7. Preserve criterion-level results. A total is a projection, not the source
   of truth and never an authority signal.

## Operation Metrics

Every operation carries the metric catalog even when values are unavailable:

- evidence and criterion coverage;
- evidence rejection and criterion unavailable rates;
- assessor agreement with method and double-scored population;
- abstention or no-recommendation count;
- accepted-outcome join coverage, false allow, and false block;
- user correction and appeal outcomes;
- profile or source drift;
- operation duration and evaluation units or cost; and
- optional domain metrics whose construct and denominator are separately
  defined.

An absent denominator is `unavailable`, not zero. Agreement is descriptive
unless the profile states an applicable method for nominal or ordinal ratings.

## Operational Limitations

This model applies to human, model-assisted, or mixed qualitative and
semi-quantitative evaluation where criteria and evidence can be frozen and
reviewed. It also supports quantitative measures, but it does not replace a
domain's metrology, statistical design, legal obligations, or acceptance
authority.

Do not use the common policy to make one domain's constructs, sources, scale,
weights, threshold, sample size, or evaluator count universal. The study-cafe
visual rubric is a useful structural pilot because it exposes source
admission, observable boundaries, weighted comparison, role separation, and
missing field validation; its specific weights and image counts remain local.

## Verification Record

- Decision: `revise`
- Verified by: `rubric-management knowledge author; independent architecture, measurement, and evidence review pending`
- Method: `official-source comparison, local responsibility crosswalk, schema and semantic-checker execution, positive and negative pilot replay, and contradiction review`
- Residual uncertainty: `cross-domain false-positive and false-negative behavior, evaluator calibration thresholds, representative outcome joins, accessibility implications, and migration behavior require additional domain pilots`

## Transformation And Evaluation

This page is a loss-aware synthesis of official measurement, AI-risk,
provenance, rubric, evaluation-criteria, quality-model, and schema guidance
with local responsibility and runtime-artifact contracts. The four-record
model and non-compensatory order are project inferences. No external source is
represented as supplying a local criterion, weight, threshold, sample size,
acceptance decision, or runtime effect.

The first deterministic evaluation uses the sanitized cafe definition,
profile, retrospective operation, and lineage as a compatibility pilot. It
checks schema closure, exact digests, protected-weight exclusion, ordinal
transformation, provenance relation direction, role independence, missing
states, metric claim ceilings, lifecycle transition, and lineage ordering. A
single pilot supports only `draft` status.

## Relationships

- `knowledge:architecture:engineering-decision-rubrics-reuse`
- `knowledge:architecture:engineering-work-reusable-artifact-evaluation`
- `knowledge:architecture:personalized-rubric-preference-evidence`
- `knowledge:operation:evidence-cross-validation`
- `knowledge:operation:knowledge-reference-lifecycle-rubric`
- [Rubric Management Loop governance](../../agent-loop/assessment/rubric-management/governance.md)
- [Workflow, Loop, And Agent Responsibility Governance](../../loop-architecture/spec/workflow-loop-agent-responsibility-governance.md)
- [Engineering Rubric Operation Contract](../../agent-loop/assessment/engineering-evaluation/rubric-operation/contract.md)
- [Runtime Artifact Governance](../../loop-architecture/spec/runtime-artifact-governance.md)

## Retrieval Cues

`rubric management`, `scoring rubric`, `assessment criteria`, `definition vs
profile`, `context weights`, `ordinal anchors`, `weighted rubric`, `hard gate`,
`evidence admission`, `unscorable`, `missing data`, `evaluator calibration`,
`inter-rater agreement`, `provenance`, `operation record`, `rubric drift`,
`false allow`, `false block`, `lineage`, `retirement`, `no self-promotion`.

## Unknowns And Conflicts

- The sources support documenting sampling and uncertainty but do not supply a
  universal sample size, agreement threshold, or acceptable error rate.
- Weighted sums are useful for a declared context but can conflict with ordinal
  scale semantics. The contract requires an explicit transformation and
  limitation; robust ordering or Pareto comparison may be more appropriate.
- Independent labels may be unavailable or ethically inappropriate. In that
  case field validity and false-allow or false-block values remain unavailable.
- The cafe pilot is retrospective: it cannot prove that the newly extracted
  managed profile governed the earlier assessment.
- A second non-cafe pilot is still required to test whether the common fields
  are sufficient without importing domain-specific semantics.

## Invalidation And Refresh

Refresh this page when a cited standard or official source changes, the native
Loop/Workflow/Agent responsibility model changes, the rubric schemas or
lifecycle policy change, a domain pilot exposes a false positive or false
negative, an accepted-outcome join changes calibration evidence, or privacy,
accessibility, rights, correction, appeal, migration, or retirement rules
change. Mark affected operations stale rather than rewriting their evidence.

## Non-Authority Boundary

Reading or updating this page cannot choose domain criteria, grant source
access, assign an evaluator, authorize a tool, accept a result, publish a
ranking, promote a rubric, activate a Gate, integrate a change, or apply an
effect. Schema and checker success establish only their declared structural
and deterministic invariants; semantic acceptance and lifecycle promotion
remain separately owned.

## Change History

- 2026-09-04: Created the draft cross-domain definition/profile/operation/
  lineage model from official sources and local responsibility contracts.
- 2026-09-04: Added the cafe compatibility pilot, exact digest and provenance
  checks, retrospective-operation boundary, rubric-operation metrics, and RSI
  observations; independent multi-domain validation remains pending.
